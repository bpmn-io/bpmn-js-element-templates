import {
  findOldProperty,
  getDefaultFixedValue,
  keepsValue
} from './carryOverUtil';

import { isPropertyActive } from './conditionUtil';

import { getDefaultValue } from '../Helper';

import { getBindingKey } from './updatePathsUtil';

import {
  CONDITIONAL_EVENT_DEFINITION_PROPERTY,
  CONDITIONAL_EVENT_DEFINITION_ZEEBE_CONDITIONAL_FILTER_PROPERTY
} from './bindingTypes';

// kept from an old template only, not from untemplated elements
const TEMPLATE_OWNED_TYPES = [
  CONDITIONAL_EVENT_DEFINITION_PROPERTY,
  CONDITIONAL_EVENT_DEFINITION_ZEEBE_CONDITIONAL_FILTER_PROPERTY
];

/**
 * Resolve the properties of a template an element changes to, before anything
 * is written: the value of each property, preset, moved, kept or default, and,
 * on these values, the properties that apply.
 *
 * Conditions are checked on these values, not on the element before the
 * change: a condition may depend on a value the change sets, e.g. one an
 * update path maps.
 *
 * Returned properties carry their value, pinned, so that writing them decides
 * nothing anymore: kept values are marked `_keptValue`, and not written.
 *
 * @param {Object|undefined} oldTemplate
 * @param {Object} newTemplate with preset values applied
 * @param {ElementState} element
 *
 * @return {Object} template with the properties that apply
 *
 * @throws {Error} if conditions do not settle
 */
export function resolveTemplate(oldTemplate, newTemplate, element) {
  return prepareChange(oldTemplate, newTemplate).resolve(element);
}

/**
 * @typedef { {
 *   getExplicitValue: (property: Object) => any,
 *   movedValues?: Array<{ binding: Object, value: any }>,
 *   isActive?: (property: Object, properties: Array<Object>, getValue: Function) => boolean
 * } } ElementState
 *
 * `getExplicitValue` reads a value explicitly set, undefined if not set.
 * `movedValues` are the values update paths move.
 */

/**
 * Prepare a change from one template to another, to resolve it for elements,
 * cf. `resolveTemplate`: what depends on the templates only is decided once.
 *
 * @param {Object|undefined} oldTemplate
 * @param {Object} newTemplate with preset values applied
 *
 * @return { { resolve: (element: ElementState) => Object } }
 */
export function prepareChange(oldTemplate, newTemplate) {
  const keys = new Map();

  const byBinding = new Map();

  const sources = newTemplate.properties.map(property => {
    const key = getBindingKey(property.binding);

    keys.set(property, key);

    byBinding.set(key, [ ...(byBinding.get(key) || []), property ]);

    const oldProperty = findOldProperty(oldTemplate, property);

    return {
      oldProperty,

      // a Dropdown reads its own value, as choices may have changed
      readFrom: oldProperty && property.type !== 'Dropdown' ? oldProperty : property,
      isOwned: !oldProperty && TEMPLATE_OWNED_TYPES.includes(property.binding.type)
    };
  });

  const resolve = ({ getExplicitValue, movedValues = [], isActive = isPropertyActive }) => {
    const moved = getMoved(movedValues, byBinding);

    const properties = newTemplate.properties.map((property, index) => {
      return resolveProperty(property, sources[ index ], moved.get(property), getExplicitValue);
    });

    const resolvedKeys = new Map(properties.map((resolved, index) => [ resolved, keys.get(newTemplate.properties[ index ]) ]));

    let active = properties;

    // each pass settles a property, unless conditions depend on each other
    for (let pass = 0; pass <= properties.length; pass++) {
      const getResolvedValue = getActiveValue(active, resolvedKeys);

      const next = properties.filter(property => isActive(property, properties, getResolvedValue));

      if (next.length === active.length && next.every((property, index) => property === active[ index ])) {
        return {
          ...newTemplate,
          properties: active
        };
      }

      active = next;
    }

    throw new Error(`template <${ newTemplate.id }>: conditions do not settle`);
  };

  return { resolve };
}

/**
 * Get moved values by the editable properties they apply to.
 */
function getMoved(movedValues, byBinding) {
  const moved = new Map();

  for (const { binding, value } of movedValues) {
    for (const property of byBinding.get(getBindingKey(binding)) || []) {
      if (property.type !== 'Hidden' && !moved.has(property)) {
        moved.set(property, { value });
      }
    }
  }

  return moved;
}

/**
 * Pin the value of a property: preset, moved, kept, default, or generated.
 * Pinned values are marked `_presetValue`, so that they are written as they are.
 */
function resolveProperty(property, { oldProperty, readFrom, isOwned }, moved, getExplicitValue) {
  if (property._presetValue) {
    return property;
  }

  if (property.type !== 'Hidden') {

    if (moved) {
      return { ...property, value: moved.value, _presetValue: true };
    }

    const value = getExplicitValue(readFrom);

    if (value !== undefined && !isOwned && keepsValue(value, oldProperty, property)) {
      return { ...property, value, _keptValue: true };
    }
  }

  // a generated value is generated here, as conditions may depend on it
  if (property.value === undefined && property.generatedValue) {
    return { ...property, value: getDefaultValue(property), _presetValue: true };
  }

  return { ...property, _presetValue: true };
}

/**
 * Read values as the element holds them once the active properties are
 * written: by binding, from the first active property with that binding.
 * Other bindings are not governed by the template, so they are cleaned up.
 *
 * Values are interpreted by the property read, as the element reader does.
 */
function getActiveValue(active, keys) {
  const values = new Map();

  for (const property of active) {
    const key = keys.get(property);

    if (!values.has(key)) {

      // a kept value is not written, so it is read as the element holds it
      values.set(key, property._keptValue ? property.value : getDefaultFixedValue(property));
    }
  }

  return property => toConditionValue(property, values.get(keys.get(property)));
}

function toConditionValue(property, value) {
  if (property.type === 'Boolean' && (value === 'true' || value === 'false')) {
    return value === 'true';
  }

  return value;
}
