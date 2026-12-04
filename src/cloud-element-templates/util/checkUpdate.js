import {
  getUpdateSteps,
  applyUpdateSteps,
  getBindingKey,
  isEditableProperty,
  isSameBinding
} from './updatePathsUtil';

import {
  findOldProperty,
  getDefaultFixedValue,
  isChoice,
  isUserInput,
  keepsValue
} from './carryOverUtil';

import { isPropertyActive } from './conditionUtil';

import { validateProperty } from './validateProperty';

/**
 * @typedef { 'removed' | 'choice-removed' | 'not-a-choice' | 'condition-changed' |
 *   'constraints-changed' | 'pattern-changed' | 'type-changed' | 'feel-changed'
 * } UpdateFindingReason
 *
 * @typedef { {
 *   type: 'drop' | 'invalidate' | 'reinterpret',
 *   reason: UpdateFindingReason,
 *   binding: Object,
 *   label?: string,
 *   value?: string,
 *   oldPath: string,
 *   newPath?: string,
 *   when?: Array<{ path: string, equals?: any, isEmpty?: boolean }>,
 *   message: string
 * } } UpdateFinding
 *
 * `value` is the choice affected, for a `Dropdown`. `oldPath` and `newPath` are
 * JSON pointers to the properties involved. `when` is, for `condition-changed`,
 * a case in which the value is not carried over; no new property applies then,
 * so there is no `newPath`.
 */

const USER_INPUT = Symbol('user input');

/**
 * A value, other than the ones conditions name: not empty, and equal to none.
 */
const OTHER_VALUE = '\u0000other';

/**
 * The number of cases to check, at most, per value: about 15 ms. Real
 * templates need few (REST connector: 12, at most); beyond, a value under a
 * condition is reported as `condition-changed`, without a case.
 */
const MAX_CASES = 1024;

/**
 * Check which user input an element would lose when it changes from one
 * template to another, along the update paths the new template declares, and
 * by the rules the core applies.
 *
 * Changed patterns are reported for manual review. Changes in what a value
 * means are not detected: no findings does not mean the update is safe.
 *
 * @param {Object} oldTemplate
 * @param {Object} newTemplate
 *
 * @return {Array<UpdateFinding>}
 */
export function checkUpdate(oldTemplate, newTemplate) {
  const steps = getUpdateSteps(newTemplate, oldTemplate);

  const findings = [];

  for (const property of oldTemplate.properties) {
    if (property.type === 'Hidden') {
      continue;
    }

    const values = property.type === 'Dropdown'
      ? property.choices.map(choice => choice.value).filter(value => isUserInput(value, property))
      : [ USER_INPUT ];

    for (const value of values) {
      findings.push(...checkValue(value, property, steps, oldTemplate, newTemplate));
    }
  }

  return deduplicate(findings);
}

function checkValue(value, property, steps, oldTemplate, newTemplate) {
  const { binding, label } = property;

  const finding = ({ issue: [ type, reason, message ], newProperty, when }) => {

    // a removed property or changed condition affects the property, whatever its value
    const choice = value !== USER_INPUT && ![ 'removed', 'condition-changed' ].includes(reason);

    return {
      type,
      reason,
      binding,
      label,
      ...(choice && { value }),
      oldPath: getPath(oldTemplate, property),
      ...(newProperty && reason !== 'condition-changed' && { newPath: getPath(newTemplate, newProperty) }),
      ...(when && { when }),
      message: `${ getName(property) }${ choice ? ` choice <${ value }>` : '' }: ${ message }`
    };
  };

  const { continued, targets } = getTargets(value, property, steps, newTemplate);

  if (!targets.length) {
    return [ finding({ issue: getDropIssue(value, continued), newProperty: continued[0] }) ];
  }

  return getCaseIssues(value, property, targets, steps, oldTemplate, newTemplate).map(finding);
}

/**
 * Get the new properties that keep a value: the ones continuing the old
 * property, and the ones update paths move it to. Moved values are written
 * after the template is changed, so they win.
 */
