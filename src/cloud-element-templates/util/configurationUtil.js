import { isString } from 'min-dash';

/**
 * How a `Configuration` property stores the chosen configuration instance: as
 * a FEEL expression referencing its cluster variable.
 */
const CONFIGURATION_REFERENCE_PREFIX = '=camunda.vars.env.';

/**
 * Create the `Configuration` property value that references the configuration
 * instance with the given name.
 *
 * @param {string} name name of the configuration instance
 *
 * @return {string}
 */
export function toConfigurationReference(name) {
  return `${ CONFIGURATION_REFERENCE_PREFIX }${ name }`;
}

/**
 * Get the name of the configuration instance a `Configuration` property value
 * references, or `null` if it references none.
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
