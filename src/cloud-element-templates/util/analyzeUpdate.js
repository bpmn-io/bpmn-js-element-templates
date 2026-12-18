import {
  getUpdateSteps,
  applyUpdateSteps,
  getBindingKey,
  isEditableProperty,
  isSameBinding
} from './updatePathsUtil';

import {
  findOldProperty,
  isChoice,
  isUserInput,
  keepsValue
} from './carryOverUtil';

import { getFeelValue, shouldCastToFeel, toFeelExpression } from './FeelUtil';

import { validateProperty } from './propertyUtil';

/**
 * @typedef { 'removed' | 'choice-removed' | 'not-a-choice' | 'overwritten' | 'moved-nowhere' | 'invalid-choice' | 'invalid-value' |
 *   'constraints-changed' | 'pattern-changed' | 'type-changed' | 'feel-changed'
 * } BreakingChangeReason
 *
 * @typedef { {
 *   reason: BreakingChangeReason,
 *   binding: Object,
 *   label?: string,
 *   value?: string,
 *   oldPath: string,
 *   newPath?: string,
 *   hintPath?: string
 * } } BreakingChange
 *
 * Cf. the README for what each field means.
 *
 * @typedef { {
 *   breakingChanges: Array<BreakingChange>
 * } } UpdateAnalysis
 */

const USER_INPUT = '\u0000input:';

/**
 * Input other than the one analyzed, to tell whether a mapping depends on it,
 * and where update paths move input to.
 */
const OTHER_INPUT = `${ USER_INPUT }\u0000`;

/**
 * Analyze how an element changes from one template to another, along the update
 * paths the new template declares, and by the rules the core applies.
 *
 * For a migration, pass the latest version of the migrated template as
 * `oldTemplate`: the core updates elements to it before migrating them.
 *
 * Breaking changes are user input lost, invalidated, or read differently.
 * Changed conditions, and changes in what a value means, are not analyzed.
 *
 * @param {Object} oldTemplate
 * @param {Object} newTemplate
 *
 * @return {UpdateAnalysis}
 */
export function analyzeUpdate(oldTemplate, newTemplate) {
  const steps = getUpdateSteps(newTemplate, oldTemplate);

  const breakingChanges = [];

  const sources = getSources(steps, oldTemplate);

  for (const property of oldTemplate.properties) {
    if (property.type === 'Hidden') {
      continue;
    }

    const continued = getContinued(property, steps, newTemplate);

    for (const value of getInputs(property, steps)) {
      const targets = getTargets(value, property, continued, steps, newTemplate);

      const kept = targets.filter(target => !isOverwritten(target, property, value, sources, steps));

      const issues = !targets.length
        ? [ getDropIssue(value, property, continued, steps, newTemplate) ]
        : kept.length
          ? getTargetIssues(property, kept)
          : [ {
            reason: 'overwritten',
            newProperty: targets[0].property,
            hintPath: getHintPath(steps, newTemplate, targets[0].property.binding)
          } ];

      breakingChanges.push(...issues.map(issue => getBreakingChange(property, value, issue, oldTemplate, newTemplate)));
    }
  }

  return {
    breakingChanges: deduplicate(breakingChanges)
  };
}

/**
 * Get the values to analyze for a property: the ones a user may pick or enter.
 */
function getInputs(property, steps) {
  return getValues(property, steps).filter(value => isUserInput(value, property));
}

/**
 * Get the values a property may hold: its value if Hidden, its choices, or
 * input, and the input update paths map.
 */
function getValues(property, steps) {
  if (property.type === 'Hidden') {
    return [ property.value ];
  }

  if (property.type === 'Dropdown') {
    return property.choices.map(choice => choice.value);
  }

  if (property.type === 'Boolean') {
    return [
      ...[ true, false ].map(value => toStoredValue(property, value)),

      // an expression, if FEEL is allowed
      ...([ 'optional', 'required' ].includes(property.feel) ? [ getInput(property) ] : [])
    ];
  }

  return [
    getInput(property),
    ...getMappedValues(steps, property)
  ];
}

/**
 * Get the values update paths name for a property's binding.
 */
function getMappedValues(steps, property) {
  return steps.flatMap(({ path }) => (path.hints || [])
    .filter(({ from, values }) => values && isSameBinding(from, property.binding))
    .flatMap(({ values }) => Object.keys(values).filter(key => key !== '*')));
}

/**
 * Input a user may enter into a property: not empty, and equal to no value a
 * template names. Distinct per property, so that it is recognized where it
 * ends up.
 */
function getInput(property) {
  return `${ USER_INPUT }${ getBindingKey(property.binding) }`;
}

function isInput(value) {
  return typeof value === 'string' && value.startsWith(USER_INPUT);
}

function getBreakingChange(property, value, { reason, newProperty, hintPath }, oldTemplate, newTemplate) {
  const { binding, label } = property;

  // a removed property affects the property, whatever its value
  const choice = !isInput(value) && reason !== 'removed';

  return {
    reason,
    binding,
    label,
    ...(choice && { value: toTemplateValue(property, value) }),
    oldPath: getOldPath(oldTemplate, property, value, reason),
    ...(newProperty && { newPath: getPath(newTemplate, newProperty, NEW_NODES[ reason ]) }),
    ...(hintPath && { hintPath })
  };
}

