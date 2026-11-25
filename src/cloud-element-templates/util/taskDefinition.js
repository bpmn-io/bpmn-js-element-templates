import {
  ZEEBE_TASK_DEFINITION,
  ZEEBE_TASK_DEFINITION_TYPE_TYPE
} from './bindingTypes';

export function getTaskDefinitionPropertyName(binding) {
  return binding.type === ZEEBE_TASK_DEFINITION_TYPE_TYPE ? 'type' : binding.property;
}

/**
 * Normalize the deprecated `zeebe:taskDefinition:type` binding to the
 * `zeebe:taskDefinition` binding it is an alias of.
 *
 * @param {Object} binding
 *
 * @return {Object}
 */
export function normalizeBinding(binding) {
  if (binding.type === ZEEBE_TASK_DEFINITION_TYPE_TYPE) {
    return { ...binding, type: ZEEBE_TASK_DEFINITION, property: 'type' };
  }

  return binding;
}
