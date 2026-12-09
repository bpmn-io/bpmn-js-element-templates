import { expect } from 'chai';

import TestContainer from 'mocha-test-container-support';

import {
  bootstrapModeler,
  getBpmnJS,
  inject
} from '../../../TestHelper';

import coreModule from 'bpmn-js/lib/core';
import modelingModule from 'bpmn-js/lib/features/modeling';
import zeebeModdlePackage from 'zeebe-bpmn-moddle/resources/zeebe.json';
import { BpmnPropertiesPanelModule } from 'bpmn-js-properties-panel';
import ZeebeBehaviorsModule from 'camunda-bpmn-js-behaviors/lib/camunda-cloud';

import elementTemplatesModule from 'src/cloud-element-templates';
import { findExtension } from 'src/cloud-element-templates/Helper';

import diagramXML from '../fixtures/simple.bpmn';

import jobWorkerUserTaskTemplate from '../fixtures/user-task-no-binding.json';
import userTaskTemplate from '../fixtures/user-task.json';


describe('provider/cloud-element-templates - UserTaskBehavior', function() {

  let container;

  beforeEach(function() {
    container = TestContainer.get(this);
  });

  beforeEach(bootstrapModeler(diagramXML, {
    container,
    modules: [
      coreModule,
      elementTemplatesModule,
      modelingModule,
      BpmnPropertiesPanelModule,
      ZeebeBehaviorsModule
    ],
    moddleExtensions: {
      zeebe: zeebeModdlePackage
    }
  }));


  it('should keep job worker user task when placed', inject(function() {

    // when
    const userTask = createElement(jobWorkerUserTaskTemplate);

    // then
    expect(findExtension(userTask, 'zeebe:UserTask')).not.to.exist;
  }));


  it('should keep Camunda user task when placed', inject(function() {

    // when
    const userTask = createElement(userTaskTemplate);

    // then
    expect(findExtension(userTask, 'zeebe:UserTask')).to.exist;
  }));

});


// helpers //////////

function createElement(template) {
  return getBpmnJS().invoke(function(canvas, elementTemplates, modeling) {
    elementTemplates.set([ template ]);

    return modeling.createShape(
      elementTemplates.createElement(template),
      { x: 300, y: 300 },
      canvas.getRootElement()
    );
  });
}