function getTargets(value, property, steps, newTemplate) {
  const moved = applyUpdateSteps(steps, other => isSameBinding(other, property.binding) ? value : undefined);

  const movedKeys = moved.map(({ binding }) => getBindingKey(binding));

  const continued = newTemplate.properties.filter(newProperty => {
    return !movedKeys.includes(getBindingKey(newProperty.binding)) &&
      findOldProperty({ properties: [ property ] }, newProperty);
  });

  const targets = [
    ...continued
      .filter(newProperty => keepsValue(value, property, newProperty))
      .map(newProperty => ({ property: newProperty, value })),
    ...moved.flatMap(({ binding, value }) => {
      return newTemplate.properties
        .filter(newProperty => isEditableProperty(newProperty, binding))
        .map(newProperty => ({ property: newProperty, value }));
    })
  ];

  return { continued, targets };
}

function getDropIssue(value, continued) {
  if (value === USER_INPUT && continued.some(newProperty => newProperty.type === 'Dropdown')) {
    return [ 'drop', 'not-a-choice', 'not carried over, unless it matches a choice' ];
  }

  if (value === USER_INPUT || !continued.length) {
    return [ 'drop', 'removed', 'not carried over, removed' ];
  }

  return [ 'drop', 'choice-removed', 'not carried over, choice removed' ];
}

/**
 * Get the issues of a value across the cases the old property applies in: it
 * is dropped in a case no target applies in (`condition-changed`, naming the
 * first such case), and has the issues of the targets that apply otherwise.
 */
function getCaseIssues(value, property, targets, steps, oldTemplate, newTemplate) {
  const cases = getCases([ property ], targets.map(({ property }) => property), oldTemplate, newTemplate, steps);

  // too many cases to decide: any condition may drop the value
  if (!cases) {
    const conditional = [ property, ...targets.map(({ property }) => property) ].some(({ condition }) => condition);

    return [
      ...(conditional ? [ { issue: CONDITION_CHANGED } ] : []),
      ...getTargetIssues(property, targets)
    ];
  }

  const issues = [];

  for (const given of cases) {
    if (!isPropertyActive(property, oldTemplate.properties, getCaseValue(given))) {
      continue;
    }

    const getNewValue = getCaseValue(given, steps);

    const active = targets.filter(({ property }) => isPropertyActive(property, newTemplate.properties, getNewValue));

    if (active.length) {
      issues.push(...getTargetIssues(property, active));
    } else if (!issues.some(({ issue }) => issue === CONDITION_CHANGED)) {
      issues.unshift({ issue: CONDITION_CHANGED, when: getWhen(given, oldTemplate) });
    }
  }

  return issues;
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

  return issues[0].map(issue => ({ issue, newProperty: targets[0].property }));
}

const CONDITION_CHANGED = [ 'drop', 'condition-changed', 'may not be carried over, condition changed' ];

/**
 * Get the cases that decide which of the given properties apply: every
 * combination of values the properties their conditions refer to may hold.
 * Properties are matched by their binding, or by the update paths moving their
 * values, so a case applies to both templates; properties new in the new
 * template hold their default.
 *
 * @return {Array<Map<string, { property: Object, value: any }>> | null} null if there are too many
 */
function getCases(oldProperties, newProperties, oldTemplate, newTemplate, steps) {
  const drivers = new Map();

  const addDriver = (property, condition) => {
    const key = getBindingKey(property.binding);

    if (!drivers.has(key)) {
      drivers.set(key, { property, values: getValues(property) });
    }

    const { values } = drivers.get(key);

    if (values.includes(OTHER_VALUE)) {
      for (const value of [ condition.equals, ...(condition.oneOf || []) ]) {
        if (value !== undefined && !values.includes(value)) {
          values.push(value);
        }
      }
    }
  };

  const collect = (property, template, seen = new Set()) => {
    if (seen.has(property)) {
      return;
    }

    seen.add(property);

    const { condition } = property;

    for (const simpleCondition of condition ? condition.allMatch || [ condition ] : []) {
      const related = findProperty(template, simpleCondition.property);

      if (!related) {
        continue;
      }

      if ('isActive' in simpleCondition) {
        collect(related, template, seen);
        continue;
      }

      const oldProperty = template === oldTemplate
        ? related
        : oldTemplate.properties.find(other => isSameBinding(other.binding, related.binding)) ||
          oldTemplate.properties.find(other => {
            return getMoved(steps, other, OTHER_VALUE).some(({ binding }) => isSameBinding(binding, related.binding));
          });

      if (oldProperty && oldProperty.type !== 'Hidden') {
        addDriver(oldProperty, simpleCondition);
      }
    }
  };

  oldProperties.forEach(property => collect(property, oldTemplate));
  newProperties.forEach(property => collect(property, newTemplate));

  let cases = [ new Map() ];

  for (const [ key, { property, values } ] of drivers) {
    if (cases.length * values.length > MAX_CASES) {
      return null;
    }

    cases = cases.flatMap(given => values.map(value => new Map(given).set(key, { property, value })));
  }

  return cases;
}

