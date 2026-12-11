import { isString } from 'min-dash';

/**
 * FEEL expression prefix for a configuration reference in the env scope.
 */
const CONFIGURATION_REFERENCE_PREFIX = '=camunda.vars.env.';

/**
 * Get the name of the configuration instance a stored value references,
 * or `null` if it references none.
 *
 * @param {*} value
 *
 * @return {string|null}
 */
export function getConfigurationName(value) {
  if (!isString(value) || !value.startsWith(CONFIGURATION_REFERENCE_PREFIX)) {
    return null;
  }

  return value.slice(CONFIGURATION_REFERENCE_PREFIX.length) || null;
}