/**
 * The nodes of a property a breaking change concerns, by reason.
 */
const OLD_NODES = {
  'constraints-changed': 'constraints',
  'pattern-changed': 'constraints/pattern',
  'type-changed': 'type',
  'feel-changed': 'feel'
};

const NEW_NODES = {
  ...OLD_NODES,
  'choice-removed': 'choices',
  'not-a-choice': 'choices',
  'invalid-choice': 'choices',
  'invalid-value': 'constraints'
};

/**
 * Get a pointer to what a breaking change affects in the old template: the
 * choice, or the node of the property the reason concerns.
 */
function getOldPath(oldTemplate, property, value, reason) {
  const index = property.type === 'Dropdown' && reason !== 'removed'
    ? property.choices.findIndex(choice => choice.value === value)
    : -1;

  return index === -1
    ? getPath(oldTemplate, property, OLD_NODES[ reason ])
    : `${ getPath(oldTemplate, property) }/choices/${ index }/value`;
}

/**
 * Get the new properties continuing an old property, unless update paths move
 * its value elsewhere.
 */
function getContinued(property, steps, newTemplate) {
  const movedKeys = getMoved(steps, property, OTHER_INPUT).map(({ binding }) => getBindingKey(binding));

  return newTemplate.properties.filter(newProperty => {
    return !movedKeys.includes(getBindingKey(newProperty.binding)) &&
      findOldProperty({ properties: [ property ] }, newProperty);
  });
}

/**
 * Get the old properties update paths move values from.
 */
function getSources(steps, oldTemplate) {
  return oldTemplate.properties.filter(property => {
    return steps.some(({ path }) => {
      return (path.hints || []).some(({ from }) => isSameBinding(from, property.binding));
    });
  });
}

/**
 * Whether an update path may move a value of another property onto where a
 * value ends up.
 */
function isOverwritten(target, property, value, sources, steps) {
  return sources.some(source => {
    if (isSameBinding(source.binding, property.binding)) {
      return false;
    }

    return getValues(source, steps).some(sourceValue => {
      const moved = applyUpdateSteps(steps, binding => {
        return isSameBinding(binding, property.binding) ? value
          : isSameBinding(binding, source.binding) ? sourceValue
            : undefined;
      });

      const move = moved.find(({ binding }) => isSameBinding(binding, target.property.binding));

      return move && move.value !== target.value;
    });
  });
}

/**
 * Get the new properties that may keep a value: the continued ones that keep
 * it, and the ones update paths move it to.
 */
function getTargets(value, property, continued, steps, newTemplate) {
  const moved = getMoved(steps, property, value);

  return [
    ...continued

      // moved values win over the value kept
      .filter(newProperty => !moved.some(({ binding }) => isSameBinding(binding, newProperty.binding)))
      .filter(newProperty => keepsValue(value, property, newProperty))
      .map(newProperty => ({ property: newProperty, value })),
    ...getKeptMoves(steps, property, value).flatMap(({ binding, value: movedValue }) => {

      // a mapped value is the update path's
      const hintPath = movedValue !== value && getHintPath(steps, newTemplate, binding);

      return newTemplate.properties
        .filter(newProperty => isEditableProperty(newProperty, binding))
        .map(newProperty => ({ property: newProperty, value: movedValue, ...(hintPath && { hintPath }) }));
    })
  ];
}

function getDropIssue(value, property, continued, steps, newTemplate) {
  const reason = getDropReason(value, property, continued, steps);

  const hintBinding = reason === 'overwritten' ? property.binding
    : reason === 'moved-nowhere' ? getKeptMoves(steps, property, value)[0].binding
      : null;

  return {
    reason,
    newProperty: reason === 'moved-nowhere' ? null : continued[0],
    ...(hintBinding && { hintPath: getHintPath(steps, newTemplate, hintBinding) })
  };
}

function getDropReason(value, property, continued, steps) {
  const kept = getKeptMoves(steps, property, value);

  // a mapping onto its own binding replaces the value
  const overwritten = getMoved(steps, property, value).some(move => {
    return isSameBinding(move.binding, property.binding) &&
      !kept.some(({ binding }) => isSameBinding(binding, move.binding));
  });

  if (overwritten) {
    return 'overwritten';
  }

  // moved where no new property keeps it
  if (kept.length) {
    return 'moved-nowhere';
  }

  const choice = property.type === 'Dropdown';

  if (!choice && continued.some(newProperty => newProperty.type === 'Dropdown')) {
    return 'not-a-choice';
  }

  if (!choice || !continued.length) {
    return 'removed';
  }

  return 'choice-removed';
}

/**
 * Get the issues of a value kept by the given targets: none if one of them
 * keeps it as is.
 */