/**
 * Get the values a property may hold, to decide conditions: its choices, or,
 * for free input, none or another one.
 */
function getValues(property) {
  if (property.type === 'Dropdown') {
    return [ ...(property.optional ? [ undefined ] : []), ...property.choices.map(choice => choice.value) ];
  }

  if (property.type === 'Boolean') {
    return [ true, false ];
  }

  return [ undefined, OTHER_VALUE ];
}

/**
 * Read the values of a case, for the old template, or, given the update steps,
 * for the new template: moved values win, as the core applies them last.
 */
function getCaseValue(given, steps) {
  const moved = steps
    ? [ ...given.values() ].flatMap(({ property, value }) => getMoved(steps, property, value))
    : [];

  return property => {
    if (property.type === 'Hidden') {
      return getDefaultFixedValue(property);
    }

    const movedValue = moved.find(({ binding }) => isSameBinding(binding, property.binding));

    if (movedValue) {
      return movedValue.value;
    }

    const entry = given.get(getBindingKey(property.binding));

    return entry ? entry.value : getDefaultFixedValue(property);
  };
}

function getMoved(steps, property, value) {
  return value === undefined ? [] : applyUpdateSteps(steps, other => isSameBinding(other, property.binding) ? value : undefined);
}

/**
 * Describe a case, in the terms of template conditions.
 */
function getWhen(given, oldTemplate) {
  return [ ...given.values() ].map(({ property, value }) => {
    const path = getPath(oldTemplate, property);

    if (value === OTHER_VALUE) {
      return { path, isEmpty: false };
    }

    return value === undefined ? { path, isEmpty: true } : { path, equals: value };
  });
}

/**
 * Get all issues of a value that the target property keeps.
 */
function getIssues(source, target, value) {
  const issues = [];

  if (target.type === 'Dropdown' && !isChoice(value, target)) {
    issues.push([ 'invalidate', 'not-a-choice', value === USER_INPUT ? 'may not be a valid choice' : 'not a valid choice' ]);
  }

  if (value !== USER_INPUT) {
    if (validateProperty(value, target)) {
      issues.push([ 'invalidate', 'constraints-changed', 'invalid, constraints changed' ]);
    }

    return issues;
  }

  if (getKind(target) !== getKind(source)) {
    issues.push([ 'reinterpret', 'type-changed', 'interpreted differently, type changed' ]);
  }

  if (target.feel !== source.feel) {
    issues.push([ 'reinterpret', 'feel-changed', 'interpreted differently, FEEL mode changed' ]);
  }

  return [ ...issues, ...getInvalidations(source, target) ];
}

/**
 * Whether arbitrary input, valid for the source property, may be invalid for
 * the target property, as its constraints are stricter. A changed pattern may
 * be, and needs to be verified manually.
 */
function getInvalidations(source, target) {
  const {
    notEmpty,
    minLength = 0,
    maxLength = Infinity,
    pattern
  } = source.constraints || {};

  const constraints = target.constraints || {};

  const issues = [];

  if (
    (constraints.notEmpty && !notEmpty) ||
    (constraints.minLength || 0) > minLength ||
    (constraints.maxLength || Infinity) < maxLength
  ) {
    issues.push([ 'invalidate', 'constraints-changed', 'may become invalid, constraints changed' ]);
  }

  if (constraints.pattern && getPattern(constraints.pattern) !== getPattern(pattern)) {
    issues.push([ 'invalidate', 'pattern-changed', 'may become invalid, pattern changed' ]);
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

function findProperty(template, id) {
  return template.properties.find(property => property.id === id);
}

function getPath(template, property) {
  return `/properties/${ template.properties.indexOf(property) }`;
}

function getName(property) {
  return property.label || JSON.stringify(property.binding);
}

function deduplicate(findings) {
  const seen = new Set();

  return findings.filter(({ reason, oldPath, value }) => {
    const key = JSON.stringify([ reason, oldPath, value ]);

    return !seen.has(key) && seen.add(key);
  });
}
