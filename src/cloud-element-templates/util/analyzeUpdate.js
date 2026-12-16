import {
  getUpdateSteps,
  getMovedValues,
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

import { getFeelValue, shouldCastToFeel, toFeelExpression } from './FeelUtil';

import { prepareChange } from './resolveUtil';

import { validateProperty } from './validateProperty';

/**
 * @typedef { 'removed' | 'choice-removed' | 'not-a-choice' | 'overwritten' | 'condition-changed' |
 *   'constraints-changed' | 'pattern-changed' | 'type-changed' | 'feel-changed' | 'kept-by-default'
 * } BreakingChangeReason
 *
 * @typedef { {
 *   type: 'drop' | 'invalidate' | 'reinterpret',
 *   reason: BreakingChangeReason,
 *   binding: Object,
 *   label?: string,
 *   value?: string,
 *   oldPath: string,
 *   newPath?: string,
 *   when?: Array<{ path: string, equals?: any, isEmpty?: boolean }>,
 *   message: string
 * } } BreakingChange
 *
 * `value` is the choice affected, for a `Dropdown`. `oldPath` and `newPath` are
 * JSON pointers to the properties involved. `when` is, for `condition-changed`,
 * a case in which the value is not carried over; no new property applies then,
 * so there is no `newPath`.
 *
 * @typedef { {
 *   breakingChanges: Array<BreakingChange>
 * } } UpdateAnalysis
 */

const USER_INPUT = '\u0000input:';

/**
 * Input other than the one analyzed, to tell whether a mapping depends on it.
 */
const OTHER_INPUT = `${ USER_INPUT }\u0000`;

/**
 * A value, other than the ones conditions name: not empty, and equal to none.
 */
const OTHER_VALUE = '\u0000other';

/**
 * The number of cases to check, at most, per value. Cases multiply with the
 * properties conditions refer to, and each resolves the template; beyond, a
 * value under a condition is reported as `condition-changed`, without a case.
 */
const MAX_CASES = 1024;

/**
 * Analyze how an element changes from one template to another, along the update
 * paths the new template declares, and by the rules the core applies.
 *
 * For a migration, pass the latest version of the migrated template as
 * `oldTemplate`: the core updates elements to it before migrating them.
 *
 * Breaking changes are user input discarded, invalidated, or reinterpreted.
 * Changed patterns are reported for manual review. Changes in what a value
 * means are not detected: none reported does not prove an update safe.
 *
 * @param {Object} oldTemplate
 * @param {Object} newTemplate
 *
 * @return {UpdateAnalysis}
 */
export function analyzeUpdate(oldTemplate, newTemplate) {
  const steps = getUpdateSteps(newTemplate, oldTemplate);

  // every value analyzed, and the ones that may be kept
  const analyzed = [];

  const entries = [];

  for (const property of oldTemplate.properties) {
    if (property.type === 'Hidden') {
      continue;
    }

    const continued = getContinued(property, steps, newTemplate);

    for (const value of getInputs(property)) {
      const targets = getTargets(value, property, continued, steps, newTemplate);

      const entry = { property, value, issues: [] };

      analyzed.push(entry);

      if (!targets.length) {
        entry.issues.push({ issue: getDropIssue(value, property, continued, steps), newProperty: continued[0] });

        continue;
      }

      entries.push(Object.assign(entry, {
        targets,
        expected: getExpected(steps, property, value),
        drivers: getDrivers([ property ], targets.map(({ property }) => property), oldTemplate, newTemplate, steps)
      }));
    }
  }

  const change = prepareChange(oldTemplate, newTemplate);

  for (const group of getGroups(entries)) {
    analyzeGroup(group, analyzed, change, steps, oldTemplate, newTemplate);
  }

  for (const entry of entries) {
    if (entry.issues.some(({ issue: [ type ] }) => type === 'drop')) {
      continue;
    }

    const defaulted = entry.targets
      .map(({ property }) => getDefaultedDriver(property, steps, oldTemplate, newTemplate))
      .find(Boolean);

    if (defaulted) {
      entry.issues.push({ issue: KEPT_BY_DEFAULT, newProperty: defaulted });
    }
  }

  return {
    breakingChanges: deduplicate(analyzed.flatMap(entry => entry.issues.map(issue => {
      return getBreakingChange(entry, issue, oldTemplate, newTemplate);
    })))
  };
}

/**
 * Get the values to analyze for a property: the choices a user may pick, or
 * input.
 */
function getInputs(property) {
  if (property.type === 'Dropdown') {
    return property.choices.map(choice => choice.value).filter(value => isUserInput(value, property));
  }

  if (property.type === 'Boolean') {
    return [
      ...[ true, false ].map(value => toStoredValue(property, value)).filter(value => isUserInput(value, property)),

      // an expression, if FEEL is allowed
      ...([ 'optional', 'required' ].includes(property.feel) ? [ getInput(property) ] : [])
    ];
  }

  return [ getInput(property) ];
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

function getBreakingChange({ property, value }, { issue: [ type, reason, message ], newProperty, when }, oldTemplate, newTemplate) {
  const { binding, label } = property;

  // a removed property or changed condition affects the property, whatever its value
  const choice = !isInput(value) && ![ 'removed', 'condition-changed', 'kept-by-default' ].includes(reason);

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
}

/**
 * Group values decided by the same conditions, to analyze them on one element.
 * A value its own conditions refer to decides cases itself, so it is analyzed
 * on its own.
 */
function getGroups(entries) {
  const groups = new Map();

  for (const entry of entries) {
    const ownKey = getBindingKey(entry.property.binding);

    const key = entry.drivers.has(ownKey)
      ? `${ ownKey } ${ entry.value }`
      : JSON.stringify([ ...entry.drivers.keys() ].sort());

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key).push(entry);
  }

  return groups.values();
}

/**
 * Analyze a group of values in every case of the conditions that decide them:
 * change an element holding them, and other input, as the core does, and check
 * where each value ends up.
 */
function analyzeGroup(group, analyzed, change, steps, oldTemplate, newTemplate) {
  const drivers = mergeDrivers(group);

  const cases = getCases(drivers, oldTemplate);

  // too many cases to decide: any condition may drop the value
  if (!cases) {
    for (const entry of group) {
      const { property, targets } = entry;

      const conditional = [ property, ...targets.map(({ property }) => property) ].some(({ condition }) => condition);

      entry.issues.push(
        ...(conditional ? [ { issue: CONDITION_CHANGED } ] : []),
        ...getTargetIssues(property, targets)
      );
    }

    return;
  }

  // other input the element holds, besides the values analyzed
  const input = new Map();

  for (const { property, value } of analyzed) {
    const key = getBindingKey(property.binding);

    if (!drivers.has(key) && !input.has(key)) {
      input.set(key, value);
    }
  }

  for (const round of getRounds(group)) {
    for (const given of cases) {
      const values = new Map(input);

      for (const [ key, { property, value } ] of given) {
        values.set(key, toStoredValue(property, value));
      }

      for (const { property, value } of round) {
        values.set(getBindingKey(property.binding), value);
      }

      const getOldValue = property => values.get(getBindingKey(property.binding));

      const { properties: resolved, movedValues } = changeElement(change, steps, oldTemplate, getOldValue);

      const properties = getByBinding(resolved);

      const moved = new Map(movedValues.map(({ binding, value }) => [ getBindingKey(binding), value ]));

      for (const entry of round) {
        const { property, issues } = entry;

        if (!isPropertyActive(property, oldTemplate.properties, withDefault(getOldValue))) {
          continue;
        }

        const holders = getHolders(properties, newTemplate, entry.expected);

        const overwritten = [ ...entry.expected ].some(([ key, value ]) => moved.has(key) && moved.get(key) !== value);

        if (holders.length) {
          issues.push(...getTargetIssues(property, holders));
        } else if (overwritten) {
          issues.push({ issue: OVERWRITTEN });
        } else if (!issues.some(({ issue }) => issue === CONDITION_CHANGED)) {
          issues.unshift({ issue: CONDITION_CHANGED, when: getWhen(given, oldTemplate) });
        }
      }
    }
  }
}

/**
 * Split a group into rounds, each analyzing at most one value per binding.
 */
function getRounds(group) {
  const rounds = [];

  for (const entry of group) {
    const round = rounds.find(round => !round.some(({ property }) => isSameBinding(property.binding, entry.property.binding)));

    if (round) {
      round.push(entry);
    } else {
      rounds.push([ entry ]);
    }
  }

  return rounds;
}

function mergeDrivers(group) {
  const drivers = new Map();

  for (const entry of group) {
    for (const [ key, { property, values } ] of entry.drivers) {
      if (!drivers.has(key)) {
        drivers.set(key, { property, values: [] });
      }

      const merged = drivers.get(key).values;

      merged.push(...values.filter(value => !merged.includes(value)));
    }
  }

  return drivers;
}

/**
 * Get the new properties continuing an old property, unless update paths move
 * its value elsewhere.
 */
function getContinued(property, steps, newTemplate) {
  const movedKeys = getMoved(steps, property, OTHER_VALUE).map(({ binding }) => getBindingKey(binding));

  return newTemplate.properties.filter(newProperty => {
    return !movedKeys.includes(getBindingKey(newProperty.binding)) &&
      findOldProperty({ properties: [ property ] }, newProperty);
  });
}

/**
 * Get the new properties that may keep a value: the continued ones that keep
 * it, and the ones update paths move it to.
 */
function getTargets(value, property, continued, steps, newTemplate) {
  return [
    ...continued
      .filter(newProperty => keepsValue(value, property, newProperty))
      .map(newProperty => ({ property: newProperty, value })),
    ...getKeptMoves(steps, property, value).flatMap(({ binding, value }) => {
      return newTemplate.properties
        .filter(newProperty => isEditableProperty(newProperty, binding))
        .map(newProperty => ({ property: newProperty, value }));
    })
  ];
}

function getDropIssue(value, property, continued, steps) {
  const kept = getKeptMoves(steps, property, value);

  // a mapping onto its own binding replaces the value
  const overwritten = getMoved(steps, property, value).some(move => {
    return isSameBinding(move.binding, property.binding) &&
      !kept.some(({ binding }) => isSameBinding(binding, move.binding));
  });

  if (overwritten) {
    return OVERWRITTEN;
  }

  if (isInput(value) && continued.some(newProperty => newProperty.type === 'Dropdown')) {
    return [ 'drop', 'not-a-choice', 'not carried over, unless it matches a choice' ];
  }

  if (isInput(value) || !continued.length) {
    return [ 'drop', 'removed', 'not carried over, removed' ];
  }

  return [ 'drop', 'choice-removed', 'not carried over, choice removed' ];
}

/**
 * Change an element, holding the given values, from the old to the new
 * template, as the core does.
 *
 * @return { { properties: Array<Object>, movedValues: Array<Object> } }
 * resolved properties that apply, and the values update paths move
 */
function changeElement(change, steps, oldTemplate, getOldValue) {
  const getValue = withDefault(getOldValue);

  const movedValues = getMovedValues(
    steps,
    oldTemplate,
    binding => getValue(oldTemplate.properties.find(property => isSameBinding(property.binding, binding))),
    property => isPropertyActive(property, oldTemplate.properties, getValue)
  );

  return {
    properties: change.resolve({ getExplicitValue: getOldValue, movedValues }).properties,
    movedValues
  };
}

/**
 * Get the values that keep a value after the change, by binding: the value
 * itself, or where update paths move it.
 */
function getExpected(steps, property, value) {
  const expected = new Map([ [ getBindingKey(property.binding), value ] ]);

  // moved values win over the value kept
  for (const { binding } of getMoved(steps, property, value)) {
    expected.delete(getBindingKey(binding));
  }

  for (const { binding, value: movedValue } of getKeptMoves(steps, property, value)) {
    expected.set(getBindingKey(binding), movedValue);
  }

  return expected;
}

/**
 * Index properties that apply by binding.
 */
function getByBinding(properties) {
  const byBinding = new Map();

  for (const property of properties) {
    const key = getBindingKey(property.binding);

    byBinding.set(key, [ ...(byBinding.get(key) || []), property ]);
  }

  return byBinding;
}

/**
 * Get the new properties that hold the expected value after the change.
 */
function getHolders(byBinding, newTemplate, expected) {
  return [ ...expected ].flatMap(([ key, value ]) => {
    return (byBinding.get(key) || [])
      .filter(resolved => resolved.type !== 'Hidden' && resolved.value === value)
      .map(resolved => ({
        property: findResolved(newTemplate, resolved),
        value
      }));
  });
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

const OVERWRITTEN = [ 'drop', 'overwritten', 'not carried over, overwritten by update path' ];

const KEPT_BY_DEFAULT = [ 'drop', 'kept-by-default', 'carried over by a default only, add an update path' ];

/**
 * Get a property new to the template whose default value alone keeps the given
 * one active: no update path sets it, and the given property, or one it depends
 * on, does not apply for each of its values.
 *
 * Updates across versions apply update paths, not the defaults of versions in
 * between, so a later version may drop the value.
 */
function getDefaultedDriver(property, steps, oldTemplate, newTemplate, seen = new Set()) {
  if (seen.has(property)) {
    return;
  }

  seen.add(property);

  const { condition } = property;

  for (const simpleCondition of condition ? condition.allMatch || [ condition ] : []) {
    const related = findProperty(newTemplate, simpleCondition.property);

    if (!related) {
      continue;
    }

    const defaulted = getDefaultedDriver(related, steps, oldTemplate, newTemplate, seen);

    if (defaulted) {
      return defaulted;
    }

    if (
      'isActive' in simpleCondition ||
      related.type === 'Hidden' ||
      getDefaultFixedValue(related) === undefined ||
      !isNew(related, steps, oldTemplate)
    ) {
      continue;
    }

    const met = getValues(related).every(value => {
      return isPropertyActive({ condition: simpleCondition }, newTemplate.properties, () => toStoredValue(related, value));
    });

    if (!met) {
      return related;
    }
  }
}

/**
 * Whether elements of the old template hold no value for a property: none
 * binds it, and no update path sets it.
 */
function isNew(property, steps, oldTemplate) {
  return !oldTemplate.properties.some(other => isSameBinding(other.binding, property.binding)) &&
    !steps.some(({ path }) => (path.hints || []).some(({ to }) => isSameBinding(to, property.binding)));
}

/**
 * Get the old properties the conditions of the given properties refer to, and
 * the values that decide them. Properties are matched by their binding, or by
 * the update paths moving their values, so a case applies to both templates.
 *
 * @return {Map<string, { property: Object, values: Array<any> }>}
 */
function getDrivers(oldProperties, newProperties, oldTemplate, newTemplate, steps) {
  const drivers = new Map();

  const addDriver = (property, condition) => {
    const key = getBindingKey(property.binding);

    if (!drivers.has(key)) {
      drivers.set(key, { property, values: [] });
    }

    const { values } = drivers.get(key);

    const add = value => !values.includes(value) && values.push(value);

    // properties sharing a binding hold the values of each
    getValues(property).forEach(add);

    if (values.includes(OTHER_VALUE)) {

      // values update paths map decide, too
      getMappedKeys(steps, property.binding).forEach(add);

      [ condition.equals, ...(condition.oneOf || []) ].filter(value => value !== undefined).forEach(add);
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

      // whether the related property applies decides, too
      collect(related, template, seen);

      if ('isActive' in simpleCondition) {
        continue;
      }

      const oldProperty = template === oldTemplate
        ? related
        : oldTemplate.properties.find(other => isSameBinding(other.binding, related.binding)) ||
          oldTemplate.properties.find(other => {
            return getMoved(steps, other, OTHER_VALUE).some(({ binding }) => isSameBinding(binding, related.binding));
          });

      if (!oldProperty) {
        continue;
      }

      for (const other of oldTemplate.properties) {
        if (other.type === 'Hidden' || !isSameBinding(other.binding, oldProperty.binding)) {
          continue;
        }

        // whether the old property applies decides, too
        if (other !== related) {
          collect(other, oldTemplate, seen);
        }

        addDriver(other, simpleCondition);
      }
    }
  };

  oldProperties.forEach(property => collect(property, oldTemplate));
  newProperties.forEach(property => collect(property, newTemplate));

  return drivers;
}

/**
 * Get the cases of the given drivers: every combination of values an element
 * may hold.
 *
 * @return {Array<Map<string, { property: Object, value: any }>> | null} null if there are too many
 */
function getCases(drivers, oldTemplate) {
  let cases = [ new Map() ];

  for (const [ key, { property, values } ] of drivers) {
    if (cases.length * values.length > MAX_CASES) {
      return null;
    }

    cases = cases.flatMap(given => values.map(value => new Map(given).set(key, { property, value })));
  }

  const possible = new Map();

  for (const given of cases) {
    const held = getHeld(given, oldTemplate);

    if (held) {
      possible.set(JSON.stringify([ ...held ].map(([ key, { value } ]) => [ key, value ])), held);
    }
  }

  return [ ...possible.values() ];
}

/**
 * Get the values an element holds in a case: none for a binding no property
 * applies to, as the template does not govern it. Null if a property that
 * applies cannot hold its value, e.g. a choice of another `Dropdown` on the
 * same binding.
 */
function getHeld(given, oldTemplate) {
  let held = new Map(given);

  for (let pass = 0; pass <= given.size; pass++) {
    const getValue = withDefault(property => {
      const { value } = held.get(getBindingKey(property.binding)) || {};

      return toStoredValue(property, value);
    });

    const active = oldTemplate.properties.filter(property => isPropertyActive(property, oldTemplate.properties, getValue));

    const next = new Map();

    for (const [ key, { property, value } ] of held) {
      const holders = active.filter(other => getBindingKey(other.binding) === key);

      if (!holders.length) {
        next.set(key, { property, value: undefined });
      } else if (value !== undefined && holders.every(holder => holder.type === 'Dropdown' && !isChoice(value, holder))) {
        return null;
      } else {
        next.set(key, { property, value });
      }
    }

    if ([ ...next ].every(([ key, { value } ]) => held.get(key).value === value)) {
      return held;
    }

    held = next;
  }

  return held;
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
 * Get the values update paths map explicitly, from a binding.
 */
function getMappedKeys(steps, binding) {
  return steps.flatMap(({ path }) => (path.hints || [])
    .filter(({ from, values }) => values && isSameBinding(from, binding))
    .flatMap(({ values }) => Object.keys(values).filter(key => key !== '*')));
}

/**
 * Get a value as an element stores it: Boolean values cast to FEEL are stored
 * as expressions.
 */
function toStoredValue(property, value) {
  return typeof value === 'boolean' && shouldCastToFeel(property) ? toFeelExpression(value, property.type) : value;
}

function withDefault(getValue) {
  return property => {
    const value = property.type === 'Hidden' ? undefined : getValue(property);

    return value === undefined ? getDefaultFixedValue(property) : value;
  };
}

/**
 * Get where update paths move a value to, as long as the moved value depends
 * on it: a mapping that turns any input into the same value overwrites it.
 */
function getKeptMoves(steps, property, value) {
  const other = getMoved(steps, property, OTHER_INPUT);

  return getMoved(steps, property, value).filter(({ binding, value: movedValue }) => {
    const otherMove = other.find(move => isSameBinding(move.binding, binding));

    return movedValue === value || !otherMove || otherMove.value !== movedValue;
  });
}

function getMoved(steps, property, value) {
  return value === undefined ? [] : applyUpdateSteps(steps, other => isSameBinding(other, property.binding) ? value : undefined);
}

/**
 * Describe a case, in the terms of template conditions.
 */
function getWhen(given, oldTemplate) {
  return [ ...given.values() ].map(({ property, value }) => {
    const path = getPath(oldTemplate, getHolder(oldTemplate, property, value));

    if (value === OTHER_VALUE) {
      return { path, isEmpty: false };
    }

    return value === undefined ? { path, isEmpty: true } : { path, equals: value };
  });
}

/**
 * Get the property offering a value, of the ones sharing the given one's binding.
 */
function getHolder(oldTemplate, property, value) {
  return oldTemplate.properties.find(other => {
    return other.type === 'Dropdown' && isSameBinding(other.binding, property.binding) && isChoice(value, other);
  }) || property;
}

/**
 * Get all issues of a value that the target property keeps.
 */
function getIssues(source, target, value) {
  const issues = [];

  if (target.type === 'Dropdown' && !isChoice(value, target)) {

    // not a choice, so how a choice is interpreted does not apply
    return [ [ 'invalidate', 'not-a-choice', isInput(value) ? 'may not be a valid choice' : 'not a valid choice' ] ];
  }

  if (!isInput(value)) {
    if (validateProperty(value, target)) {
      issues.push([ 'invalidate', 'constraints-changed', 'invalid, constraints changed' ]);
    }

    return issues;
  }

  if (getKind(target) !== getKind(source)) {
    issues.push([ 'reinterpret', 'type-changed', 'interpreted differently, type changed' ]);
  }

  if (getFeelValue(target) !== getFeelValue(source)) {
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

/**
 * Find the property a resolved one copies; properties may share a binding.
 */
function findResolved(template, resolved) {
  return template.properties.find(property => {
    return property.binding === resolved.binding && property.condition === resolved.condition;
  });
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

function deduplicate(breakingChanges) {
  const seen = new Set();

  return breakingChanges.filter(({ reason, oldPath, value }) => {
    const key = JSON.stringify([ reason, oldPath, value ]);

    return !seen.has(key) && seen.add(key);
  });
}
