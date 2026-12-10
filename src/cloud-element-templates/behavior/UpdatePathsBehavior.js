import CommandInterceptor from 'diagram-js/lib/command/CommandInterceptor';

import { isConditionMet } from '../util/conditionUtil';

import { getMovedValues } from '../util/updatePathsUtil';

import { getRawPropertyValue } from '../util/propertyUtil';


/**
 * Moves values as hinted by the new template's `updatePaths`, as part of the
 * template change: moved values are applied like preset values, so they win
 * over defaults, whatever activates their properties.
 */
export default class UpdatePathsBehavior extends CommandInterceptor {

  constructor(eventBus, elementTemplates) {
    super(eventBus);

    this.preExecute('propertiesPanel.zeebe.changeTemplate', (context) => {
      const {
        element,
        oldTemplate,
        newTemplate
      } = context;

      if (!oldTemplate || !newTemplate) {
        return;
      }

      const steps = elementTemplates._getUpdateSteps(oldTemplate, newTemplate);

      context.movedValues = getMovedValues(
        steps,
        oldTemplate,
        binding => getRawPropertyValue(element, { binding }),
        property => isConditionMet(element, oldTemplate.properties, property)
      );
    }, true);
  }
}

UpdatePathsBehavior.$inject = [
  'eventBus',
  'elementTemplates'
];