function getTargetIssues(source, targets) {
  const issues = targets.map(({ property: target, value }) => getIssues(source, target, value));

  if (issues.some(targetIssues => !targetIssues.length)) {
    return [];
  }

  const { property: newProperty, hintPath } = targets[0];

  return issues[0].map(reason => ({ reason, newProperty, ...(hintPath && { hintPath }) }));
}

/**
 * Get a value as the template names it, i.e. Boolean values as `true` or `false`.
 */
function toTemplateValue(property, value) {
  if (property.type === 'Boolean') {
    return [ true, false ].find(other => toStoredValue(property, other) === value) ?? value;
  }

  return value;
}

/**
 * Get a value as an element stores it: Boolean values cast to FEEL are stored
 * as expressions.
 */
function toStoredValue(property, value) {
  return typeof value === 'boolean' && shouldCastToFeel(property) ? toFeelExpression(value, property.type) : value;
}

/**
 * Get where update paths move a value to, as long as the moved value depends
 * on it: a mapping that turns every other value the property may hold into the
 * same value overwrites it.
 */
function getKeptMoves(steps, property, value) {
  const others = getOtherValues(property, value).map(other => getMoved(steps, property, other));

  return getMoved(steps, property, value).filter(({ binding, value: movedValue }) => {
    return movedValue === value || !others.length || others.some(other => {
      const otherMove = other.find(move => isSameBinding(move.binding, binding));

      return !otherMove || otherMove.value !== movedValue;
    });
  });
}

/**
 * Get the values, other than the given one, a property may hold: its choices,
 * or any input.
 */
function getOtherValues(property, value) {
  const values = property.type === 'Dropdown'
    ? property.choices.map(choice => choice.value)
    : property.type === 'Boolean' && ![ 'optional', 'required' ].includes(property.feel)
      ? [ true, false ].map(other => toStoredValue(property, other))
      : [ OTHER_INPUT ];

  return values.filter(other => other !== value);
}

function getMoved(steps, property, value) {
  return value === undefined ? [] : applyUpdateSteps(steps, other => isSameBinding(other, property.binding) ? value : undefined);
}

/**
 * Get all issues of a value that the target property keeps.
 */
function getIssues(source, target, value) {
  const issues = [];

  if (target.type === 'Dropdown' && !isChoice(value, target)) {

    // not a choice, so how a choice is interpreted does not apply
    return [ 'invalid-choice' ];
  }

  if (!isInput(value)) {
    if (validateProperty(value, target)) {
      issues.push('invalid-value');
    }

    return issues;
  }

  if (getKind(target) !== getKind(source)) {
    issues.push('type-changed');
  }

  // optional FEEL keeps both plain values and expressions
  if (getFeelValue(target) !== getFeelValue(source) && target.feel !== 'optional') {
    issues.push('feel-changed');
  }

  return [ ...issues, ...getInvalidations(source, target) ];
}

/**
 * Whether arbitrary input, valid for the source property, may be invalid for
 * the target property, as its constraints, or a new pattern, are stricter.
 */
function getInvalidations(source, target) {
  const {
    notEmpty,
    minLength = 0,
    maxLength = Infinity,
    pattern
  } = source.constraints || {};

  const constraints = target.constraints || {};

  // length and pattern do not apply to expressions
  const expression = source.feel === 'required' && target.feel;

  const issues = [];

  if (
    (constraints.notEmpty && !notEmpty) ||
    (!expression && (
      (constraints.minLength || 0) > minLength ||
      (constraints.maxLength || Infinity) < maxLength ||
      (constraints.pattern && !pattern)
    ))
  ) {
    issues.push('constraints-changed');
  }

  // whether another pattern accepts less is not decidable
  if (!expression && constraints.pattern && pattern && getPattern(constraints.pattern) !== getPattern(pattern)) {
    issues.push('pattern-changed');
  }

  return issues;
}

/**
 * The kind of value a property stores: Boolean and Number values are not
 * strings.
 */
function getKind(property) {
  return [ 'Boolean', 'Number' ].includes(property.type) ? property.type : 'String';
}

function getPattern(pattern) {
  return pattern && (pattern.value || pattern);
}

/**
 * Get a pointer to the update path hint writing a binding, the last one as later
 * writes win.
 */
function getHintPath(steps, newTemplate, binding) {
  let hintPath;

  for (const { path } of steps) {
    (path.hints || []).forEach((hint, index) => {
      if (isSameBinding(hint.to, binding)) {
        hintPath = `/updatePaths/${ newTemplate.updatePaths.indexOf(path) }/hints/${ index }`;
      }
    });
  }

  return hintPath;
}

/**
 * Get a pointer to a property, or to one of its nodes if it is set.
 */
function getPath(template, property, node) {
  const path = `/properties/${ template.properties.indexOf(property) }`;

  const set = node && node.split('/').reduce((object, key) => object && object[ key ], property) !== undefined;

  return set ? `${ path }/${ node }` : path;
}

function deduplicate(breakingChanges) {
  const seen = new Set();

  return breakingChanges.filter(({ reason, oldPath, value }) => {
    const key = JSON.stringify([ reason, oldPath, value ]);

    return !seen.has(key) && seen.add(key);
  });
}
