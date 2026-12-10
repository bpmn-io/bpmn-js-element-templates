import {
  bootstrapModeler,
  getBpmnJS,
  inject,
  withBpmnJs
} from 'test/TestHelper';

import { expect } from 'chai';

import TestContainer from 'mocha-test-container-support';

import CoreModule from 'bpmn-js/lib/core';
import ElementTemplatesModule from 'src/cloud-element-templates';
import ModelingModule from 'bpmn-js/lib/features/modeling';
import { BpmnPropertiesPanelModule } from 'bpmn-js-properties-panel';
import ZeebeBehaviorsModule from 'camunda-bpmn-js-behaviors/lib/camunda-cloud';


import zeebeModdlePackage from 'zeebe-bpmn-moddle/resources/zeebe.json';

import {
  getBusinessObject, is
} from 'bpmn-js/lib/util/ModelUtil';

import {
  findConditionalEventDefinition,
  findExtension,
  findInputParameter,
  findMessage,
  findOutputParameter,
  findSignal,
  findTaskHeader,
  findTimerEventDefinition,
  findZeebeProperty,
  findZeebeSubscription
} from 'src/cloud-element-templates/Helper';

import {
  createInputParameter,
  createOutputParameter,
  createZeebeProperty
} from 'src/cloud-element-templates/CreateHelper';

import {
  find,
  isArray,
  isString,
  isUndefined
} from 'min-dash';

const modules = [
  CoreModule,
  ElementTemplatesModule,
  ModelingModule,
  BpmnPropertiesPanelModule,
  {
    propertiesPanel: [ 'value', { registerProvider() {} } ]
  },
  ZeebeBehaviorsModule
];

const moddleExtensions = {
  zeebe: zeebeModdlePackage
};


describe('cloud-element-templates/cmd - ChangeElementTemplateHandler', function() {

  let container;

  beforeEach(function() {
    container = TestContainer.get(this);
  });

  function bootstrap(diagramXML) {
    return bootstrapModeler(diagramXML, {
      container,
      modules,
      moddleExtensions
    });
  }


  describe('change template (new template specified)', function() {

    describe('update zeebe:modelerTemplate and zeebe:modelerTemplateVersion', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));

      const newTemplate = require('./task-template-1.json');


      it('execute', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        // when
        changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'task-template', 1);
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        expectNoElementTemplate(task);
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        expectElementTemplate(task, 'task-template', 1);
      }));

    });


    describe('update zeebe:modelerTemplateIcon', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));

      const newTemplate = require('./icon-template-1.json');


      it('execute', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        // when
        changeTemplate(task, newTemplate);

        // then
        const icon = getBusinessObject(task).get('zeebe:modelerTemplateIcon');

        expect(icon).to.exist;
        expect(icon).to.eql("data:image/svg+xml,%3Csvg width='24' height='24'%3C/svg%3E");
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        const icon = getBusinessObject(task).get('zeebe:modelerTemplateIcon');

        expect(icon).to.not.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        const icon = getBusinessObject(task).get('zeebe:modelerTemplateIcon');

        expect(icon).to.exist;
        expect(icon).to.eql("data:image/svg+xml,%3Csvg width='24' height='24'%3C/svg%3E");
      }));

    });


    describe('update name', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));

      const newTemplate = require('./task-template-1.json');


      it('execute', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1'),
              businessObject = getBusinessObject(task);

        // when
        changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'task-template', 1);

        const name = businessObject.get('bpmn:name');

        expect(name).to.exist;
        expect(name).to.equal('task-name');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1'),
              businessObject = task.businessObject;

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        expectNoElementTemplate(task);

        const name = businessObject.get('bpmn:name');

        expect(name).not.to.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1'),
              businessObject = task.businessObject;

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        expectElementTemplate(task, 'task-template', 1);

        const name = businessObject.get('bpmn:name');

        expect(name).to.exist;
        expect(name).to.equal('task-name');
      }));

    });


    describe('update zeebe:taskDefinition', function() {

      describe('zeebe:taskDefinition:type specified', function() {

        beforeEach(bootstrap(require('./task-definition.bpmn').default));

        const newTemplate = require('./task-template-1.json');


        it('execute', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_2');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template', 1);

          const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

          expect(taskDefinition).to.exist;
          expect(taskDefinition.get('type')).to.equal('task-type');

          expect(taskDefinition.$parent).to.equal(getBusinessObject(task).get('extensionElements'));
        }));


        it('undo', inject(function(commandStack, elementRegistry) {

          // given
          const task = elementRegistry.get('Task_2');

          changeTemplate(task, newTemplate);

          // when
          commandStack.undo();

          // then
          expectNoElementTemplate(task);

          const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

          expect(taskDefinition).not.to.exist;
        }));


        it('redo', inject(function(commandStack, elementRegistry) {

          // given
          const task = elementRegistry.get('Task_2');

          changeTemplate(task, newTemplate);

          // when
          commandStack.undo();
          commandStack.redo();

          // then
          expectElementTemplate(task, 'task-template', 1);

          const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

          expect(taskDefinition).to.exist;
          expect(taskDefinition.get('type')).to.equal('task-type');

          expect(taskDefinition.$parent).to.equal(getBusinessObject(task).get('extensionElements'));
        }));


        it('should not override existing', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_1');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template', 1);

          const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

          expect(taskDefinition).to.exist;
          expect(taskDefinition.get('type')).to.equal('task-type-old');

          expect(taskDefinition.$parent).to.equal(getBusinessObject(task).get('extensionElements'));
        }));


        it('should handle `zeebe:taskDefinition:type` to `zeebe:taskDefinition` change', inject(function(elementRegistry) {

          // given
          const oldTemplate = createTemplate({
            type: 'Hidden',
            value: 'task-def-without-type',
            binding: {
              type: 'zeebe:taskDefinition',
              property: 'type'
            }
          });

          const newTemplate = createTemplate({
            type: 'Hidden',
            value: 'task-def-with-type',
            binding: {
              type: 'zeebe:taskDefinition:type',
            }
          });

          let task = elementRegistry.get('Task_1');

          // when
          task = changeTemplate(task, oldTemplate);

          task = changeTemplate(task, newTemplate, oldTemplate);

          // then
          const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

          expect(taskDefinition).to.exist;
          expect(taskDefinition.get('type')).to.equal('task-def-with-type');
        }));


        it('should remove zeebe:taskDefinition:type', inject(function(elementRegistry) {

          // given
          const oldTemplate = createTemplate({
            type: 'Hidden',
            value: 'task-def-with-type',
            binding: {
              type: 'zeebe:taskDefinition:type'
            }
          });

          const newTemplate = createTemplate([]);

          let task = elementRegistry.get('Task_1');

          // when
          task = changeTemplate(task, oldTemplate);

          task = changeTemplate(task, newTemplate, oldTemplate);

          // then
          const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

          expect(taskDefinition).not.to.exist;
        }));


        it('should remove unused properties', inject(function(elementRegistry) {

          // given
          const oldTemplate = createTemplate([
            {
              type: 'Hidden',
              value: 5,
              binding: {
                type: 'zeebe:taskDefinition',
                property: 'retries'
              }
            },
            {
              type: 'Hidden',
              value: 'a-task-type',
              binding: {
                type: 'zeebe:taskDefinition',
                property: 'taskType'
              }
            }
          ]);

          const newTemplate = createTemplate(
            {
              type: 'Hidden',
              value: 'a-new-task-type',
              binding: {
                type: 'zeebe:taskDefinition',
                property: 'taskType'
              }
            });

          let task = elementRegistry.get('Task_1');

          // when
          task = changeTemplate(task, oldTemplate);

          task = changeTemplate(task, newTemplate, oldTemplate);

          // then
          const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');
          expect(taskDefinition).to.exist;
          expect(taskDefinition.get('retries')).to.not.exist;
          expect(taskDefinition.get('taskType')).to.equal('a-new-task-type');
        }));

      });


      describe('zeebe:taskDefinition:type not specified', function() {

        beforeEach(bootstrap(require('./task-definition.bpmn').default));

        const newTemplate = require('./task-template-no-properties.json');


        it('should remove task definition', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_1');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template-no-properties');

          const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

          expect(taskDefinition).not.to.exist;
        }));

      });


      describe('hidden', function() {

        beforeEach(bootstrap(require('./task-definition.bpmn').default));

        const newTemplate = require('./task-template-1-hidden.json');


        it('should override existing', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_1');

          // assume
          let taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

          expect(taskDefinition).to.exist;
          expect(taskDefinition.get('type')).to.equal('task-type-old');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template', 1);

          taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

          expect(taskDefinition).to.exist;
          expect(taskDefinition.get('type')).to.equal('task-type');
        }));

      });


      describe('dropdown', function() {

        beforeEach(bootstrap(require('./task-input-output.bpmn').default));

        const newTemplate = require('./task-template-1-dropdown.json');


        it('should not override existing', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_existing_mapping');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template', 1);

          const ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping).to.exist;
          expect(ioMapping.get('zeebe:inputParameters')).to.have.length(2);
          expect(ioMapping.get('zeebe:outputParameters')).to.have.length(2);

          expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Input',
              target: 'input-1-target',
              source: 'input-1-source-old',
            },
            {
              $type: 'zeebe:Input',
              source: 'input-2-source',
              target: 'input-2-target'
            }
          ]);

          expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Output',
              target: 'output-1-target-old',
              source: 'output-1-source'
            },
            {
              $type: 'zeebe:Output',
              source: 'output-2-source',
              target: 'output-2-target'
            }
          ]);
        }));

      });


      describe('zeebe:taskDefinition:type and zeebe:taskDefinition', function() {

        beforeEach(bootstrap(require('./task.bpmn').default));


        it('should handle zeebe:taskDefinition:type and zeebe:taskDefinition', inject(function(elementRegistry) {
          const oldTemplate = createTemplate({
            type: 'String',
            value: 'task-def-with-type',
            binding: {
              type: 'zeebe:taskDefinition:type'
            }
          });

          const newTemplate = createTemplate({
            type: 'String',
            value: 'task-def-without-type',
            binding: {
              type: 'zeebe:taskDefinition',
              property: 'type'
            }
          });

          let task = elementRegistry.get('Task_1');

          // when
          task = changeTemplate(task, oldTemplate);

          task = changeTemplate(task, newTemplate, oldTemplate);

          // then
          const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

          expect(taskDefinition).to.exist;
          expect(taskDefinition.get('type')).to.equal('task-def-without-type');


        }));

      });

    });


    describe('update zeebe:ioMapping', function() {

      describe('zeebe:Input and zeebe:Output specified', function() {

        beforeEach(bootstrap(require('./task-input-output.bpmn').default));

        const newTemplate = require('./task-template-1.json');


        it('execute', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_without_mapping');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template', 1);

          const ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping).to.exist;
          expect(ioMapping.get('zeebe:inputParameters')).to.have.length(2);
          expect(ioMapping.get('zeebe:outputParameters')).to.have.length(2);

          expect(ioMapping.$parent)
            .to.equal(getBusinessObject(task).get('extensionElements'));

          ioMapping.get('zeebe:inputParameters').forEach((inputParameter) => {
            expect(inputParameter.$parent).to.equal(ioMapping);
          });

          expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Input',
              source: 'input-1-source',
              target: 'input-1-target'
            },
            {
              $type: 'zeebe:Input',
              source: 'input-2-source',
              target: 'input-2-target'
            }
          ]);

          expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Output',
              source: 'output-1-source',
              target: 'output-1-target'
            },
            {
              $type: 'zeebe:Output',
              source: 'output-2-source',
              target: 'output-2-target'
            }
          ]);
        }));


        it('undo', inject(function(commandStack, elementRegistry) {

          // given
          const task = elementRegistry.get('Task_without_mapping');

          changeTemplate(task, newTemplate);

          // when
          commandStack.undo();

          // then
          expectNoElementTemplate(task);

          const ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping).not.to.exist;
        }));


        it('redo', inject(function(commandStack, elementRegistry) {

          // given
          const task = elementRegistry.get('Task_without_mapping');

          changeTemplate(task, newTemplate);

          // when
          commandStack.undo();
          commandStack.redo();

          // then
          expectElementTemplate(task, 'task-template', 1);

          const ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping).to.exist;
          expect(ioMapping.get('zeebe:inputParameters')).to.have.length(2);
          expect(ioMapping.get('zeebe:outputParameters')).to.have.length(2);

          expect(ioMapping.$parent)
            .to.equal(getBusinessObject(task).get('extensionElements'));

          ioMapping.get('zeebe:inputParameters').forEach((inputParameter) => {
            expect(inputParameter.$parent).to.equal(ioMapping);
          });

          expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Input',
              source: 'input-1-source',
              target: 'input-1-target'
            },
            {
              $type: 'zeebe:Input',
              source: 'input-2-source',
              target: 'input-2-target'
            }
          ]);

          expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Output',
              source: 'output-1-source',
              target: 'output-1-target'
            },
            {
              $type: 'zeebe:Output',
              source: 'output-2-source',
              target: 'output-2-target'
            }
          ]);
        }));


        it('should not override existing', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_existing_mapping');

          // when
          changeTemplate(task, newTemplate);


          // then
          expectElementTemplate(task, 'task-template', 1);

          const ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping).to.exist;
          expect(ioMapping.get('zeebe:inputParameters')).to.have.length(2);
          expect(ioMapping.get('zeebe:outputParameters')).to.have.length(2);

          expect(ioMapping.$parent)
            .to.equal(getBusinessObject(task).get('extensionElements'));

          ioMapping.get('zeebe:inputParameters').forEach((inputParameter) => {
            expect(inputParameter.$parent).to.equal(ioMapping);
          });

          expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Input',
              target: 'input-1-target',
              source: 'input-1-source-old'
            },
            {
              $type: 'zeebe:Input',
              source: 'input-2-source',
              target: 'input-2-target'
            }
          ]);

          expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Output',
              target: 'output-1-target-old',
              source: 'output-1-source'
            },
            {
              $type: 'zeebe:Output',
              source: 'output-2-source',
              target: 'output-2-target'
            }
          ]);
        }));

      });


      describe('optional', function() {

        beforeEach(bootstrap(require('./task.bpmn').default));

        const newTemplate = require('./task-template-optional.json');

        it('should create (non empty value)', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_1');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template-optional', 1);

          const ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping).to.exist;
          expect(getInputParameter(task, 'input-1-target')).to.exist;
          expect(getOutputParameter(task, 'output-1-source')).to.exist;
        }));


        it('should NOT create (empty value)', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_1');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template-optional', 1);

          const ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping).to.exist;
          expect(getInputParameter(task, 'input-2-target')).not.to.exist;
          expect(getOutputParameter(task, 'output-2-source')).not.to.exist;
        }));

      });


      describe('hidden', function() {

        beforeEach(bootstrap(require('./task-input-output.bpmn').default));

        const newTemplate = require('./task-template-1-hidden.json');


        it('should override existing', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_existing_mapping');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template', 1);

          const ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping).to.exist;
          expect(ioMapping.get('zeebe:inputParameters')).to.have.length(2);
          expect(ioMapping.get('zeebe:outputParameters')).to.have.length(2);

          expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Input',
              target: 'input-1-target',
              source: 'input-1-source',
            },
            {
              $type: 'zeebe:Input',
              source: 'input-2-source',
              target: 'input-2-target'
            }
          ]);

          expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Output',
              target: 'output-1-target',
              source: 'output-1-source'
            },
            {
              $type: 'zeebe:Output',
              source: 'output-2-source',
              target: 'output-2-target'
            }
          ]);
        }));

      });


      describe('dropdown', function() {

        beforeEach(bootstrap(require('./task-input-output.bpmn').default));

        const newTemplate = require('./task-template-1-dropdown.json');


        it('should not override existing', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_existing_mapping');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template', 1);

          const ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping).to.exist;
          expect(ioMapping.get('zeebe:inputParameters')).to.have.length(2);
          expect(ioMapping.get('zeebe:outputParameters')).to.have.length(2);

          expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Input',
              target: 'input-1-target',
              source: 'input-1-source-old',
            },
            {
              $type: 'zeebe:Input',
              source: 'input-2-source',
              target: 'input-2-target'
            }
          ]);

          expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Output',
              target: 'output-1-target-old',
              source: 'output-1-source'
            },
            {
              $type: 'zeebe:Output',
              source: 'output-2-source',
              target: 'output-2-target'
            }
          ]);
        }));

      });


      describe('zeebe:Input and zeebe:Output not specified', function() {

        beforeEach(bootstrap(require('./task-input-output.bpmn').default));

        const newTemplate = require('./task-template-no-properties.json');


        it('should override existing', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_existing_mapping');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template-no-properties');

          const ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping).not.to.exist;
        }));

      });

    });


    describe('update zeebe:taskHeaders', function() {

      describe('zeebe:Header specified', function() {

        beforeEach(bootstrap(require('./task-headers.bpmn').default));

        const newTemplate = require('./task-template-1.json');


        it('execute', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_without_values');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template', 1);

          const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');

          expect(taskHeaders).to.exist;
          expect(taskHeaders.get('zeebe:values')).to.have.length(2);

          expect(taskHeaders.$parent)
            .to.equal(getBusinessObject(task).get('extensionElements'));

          taskHeaders.get('zeebe:values').forEach((value) => {
            expect(value.$parent).to.equal(taskHeaders);
          });

          expect(taskHeaders.get('zeebe:values')).to.jsonEqual([
            {
              $type: 'zeebe:Header',
              key: 'header-1-key',
              value: 'header-1-value'
            },
            {
              $type: 'zeebe:Header',
              key: 'header-2-key',
              value: 'header-2-value'
            }
          ]);
        }));


        it('undo', inject(function(commandStack, elementRegistry) {

          // given
          const task = elementRegistry.get('Task_without_values');

          changeTemplate(task, newTemplate);

          // when
          commandStack.undo();

          // then
          expectNoElementTemplate(task);

          const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');

          expect(taskHeaders).not.to.exist;
        }));


        it('redo', inject(function(commandStack, elementRegistry) {

          // given
          const task = elementRegistry.get('Task_without_values');

          changeTemplate(task, newTemplate);

          // when
          commandStack.undo();
          commandStack.redo();

          // then
          expectElementTemplate(task, 'task-template', 1);

          const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');

          expect(taskHeaders).to.exist;
          expect(taskHeaders.get('zeebe:values')).to.have.length(2);

          expect(taskHeaders.$parent)
            .to.equal(getBusinessObject(task).get('extensionElements'));

          taskHeaders.get('zeebe:values').forEach((value) => {
            expect(value.$parent).to.equal(taskHeaders);
          });

          expect(taskHeaders.get('zeebe:values')).to.jsonEqual([
            {
              $type: 'zeebe:Header',
              key: 'header-1-key',
              value: 'header-1-value'
            },
            {
              $type: 'zeebe:Header',
              key: 'header-2-key',
              value: 'header-2-value'
            }
          ]);
        }));


        it('should not override existing', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_with_values');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template', 1);

          const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');

          expect(taskHeaders).to.exist;
          expect(taskHeaders.get('zeebe:values')).to.have.length(2);

          expect(taskHeaders.$parent)
            .to.equal(getBusinessObject(task).get('extensionElements'));

          taskHeaders.get('zeebe:values').forEach((value) => {
            expect(value.$parent).to.equal(taskHeaders);
          });

          expect(taskHeaders.get('zeebe:values')).to.jsonEqual([
            {
              $type: 'zeebe:Header',
              key: 'header-1-key',
              value: 'header-1-value-old'
            },
            {
              $type: 'zeebe:Header',
              key: 'header-2-key',
              value: 'header-2-value'
            }
          ]);

        }));

      });


      describe('hidden', function() {

        beforeEach(bootstrap(require('./task-headers.bpmn').default));

        const newTemplate = require('./task-template-1-hidden.json');

        it('should override existing', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_with_values');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template', 1);

          const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');

          expect(taskHeaders).to.exist;
          expect(taskHeaders.get('zeebe:values')).to.have.length(2);

          expect(taskHeaders.get('zeebe:values')).to.jsonEqual([
            {
              $type: 'zeebe:Header',
              key: 'header-1-key',
              value: 'header-1-value'
            },
            {
              $type: 'zeebe:Header',
              key: 'header-2-key',
              value: 'header-2-value'
            }
          ]);
        }));

      });


      describe('dropdown', function() {

        beforeEach(bootstrap(require('./task-headers.bpmn').default));

        const newTemplate = require('./task-template-1-dropdown.json');


        it('should not override existing', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_with_values');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template', 1);

          const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');

          expect(taskHeaders).to.exist;
          expect(taskHeaders.get('zeebe:values')).to.have.length(2);

          expect(taskHeaders.get('zeebe:values')).to.jsonEqual([
            {
              $type: 'zeebe:Header',
              key: 'header-1-key',
              value: 'header-1-value-old'
            },
            {
              $type: 'zeebe:Header',
              key: 'header-2-key',
              value: 'header-2-value'
            }
          ]);
        }));

      });


      describe('zeebe:Header not specified', function() {

        const newTemplate = require('./task-template-no-properties.json');

        beforeEach(bootstrap(require('./task-headers.bpmn').default));


        it('should override existing', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_with_values');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template-no-properties');

          const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');

          expect(taskHeaders).not.to.exist;

        }));

      });


      describe('empty value', function() {

        const newTemplate = require('./task-template-header-empty.json');

        beforeEach(bootstrap(require('./task-headers.bpmn').default));


        it('should not create zeebe:Header', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_without_values');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template-header-empty');

          const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');

          // legacy behavior; if no header values exist there should not
          // be zeebe:taskHeader, too
          expect(taskHeaders).to.exist;

          expect(taskHeaders.values).to.be.empty;
        }));

      });

    });


    describe('update task type', function() {

      const newTemplate = require('./task-template-elementType-1.json');

      beforeEach(bootstrap(require('./task.bpmn').default));


      it('execute', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        // assume
        expect(is(task, 'bpmn:ServiceTask')).to.be.true;

        // when
        task = changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'element-type-template', 1);
        expect(is(task, 'bpmn:UserTask')).to.be.true;
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        const currentTask = elementRegistry.get('Task_1');

        expect(currentTask).to.eql(task);
        expectNoElementTemplate(task);
        expect(is(task, 'bpmn:ServiceTask')).to.be.true;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        task = changeTemplate('Task_1', newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        const currentTask = elementRegistry.get('Task_1');

        expect(currentTask).to.equal(task);
        expectElementTemplate(currentTask, 'element-type-template', 1);
        expect(is(currentTask, 'bpmn:UserTask')).to.be.true;
      }));


      it('preserve (no-op)', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('UserTask_1');

        // assume
        expect(is(task, 'bpmn:UserTask')).to.be.true;

        // when
        const updatedTask = changeTemplate(task, newTemplate);

        // then
        // expect identity to be kept (no replace)
        expect(updatedTask).to.equal(task);
      }));

    });


    describe('update zeebe:Property', function() {

      describe('zeebe:Property specified', function() {

        beforeEach(bootstrap(require('./zeebe-properties.bpmn').default));

        const newTemplate = require('./task-template-1.json');


        it('execute', inject(function(elementRegistry) {

          // given
          const serviceTask = elementRegistry.get('ServiceTask_NoProperties');

          // when
          changeTemplate(serviceTask, newTemplate);

          // then
          expectElementTemplate(serviceTask, 'task-template', 1);

          const zeebeProperties = findExtension(serviceTask, 'zeebe:Properties');

          expect(zeebeProperties).to.exist;
          expect(zeebeProperties.get('properties')).to.have.length(2);

          expect(zeebeProperties.$parent)
            .to.equal(getBusinessObject(serviceTask).get('extensionElements'));

          zeebeProperties.get('properties').forEach((property) => {
            expect(property.$parent).to.equal(zeebeProperties);
          });

          expect(zeebeProperties.get('properties')).to.jsonEqual([
            {
              $type: 'zeebe:Property',
              name: 'property-1-name',
              value: 'property-1-value'
            },
            {
              $type: 'zeebe:Property',
              name: 'property-2-name',
              value: 'property-2-value'
            }
          ]);
        }));


        it('undo', inject(function(commandStack, elementRegistry) {

          // given
          const serviceTask = elementRegistry.get('ServiceTask_NoProperties');

          changeTemplate(serviceTask, newTemplate);

          // when
          commandStack.undo();

          // then
          expectNoElementTemplate(serviceTask);

          const zeebeProperties = findExtension(serviceTask, 'zeebe:Properties');

          expect(zeebeProperties).not.to.exist;
        }));


        it('redo', inject(function(commandStack, elementRegistry) {

          // given
          const serviceTask = elementRegistry.get('ServiceTask_NoProperties');

          changeTemplate(serviceTask, newTemplate);

          // when
          commandStack.undo();
          commandStack.redo();

          // then
          expectElementTemplate(serviceTask, 'task-template', 1);

          const zeebeProperties = findExtension(serviceTask, 'zeebe:Properties');

          expect(zeebeProperties).to.exist;
          expect(zeebeProperties.get('properties')).to.have.length(2);

          expect(zeebeProperties.$parent)
            .to.equal(getBusinessObject(serviceTask).get('extensionElements'));

          zeebeProperties.get('properties').forEach((property) => {
            expect(property.$parent).to.equal(zeebeProperties);
          });

          expect(zeebeProperties.get('properties')).to.jsonEqual([
            {
              $type: 'zeebe:Property',
              name: 'property-1-name',
              value: 'property-1-value'
            },
            {
              $type: 'zeebe:Property',
              name: 'property-2-name',
              value: 'property-2-value'
            }
          ]);
        }));


        it('should not override existing', inject(function(elementRegistry) {

          // given
          const serviceTask = elementRegistry.get('ServiceTask_Properties');

          // when
          changeTemplate(serviceTask, newTemplate);

          // then
          expectElementTemplate(serviceTask, 'task-template', 1);

          const zeebeProperties = findExtension(serviceTask, 'zeebe:Properties');

          expect(zeebeProperties).to.exist;
          expect(zeebeProperties.get('properties')).to.have.length(2);

          expect(zeebeProperties.$parent)
            .to.equal(getBusinessObject(serviceTask).get('extensionElements'));

          zeebeProperties.get('properties').forEach((property) => {
            expect(property.$parent).to.equal(zeebeProperties);
          });

          expect(zeebeProperties.get('properties')).to.jsonEqual([
            {
              $type: 'zeebe:Property',
              name: 'property-1-name',
              value: 'property-1-value-old'
            },
            {
              $type: 'zeebe:Property',
              name: 'property-2-name',
              value: 'property-2-value'
            }
          ]);
        }));

      });


      describe('optional', function() {

        beforeEach(bootstrap(require('./task.bpmn').default));

        const newTemplate = require('./task-template-optional.json');


        it('should create (non empty value)', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_1');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template-optional', 1);

          const zeebeProperties = findExtension(task, 'zeebe:Properties');

          expect(zeebeProperties).to.exist;
          expect(getZeebeProperty(task, 'property-1-name')).to.exist;
        }));


        it('should NOT create (empty value)', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_1');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template-optional', 1);

          const zeebeProperties = findExtension(task, 'zeebe:Properties');

          expect(zeebeProperties).to.exist;
          expect(getZeebeProperty(task, 'property-2-name')).not.to.exist;
        }));

      });


      describe('hidden', function() {

        beforeEach(bootstrap(require('./zeebe-properties.bpmn').default));

        const newTemplate = require('./task-template-1-hidden.json');


        it('should override existing', inject(function(elementRegistry) {

          // given
          const serviceTask = elementRegistry.get('ServiceTask_Properties');

          // when
          changeTemplate(serviceTask, newTemplate);

          // then
          expectElementTemplate(serviceTask, 'task-template', 1);

          const zeebeProperties = findExtension(serviceTask, 'zeebe:Properties');

          expect(zeebeProperties).to.exist;
          expect(zeebeProperties.get('properties')).to.have.length(2);

          expect(zeebeProperties.get('properties')).to.jsonEqual([
            {
              $type: 'zeebe:Property',
              name: 'property-1-name',
              value: 'property-1-value'
            },
            {
              $type: 'zeebe:Property',
              name: 'property-2-name',
              value: 'property-2-value'
            }
          ]);
        }));

      });


      describe('dropdown', function() {

        beforeEach(bootstrap(require('./zeebe-properties.bpmn').default));

        const newTemplate = require('./task-template-1-dropdown.json');


        it('should not override existing', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('ServiceTask_Properties');

          // when
          changeTemplate(task, newTemplate);

          // then
          expectElementTemplate(task, 'task-template', 1);

          const zeebeProperties = findExtension(task, 'zeebe:Properties');

          expect(zeebeProperties).to.exist;
          expect(zeebeProperties.get('properties')).to.have.length(2);

          expect(zeebeProperties.get('properties')).to.jsonEqual([
            {
              $type: 'zeebe:Property',
              name: 'property-1-name',
              value: 'property-1-value-old'
            },
            {
              $type: 'zeebe:Property',
              name: 'property-2-name',
              value: 'property-2-value'
            }
          ]);

        }));

      });


      describe('zeebe:Property not specified', function() {

        const newTemplate = require('./task-template-no-properties.json');

        beforeEach(bootstrap(require('./zeebe-properties.bpmn').default));


        it('should override existing', inject(function(elementRegistry) {

          // given
          const serviceTask = elementRegistry.get('ServiceTask_Properties');

          // when
          changeTemplate(serviceTask, newTemplate);

          // then
          expectElementTemplate(serviceTask, 'task-template-no-properties');

          const zeebeProperties = findExtension(serviceTask, 'zeebe:Properties');

          expect(zeebeProperties).not.to.exist;

        }));

      });

    });


    describe('update bpmn:Message#property', function() {

      beforeEach(bootstrap(require('./event.bpmn').default));

      const newTemplate = require('./event-template-1.json');

      it('execute', inject(function(bpmnjs, elementRegistry) {

        // given
        let event = elementRegistry.get('Event_1');

        // when
        changeTemplate(event, newTemplate);

        // then
        event = elementRegistry.get('Event_1');
        expectElementTemplate(event, 'event-template', 1);

        const message = findMessage(getBusinessObject(event));

        expect(message).to.exist;
        expect(message.get('name')).to.equal('name');

        expect(message.$parent).to.equal(bpmnjs.getDefinitions());
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let event = elementRegistry.get('Event_1');

        // when
        changeTemplate(event, newTemplate);
        commandStack.undo();

        // then
        event = elementRegistry.get('Event_1');
        expectNoElementTemplate(event);

        const message = findMessage(getBusinessObject(event));

        expect(message).not.to.exist;
      }));


      it('redo', inject(function(bpmnjs, commandStack, elementRegistry) {

        // given
        let event = elementRegistry.get('Event_1');

        // when
        changeTemplate(event, newTemplate);
        commandStack.undo();
        commandStack.redo();

        // then
        event = elementRegistry.get('Event_1');
        expectElementTemplate(event, 'event-template', 1);

        const message = findMessage(getBusinessObject(event));

        expect(message).to.exist;
        expect(message.get('name')).to.equal('name');

        expect(message.$parent).to.equal(bpmnjs.getDefinitions());
      }));


      it('should remove bpmn:Message if bpmn:Message#property not specified', inject(function(bpmnjs, elementRegistry) {

        // given
        let event = elementRegistry.get('Event_1');
        event = changeTemplate(event, newTemplate);

        // when
        const emptyTemplate = createTemplate([]);
        changeTemplate(event, emptyTemplate, newTemplate);

        // then
        event = elementRegistry.get('Event_1');
        const message = findMessage(getBusinessObject(event));

        expect(message).not.to.exist;
      }));


      withBpmnJs('>=18.0.0')('should reuse bpmn:Message name property', inject(function(elementRegistry) {

        // given
        const template = require('./event-template-3.json');

        let event = elementRegistry.get('Event_4');

        // when
        changeTemplate(event, template);

        // then
        event = elementRegistry.get('Event_4');

        const message = findMessage(getBusinessObject(event));

        expect(message.get('name')).to.equal('message_1');
      }));

    });


    describe('update bpmn:Message#zeebe:subscription#property', function() {

      beforeEach(bootstrap(require('./event.bpmn').default));

      const newTemplate = require('./event-template-2.json');


      it('execute', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('Event_1');

        // when
        changeTemplate(event, newTemplate);

        // then
        event = elementRegistry.get('Event_1');
        expectElementTemplate(event, 'event-template', 1);

        const message = findMessage(getBusinessObject(event));
        const subscription = findZeebeSubscription(message);

        expect(subscription).to.exist;
        expect(subscription.get('correlationKey')).to.equal('correlationKey');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let event = elementRegistry.get('Event_1');

        // when
        changeTemplate(event, newTemplate);
        commandStack.undo();

        // then
        event = elementRegistry.get('Event_1');
        expectNoElementTemplate(event);

        const message = findMessage(getBusinessObject(event));

        expect(message).not.to.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let event = elementRegistry.get('Event_1');

        // when
        changeTemplate(event, newTemplate);
        commandStack.undo();
        commandStack.redo();

        // then
        event = elementRegistry.get('Event_1');
        expectElementTemplate(event, 'event-template', 1);

        const message = findMessage(getBusinessObject(event));
        const subscription = findZeebeSubscription(message);

        expect(subscription).to.exist;
        expect(subscription.get('correlationKey')).to.equal('correlationKey');
      }));


      it('should remove message if no Message property is set', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('Event_1');

        const emptyTemplate = createTemplate([]);
        event = changeTemplate(event, newTemplate);

        // when
        changeTemplate(event, emptyTemplate, newTemplate);

        // then
        event = elementRegistry.get('Event_1');

        const message = findMessage(getBusinessObject(event));
        expect(message).not.to.exist;
      }));


      it('should remove Subscription if no subscription property is set', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('Event_1');

        const noSubscription = createTemplate({
          'value': 'foobar',
          'binding': {
            'type': 'bpmn:Message#property',
            'name': 'name'
          }
        });

        event = changeTemplate(event, newTemplate);

        // when
        changeTemplate(event, noSubscription, newTemplate);

        // then
        event = elementRegistry.get('Event_1');

        const message = findMessage(getBusinessObject(event));
        const subscription = findZeebeSubscription(message);

        expect(message).to.exist;
        expect(subscription).not.to.exist;
      }));


      withBpmnJs('>=18.0.0')('should reuse zeebe:subscription correlationKey property', inject(function(elementRegistry) {

        // given
        const template = require('./event-template-3.json');

        let event = elementRegistry.get('Event_4');

        // when
        changeTemplate(event, template);

        // then
        event = elementRegistry.get('Event_4');

        const message = findMessage(getBusinessObject(event));
        const subscription = findZeebeSubscription(message);

        expect(subscription.get('correlationKey')).to.equal('=correlationKey');
      }));

    });


    describe('update element type', function() {

      beforeEach(bootstrap(require('./event-type.bpmn').default));

      function createMessageTemplate(elementType) {
        return {
          id: 'message-event',
          name: 'Message event',
          version: 1,
          appliesTo: [ 'bpmn:StartEvent', 'bpmn:IntermediateCatchEvent' ],
          elementType: {
            value: elementType,
            eventDefinition: 'bpmn:MessageEventDefinition'
          },
          properties: [
            {
              type: 'String',
              value: '=orderId',
              binding: {
                type: 'bpmn:Message#zeebe:subscription#property',
                name: 'correlationKey'
              }
            }
          ]
        };
      }


      it('should apply properties allowed on new element type', inject(function(elementRegistry) {

        // given
        const template = createMessageTemplate('bpmn:IntermediateCatchEvent');

        // when
        const event = changeTemplate('StartEvent_1', template);

        // then
        expect(is(event, 'bpmn:IntermediateCatchEvent')).to.be.true;

        const subscription = findZeebeSubscription(findMessage(getBusinessObject(event)));

        expect(subscription).to.exist;
        expect(subscription.get('correlationKey')).to.equal('=orderId');
      }));


      it('should not apply properties not allowed on new element type', inject(function(elementRegistry) {

        // given
        const template = createMessageTemplate('bpmn:StartEvent');

        // when
        const event = changeTemplate('CatchEvent_1', template);

        // then
        expect(is(event, 'bpmn:StartEvent')).to.be.true;

        const message = findMessage(getBusinessObject(event));
        const subscription = message && findZeebeSubscription(message);

        expect(subscription && subscription.get('correlationKey')).not.to.exist;
      }));

    });


    describe('update bpmn:Signal#property', function() {

      beforeEach(bootstrap(require('./signal-event.bpmn').default));

      const newTemplate = require('./signal-event-template-1.json');

      it('execute', inject(function(bpmnjs, elementRegistry) {

        // given
        let event = elementRegistry.get('SignalEvent_1');

        // when
        changeTemplate(event, newTemplate);

        // then
        event = elementRegistry.get('SignalEvent_1');
        expectElementTemplate(event, 'signal-event-template', 1);

        const signal = findSignal(getBusinessObject(event));

        expect(signal).to.exist;
        expect(signal.get('name')).to.equal('signal_name');

        expect(signal.$parent).to.equal(bpmnjs.getDefinitions());
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let event = elementRegistry.get('SignalEvent_1');

        // when
        changeTemplate(event, newTemplate);
        commandStack.undo();

        // then
        event = elementRegistry.get('SignalEvent_1');
        expectNoElementTemplate(event);

        const signal = findSignal(getBusinessObject(event));

        expect(signal).not.to.exist;
      }));


      it('redo', inject(function(bpmnjs, commandStack, elementRegistry) {

        // given
        let event = elementRegistry.get('SignalEvent_1');

        // when
        changeTemplate(event, newTemplate);
        commandStack.undo();
        commandStack.redo();

        // then
        event = elementRegistry.get('SignalEvent_1');
        expectElementTemplate(event, 'signal-event-template', 1);

        const signal = findSignal(getBusinessObject(event));

        expect(signal).to.exist;
        expect(signal.get('name')).to.equal('signal_name');

        expect(signal.$parent).to.equal(bpmnjs.getDefinitions());
      }));


      it('should remove bpmn:Signal if bpmn:Signal#property not specified', inject(function(bpmnjs, elementRegistry) {

        // given
        let event = elementRegistry.get('SignalEvent_1');
        event = changeTemplate(event, newTemplate);

        // when
        const emptyTemplate = createTemplate([]);
        changeTemplate(event, emptyTemplate, newTemplate);

        // then
        event = elementRegistry.get('SignalEvent_1');
        const signal = findSignal(getBusinessObject(event));

        expect(signal).not.to.exist;
      }));


      withBpmnJs('>=18.0.0')('should reuse bpmn:Signal name property', inject(function(elementRegistry) {

        // given
        const template = require('./signal-event-template-2.json');

        let event = elementRegistry.get('SignalEvent_4');

        // when
        changeTemplate(event, template);

        // then
        event = elementRegistry.get('SignalEvent_4');

        const signal = findSignal(getBusinessObject(event));

        expect(signal.get('name')).to.equal('signal_1');
      }));

    });


    describe('update bpmn:TimerEventDefinition#property', function() {

      beforeEach(bootstrap(require('./timer-event.bpmn').default));

      const timeCycleTemplate = require('./timer-event-template-cycle.json');
      const timeCycleBoundaryTemplate = require('./timer-event-template-cycle-boundary.json');
      const timeDateTemplate = require('./timer-event-template-date.json');
      const timeDurationTemplate = require('./timer-event-template-duration.json');

      it('execute and set timeCycle ', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('TimerStartEvent_1');

        // when
        changeTemplate(event, timeCycleTemplate);

        // then
        event = elementRegistry.get('TimerStartEvent_1');
        expectElementTemplate(event, 'timer-cycle-event-template', 1);

        const timerEventDefinition = findTimerEventDefinition(event);

        expect(timerEventDefinition).to.exist;

        const timeCycle = timerEventDefinition.get('timeCycle');
        expect(timeCycle).to.exist;
        expect(timeCycle.get('body')).to.equal('0 0 9-17 * * MON-FRI');
      }));


      it('execute and set timeDate', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('TimerStartEvent_1');

        // when
        changeTemplate(event, timeDateTemplate);

        // then
        event = elementRegistry.get('TimerStartEvent_1');
        expectElementTemplate(event, 'timer-date-event-template', 1);

        const timerEventDefinition = findTimerEventDefinition(event);

        expect(timerEventDefinition).to.exist;

        const timeDate = timerEventDefinition.get('timeDate');
        expect(timeDate).to.exist;
        expect(timeDate.get('body')).to.equal('2024-12-24T18:00:00Z');
      }));


      it('execute and set timeDuration', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('TimerCatchEvent_1');

        // when
        changeTemplate(event, timeDurationTemplate);

        // then
        event = elementRegistry.get('TimerCatchEvent_1');
        expectElementTemplate(event, 'timer-duration-event-template', 1);

        const timerEventDefinition = findTimerEventDefinition(event);

        expect(timerEventDefinition).to.exist;

        const timeDuration = timerEventDefinition.get('timeDuration');
        expect(timeDuration).to.exist;
        expect(timeDuration.get('body')).to.equal('PT1H');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let event = elementRegistry.get('TimerStartEvent_1');

        // when
        changeTemplate(event, timeCycleTemplate);
        commandStack.undo();

        // then
        event = elementRegistry.get('TimerStartEvent_1');
        expectNoElementTemplate(event);

        const timerEventDefinition = findTimerEventDefinition(event);

        // timer event definition exists but has no timeCycle
        expect(timerEventDefinition).to.exist;
        expect(timerEventDefinition.get('timeCycle')).not.to.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let event = elementRegistry.get('TimerStartEvent_1');

        // when
        changeTemplate(event, timeCycleTemplate);
        commandStack.undo();
        commandStack.redo();

        // then
        event = elementRegistry.get('TimerStartEvent_1');
        expectElementTemplate(event, 'timer-cycle-event-template', 1);

        const timerEventDefinition = findTimerEventDefinition(event);

        expect(timerEventDefinition).to.exist;

        const timeCycle = timerEventDefinition.get('timeCycle');
        expect(timeCycle).to.exist;
        expect(timeCycle.get('body')).to.equal('0 0 9-17 * * MON-FRI');
      }));


      it('should set timeCycle on interrupting boundary event and convert to non-interrupting', inject(function(elementRegistry, elementTemplates) {

        // given - interrupting boundary event with timer definition
        let event = elementRegistry.get('TimerBoundaryEvent_1');
        expect(getBusinessObject(event).get('cancelActivity')).to.equal(true);

        elementTemplates.set([ timeCycleBoundaryTemplate ]);

        // when - apply timeCycle boundary template
        event = elementTemplates.applyTemplate(event, timeCycleBoundaryTemplate);

        // then - should be non-interrupting now
        expect(event).to.exist;

        expect(getBusinessObject(event).get('cancelActivity')).to.equal(false);

        const timerEventDefinition = findTimerEventDefinition(event);
        expect(timerEventDefinition).to.exist;
        const timeCycle = timerEventDefinition.get('timeCycle');
        expect(timeCycle).to.exist;
        expect(timeCycle.get('body')).to.equal('R/PT5M');
      }));


      it('should set timeCycle on interrupting event subprocess start and convert to non-interrupting', inject(function(elementRegistry) {

        // given - interrupting start event in event subprocess
        let event = elementRegistry.get('EventSubProcessStart_1');
        expect(getBusinessObject(event).get('isInterrupting')).to.equal(true);

        // when
        event = changeTemplate(event, timeCycleTemplate);

        // then - should be non-interrupting now
        expect(event).to.exist;

        expect(getBusinessObject(event).get('isInterrupting')).to.equal(false);

        const timerEventDefinition = findTimerEventDefinition(event);
        expect(timerEventDefinition).to.exist;
        const timeCycle = timerEventDefinition.get('timeCycle');
        expect(timeCycle).to.exist;
        expect(timeCycle.get('body')).to.equal('0 0 9-17 * * MON-FRI');
      }));


      it('should remove existing timeCycle timer when applying template with different value', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('TimerStartEvent_2');
        const timerEventDefinition = findTimerEventDefinition(event);
        expect(timerEventDefinition.get('timeCycle')).to.exist;

        // when
        event = changeTemplate(event, timeDateTemplate);

        // then
        expectElementTemplate(event, 'timer-date-event-template', 1);

        const updatedTimerEventDefinition = findTimerEventDefinition(event);

        expect(updatedTimerEventDefinition.get('timeCycle')).not.to.exist;

        const timeDate = updatedTimerEventDefinition.get('timeDate');

        expect(timeDate).to.exist;
        expect(timeDate.get('body')).to.equal('2024-12-24T18:00:00Z');
      }));


      it('should remove existing timeDuration when applying template with different value', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('TimerCatchEvent_2');
        const timerEventDefinition = findTimerEventDefinition(event);
        expect(timerEventDefinition.get('timeDuration')).to.exist;

        // when
        event = changeTemplate(event, timeDateTemplate);

        // then
        expectElementTemplate(event, 'timer-date-event-template', 1);

        const updatedTimerEventDefinition = findTimerEventDefinition(event);

        expect(updatedTimerEventDefinition.get('timeDuration')).not.to.exist;

        const timeDate = updatedTimerEventDefinition.get('timeDate');

        expect(timeDate).to.exist;
        expect(timeDate.get('body')).to.equal('2024-12-24T18:00:00Z');
      }));


      it('should remove existing timeDate when applying template with different value', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('EventSubProcessStart_2');
        event = changeTemplate(event, timeDateTemplate);

        let timerEventDefinition = findTimerEventDefinition(event);
        expect(timerEventDefinition.get('timeDate')).to.exist;

        // when
        event = changeTemplate(event, timeDurationTemplate, timeDateTemplate);

        // then
        expectElementTemplate(event, 'timer-duration-event-template', 1);

        timerEventDefinition = findTimerEventDefinition(event);

        expect(timerEventDefinition.get('timeDate')).not.to.exist;

        const timeDuration = timerEventDefinition.get('timeDuration');

        expect(timeDuration).to.exist;
        expect(timeDuration.get('body')).to.equal('PT1H');
      }));

    });


    describe('update bpmn:ConditionalEventDefinition#property', function() {

      beforeEach(bootstrap(require('./conditional-event.bpmn').default));

      const conditionTemplate = require('./conditional-event-template-condition.json');
      const otherEventTemplate = require('./event-template-1.json');

      it('should set condition', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('ConditionalEvent_1');

        // when
        changeTemplate(event, conditionTemplate);

        // then
        event = elementRegistry.get('ConditionalEvent_1');
        expectElementTemplate(event, 'conditional-event-template', 1);

        const conditionalEventDefinition = findConditionalEventDefinition(event);

        expect(conditionalEventDefinition).to.exist;

        const condition = conditionalEventDefinition.get('condition');
        expect(condition).to.exist;
        expect(condition.get('body')).to.equal('=orderTotal > 100');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let event = elementRegistry.get('ConditionalEvent_1');

        // when
        changeTemplate(event, conditionTemplate);
        commandStack.undo();

        // then
        event = elementRegistry.get('ConditionalEvent_1');
        expectNoElementTemplate(event);

        const conditionalEventDefinition = findConditionalEventDefinition(event);

        expect(conditionalEventDefinition).to.exist;
        expect(conditionalEventDefinition.get('condition')).not.to.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let event = elementRegistry.get('ConditionalEvent_1');

        // when
        changeTemplate(event, conditionTemplate);
        commandStack.undo();
        commandStack.redo();

        // then
        event = elementRegistry.get('ConditionalEvent_1');
        expectElementTemplate(event, 'conditional-event-template', 1);

        const conditionalEventDefinition = findConditionalEventDefinition(event);

        expect(conditionalEventDefinition).to.exist;

        const condition = conditionalEventDefinition.get('condition');
        expect(condition).to.exist;
        expect(condition.get('body')).to.equal('=orderTotal > 100');
      }));


      it('should update existing condition', inject(function(elementRegistry) {

        // given
        const event = elementRegistry.get('ConditionalEvent_2');
        const conditionalEventDefinition = findConditionalEventDefinition(event);
        expect(conditionalEventDefinition.get('condition')).to.exist;
        expect(conditionalEventDefinition.get('condition').get('body')).to.equal('=someVariable > 10');

        // when
        const newEvent = changeTemplate(event, conditionTemplate);

        // then
        expectElementTemplate(newEvent, 'conditional-event-template', 1);

        const newConditionalEventDefinition = findConditionalEventDefinition(newEvent);

        const condition = newConditionalEventDefinition.get('condition');
        expect(condition).to.exist;
        expect(condition.get('body')).to.equal('=orderTotal > 100');
      }));


      it('should remove condition', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('ConditionalEvent_2');

        // when
        event = changeTemplate(event, conditionTemplate);

        // assume
        const conditionalEventDefinition = findConditionalEventDefinition(event);
        expect(conditionalEventDefinition.get('condition').get('body')).to.equal('=orderTotal > 100');

        // when
        event = changeTemplate(event, otherEventTemplate);

        // then
        expectElementTemplate(event, 'event-template', 1);
        const newConditionalEventDefinition = findConditionalEventDefinition(event);
        expect(newConditionalEventDefinition).to.not.exist;
      }));

    });


    describe('bpmn:ConditionalEventDefinition#zeebe:conditionalFilter#property', function() {

      beforeEach(bootstrap(require('./conditional-event.bpmn').default));

      const filterTemplate = require('./conditional-event-template-filter.json');
      const otherEventTemplate = require('./event-template-1.json');

      it('should set conditionalFilter', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('ConditionalEvent_4');

        // when
        changeTemplate(event, filterTemplate);

        // then
        event = elementRegistry.get('ConditionalEvent_4');
        expectElementTemplate(event, 'conditional-filter-event-template', 1);

        const conditionalEventDefinition = findConditionalEventDefinition(event);

        expect(conditionalEventDefinition).to.exist;

        const conditionalFilter = findExtension(conditionalEventDefinition, 'zeebe:ConditionalFilter');
        expect(conditionalFilter).to.exist;
        expect(conditionalFilter.get('variableEvents')).to.equal('create,update');
      }));


      it('should undo', inject(function(commandStack, elementRegistry) {

        // given
        let event = elementRegistry.get('ConditionalEvent_4');

        // when
        event = changeTemplate(event, filterTemplate);

        // assume
        expectElementTemplate(event, 'conditional-filter-event-template', 1);

        // when
        commandStack.undo();

        // then
        event = elementRegistry.get('ConditionalEvent_4');
        expectNoElementTemplate(event);
      }));


      it('should redo', inject(function(commandStack, elementRegistry) {

        // given
        let event = elementRegistry.get('ConditionalEvent_4');

        // when
        event = changeTemplate(event, filterTemplate);

        // assume
        expectElementTemplate(event, 'conditional-filter-event-template', 1);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        event = elementRegistry.get('ConditionalEvent_4');
        expectElementTemplate(event, 'conditional-filter-event-template', 1);
      }));


      it('should update existing conditionalFilter', inject(function(elementRegistry) {

        // given
        const event = elementRegistry.get('ConditionalEvent_4');
        const conditionalEventDefinition = findConditionalEventDefinition(event);
        const existingFilter = findExtension(conditionalEventDefinition, 'zeebe:ConditionalFilter');
        expect(existingFilter).to.exist;
        expect(existingFilter.get('variableEvents')).to.equal('create,update');

        // when
        const newEvent = changeTemplate(event, filterTemplate);

        // then
        expectElementTemplate(newEvent, 'conditional-filter-event-template', 1);

        const newConditionalEventDefinition = findConditionalEventDefinition(newEvent);

        const conditionalFilter = findExtension(newConditionalEventDefinition, 'zeebe:ConditionalFilter');
        expect(conditionalFilter).to.exist;
        expect(conditionalFilter.get('variableEvents')).to.equal('create,update');
      }));


      it('should remove conditionalFilter', inject(function(elementRegistry) {

        // given
        let event = elementRegistry.get('ConditionalEvent_4');

        // when
        event = changeTemplate(event, filterTemplate);

        // assume
        expectElementTemplate(event, 'conditional-filter-event-template', 1);

        const conditionalEventDefinition = findConditionalEventDefinition(event);
        const conditionalFilter = findExtension(conditionalEventDefinition, 'zeebe:ConditionalFilter');
        expect(conditionalFilter.get('variableEvents')).to.equal('create,update');

        // when
        event = changeTemplate(event, otherEventTemplate);

        // then
        expectElementTemplate(event, 'event-template', 1);
        const newConditionalEventDefinition = findConditionalEventDefinition(event);
        expect(newConditionalEventDefinition).to.not.exist;
      }));

    });


    describe('update zeebe:calledElement', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));

      const newTemplate = require('./called-element.json');


      it('execute', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        // when
        changeTemplate(task, newTemplate);

        // then
        task = elementRegistry.get('Task_1');
        expectElementTemplate(task, 'calledElement');

        const calledElement = findExtension(task, 'zeebe:CalledElement');

        expect(calledElement).to.exist;
        expect(calledElement).to.have.property('processId', 'paymentProcess');
        expect(calledElement).to.have.property('propagateAllChildVariables', false);
        expect(calledElement).to.have.property('propagateAllParentVariables', false);
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        task = elementRegistry.get('Task_1');
        expectNoElementTemplate(task);

        const calledElement = findExtension(task, 'zeebe:CalledElement');

        expect(calledElement).not.to.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        task = elementRegistry.get('Task_1');
        expectElementTemplate(task, 'calledElement');

        const calledElement = findExtension(task, 'zeebe:CalledElement');

        expect(calledElement).to.exist;
        expect(calledElement).to.have.property('processId', 'paymentProcess');
        expect(calledElement).to.have.property('propagateAllChildVariables', false);
        expect(calledElement).to.have.property('propagateAllParentVariables', false);
      }));

    });


    describe('update zeebe:calledElement businessId', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));

      const newTemplate = require('./called-element-business-id.json');


      it('execute', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        // when
        changeTemplate(task, newTemplate);

        // then
        task = elementRegistry.get('Task_1');
        expectElementTemplate(task, 'calledElementBusinessId');

        const calledElement = findExtension(task, 'zeebe:CalledElement');

        expect(calledElement).to.exist;
        expect(calledElement).to.have.property('processId', 'paymentProcess');
        expect(calledElement).to.have.property('businessId', '=order.customerId');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        task = elementRegistry.get('Task_1');
        expectNoElementTemplate(task);

        const calledElement = findExtension(task, 'zeebe:CalledElement');

        expect(calledElement).not.to.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        task = elementRegistry.get('Task_1');

        const calledElement = findExtension(task, 'zeebe:CalledElement');

        expect(calledElement).to.exist;
        expect(calledElement).to.have.property('businessId', '=order.customerId');
      }));

    });


    describe('apply zeebe:calledElement Boolean binding', function() {

      const newTemplate = require('./called-element-propagate.json');


      describe('attribute absent', function() {

        beforeEach(bootstrap(require('./called-element-propagate-absent.bpmn').default));


        it('should override moddle default <propagateAllParentVariables=true> with template <false>',
          inject(function(elementRegistry) {

            // given
            let callActivity = elementRegistry.get('CallActivity_1');

            // when
            changeTemplate(callActivity, newTemplate);

            // then
            callActivity = elementRegistry.get('CallActivity_1');
            const calledElement = findExtension(callActivity, 'zeebe:CalledElement');

            expect(calledElement).to.have.property('propagateAllParentVariables', false);
          }));

      });


      describe('attribute explicitly set', function() {

        beforeEach(bootstrap(require('./called-element-propagate.bpmn').default));


        it('should keep explicitly set <propagateAllParentVariables=true>',
          inject(function(elementRegistry) {

            // given
            let callActivity = elementRegistry.get('CallActivity_1');

            // when
            changeTemplate(callActivity, newTemplate);

            // then
            callActivity = elementRegistry.get('CallActivity_1');
            const calledElement = findExtension(callActivity, 'zeebe:CalledElement');

            expect(calledElement).to.have.property('propagateAllParentVariables', true);
          }));

      });

    });


    describe('Boolean binding upgrade (old template known)', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));


      it('should apply new default when old template had no default and attribute is absent',
        inject(function(elementRegistry) {

          // given
          const oldTemplate = createTemplate({
            type: 'Boolean',
            binding: { type: 'property', name: 'isForCompensation' }
          });

          const newTemplate = createTemplate({
            type: 'Boolean',
            value: true,
            binding: { type: 'property', name: 'isForCompensation' }
          });

          let task = elementRegistry.get('Task_1');
          task = changeTemplate(task, oldTemplate);

          // when
          task = changeTemplate(task, newTemplate, oldTemplate);

          // then
          expect(getBusinessObject(task).get('isForCompensation')).to.eql(true);
        }));


      it('should replace a value that mirrors the old template default', inject(function(elementRegistry) {

        // given
        const oldTemplate = createTemplate({
          type: 'Boolean',
          value: true,
          binding: { type: 'property', name: 'isForCompensation' }
        });

        const newTemplate = createTemplate({
          type: 'Boolean',
          value: false,
          binding: { type: 'property', name: 'isForCompensation' }
        });

        let task = elementRegistry.get('Task_1');
        task = changeTemplate(task, oldTemplate);

        // when
        task = changeTemplate(task, newTemplate, oldTemplate);

        // then
        expect(getBusinessObject(task).get('isForCompensation')).to.eql(false);
      }));

    });


    describe('zeebe:calledElement binding upgrade (old template known)', function() {

      describe('String binding', function() {

        beforeEach(bootstrap(require('./task.bpmn').default));


        it('should replace a value that mirrors the old template default', inject(function(elementRegistry) {

          // given
          const oldTemplate = createTemplate({
            type: 'String',
            value: 'oldProcess',
            binding: { type: 'zeebe:calledElement', property: 'processId' }
          });

          const newTemplate = createTemplate({
            type: 'String',
            value: 'newProcess',
            binding: { type: 'zeebe:calledElement', property: 'processId' }
          });

          let task = elementRegistry.get('Task_1');
          task = changeTemplate(task, oldTemplate);

          // when
          task = changeTemplate(task, newTemplate, oldTemplate);

          // then
          const calledElement = findExtension(task, 'zeebe:CalledElement');

          expect(calledElement).to.exist;
          expect(calledElement).to.have.property('processId', 'newProcess');
        }));


        it('should keep a value that does not mirror the old template default', inject(function(elementRegistry) {

          // given
          const oldTemplate = createTemplate({
            type: 'String',
            value: 'oldProcess',
            binding: { type: 'zeebe:calledElement', property: 'processId' }
          });

          const newTemplate = createTemplate({
            type: 'String',
            value: 'newProcess',
            binding: { type: 'zeebe:calledElement', property: 'processId' }
          });

          let task = elementRegistry.get('Task_1');
          task = changeTemplate(task, oldTemplate);

          // user changed the value
          const businessObject = getBusinessObject(task);
          const calledElement = findExtension(businessObject, 'zeebe:CalledElement');
          calledElement.set('processId', 'userDefinedProcess');

          // when
          task = changeTemplate(task, newTemplate, oldTemplate);

          // then
          const newCalledElement = findExtension(task, 'zeebe:CalledElement');

          expect(newCalledElement).to.exist;
          expect(newCalledElement).to.have.property('processId', 'userDefinedProcess');
        }));

      });


      describe('Boolean binding', function() {

        beforeEach(bootstrap(require('./called-element-propagate.bpmn').default));


        it('should replace a value that mirrors the old template default', inject(function(elementRegistry) {

          // given
          const oldTemplate = createTemplate({
            type: 'Boolean',
            value: true,
            binding: { type: 'zeebe:calledElement', property: 'propagateAllParentVariables' }
          });

          const newTemplate = createTemplate({
            type: 'Boolean',
            value: false,
            binding: { type: 'zeebe:calledElement', property: 'propagateAllParentVariables' }
          });

          let callActivity = elementRegistry.get('CallActivity_1');
          callActivity = changeTemplate(callActivity, oldTemplate);

          // when
          callActivity = changeTemplate(callActivity, newTemplate, oldTemplate);

          // then
          const calledElement = findExtension(callActivity, 'zeebe:CalledElement');

          expect(calledElement).to.exist;
          expect(calledElement).to.have.property('propagateAllParentVariables', false);
        }));


        it('should keep a value that does not mirror the old template default', inject(function(elementRegistry) {

          // given
          const oldTemplate = createTemplate({
            type: 'Boolean',
            value: true,
            binding: { type: 'zeebe:calledElement', property: 'propagateAllParentVariables' }
          });

          const newTemplate = createTemplate({
            type: 'Boolean',
            value: true,
            binding: { type: 'zeebe:calledElement', property: 'propagateAllParentVariables' }
          });

          let callActivity = elementRegistry.get('CallActivity_1');
          callActivity = changeTemplate(callActivity, oldTemplate);

          // user changed the value
          const businessObject = getBusinessObject(callActivity);
          const calledElement = findExtension(businessObject, 'zeebe:CalledElement');
          calledElement.set('propagateAllParentVariables', false);

          // when
          callActivity = changeTemplate(callActivity, newTemplate, oldTemplate);

          // then
          const newCalledElement = findExtension(callActivity, 'zeebe:CalledElement');

          expect(newCalledElement).to.exist;
          expect(newCalledElement).to.have.property('propagateAllParentVariables', false);
        }));

      });

    });


    describe('create message with zeebe:modelerTemplate', function() {

      beforeEach(bootstrap(require('./event.bpmn').default));


      it('should apply zeebe:modelerTemplate if bpmn:Message#property specified', inject(
        function(elementRegistry) {

          // given
          const newTemplate = require('./event-template-1.json');
          let event = elementRegistry.get('Event_1');

          // when
          changeTemplate(event, newTemplate);

          // then
          event = elementRegistry.get('Event_1');
          expectElementTemplate(event, newTemplate.id, 1);

          const message = findMessage(getBusinessObject(event));

          expect(message).to.exist;
          expect(message.get('zeebe:modelerTemplate')).to.equal(newTemplate.id);
        })
      );


      it('should apply zeebe:modelerTemplate if bpmn:Message#zeebe:subscription#property specified', inject(
        function(elementRegistry) {

          // given
          const newTemplate = require('./event-template-2.json');
          let event = elementRegistry.get('Event_1');

          // when
          changeTemplate(event, newTemplate);

          // then
          event = elementRegistry.get('Event_1');
          expectElementTemplate(event, newTemplate.id, 1);

          const message = findMessage(getBusinessObject(event));

          expect(message).to.exist;
          expect(message.get('zeebe:modelerTemplate')).to.equal(newTemplate.id);
        })
      );


      it('should create a new message but keep existing one on definitions', inject(
        function(elementRegistry, bpmnjs) {

          // given
          const newTemplate = require('./event-template-1.json');
          let event = elementRegistry.get('Event_2');
          const originalMessage = findMessage(getBusinessObject(event));

          // when
          changeTemplate(event, newTemplate);

          // then
          event = elementRegistry.get('Event_2');
          expectElementTemplate(event, newTemplate.id, 1);

          const message = findMessage(getBusinessObject(event));
          expect(message).to.exist;

          const definitions = bpmnjs.getDefinitions(event);
          const rootElements = definitions.get('rootElements');
          expect(rootElements.find(e => e === message)).to.exist;
          expect(rootElements.find(e => e === originalMessage)).to.exist;
        }));

    });


    describe('create signal with zeebe:modelerTemplate', function() {

      beforeEach(bootstrap(require('./signal-event.bpmn').default));


      it('should apply zeebe:modelerTemplate if bpmn:Signal#property specified', inject(
        function(elementRegistry) {

          // given
          const newTemplate = require('./signal-event-template-1.json');
          let event = elementRegistry.get('SignalEvent_1');

          // when
          changeTemplate(event, newTemplate);

          // then
          event = elementRegistry.get('SignalEvent_1');
          expectElementTemplate(event, newTemplate.id, 1);

          const signal = findSignal(getBusinessObject(event));

          expect(signal).to.exist;
          expect(signal.get('zeebe:modelerTemplate')).to.equal(newTemplate.id);
        })
      );


      it('should create a new signal but keep existing one in definitions', inject(
        function(elementRegistry, bpmnjs) {

          // given
          const newTemplate = require('./signal-event-template-1.json');
          let event = elementRegistry.get('SignalEvent_2');
          const originalSignal = findSignal(getBusinessObject(event));

          // when
          changeTemplate(event, newTemplate);

          // then
          event = elementRegistry.get('SignalEvent_2');
          expectElementTemplate(event, newTemplate.id, 1);

          const signal = findSignal(getBusinessObject(event));
          expect(signal).to.exist;

          const definitions = bpmnjs.getDefinitions(event);
          const rootElements = definitions.get('rootElements');
          expect(rootElements.find(e => e === signal)).to.exist;
          expect(rootElements.find(e => e === originalSignal)).to.exist;
        }));

    });


    describe('referenced elements', function() {

      beforeEach(bootstrap(require('./shared-referenced-elements.bpmn').default));


      withBpmnJs('>=18.0.0')('should create new signal when applying template with string input to element sharing signal', inject(
        function(elementRegistry, bpmnjs) {

          // given - both events share the same signal
          const newTemplate = require('./signal-event-template-2.json');
          const event1 = elementRegistry.get('SharedSignalEvent_1');
          let event2 = elementRegistry.get('SharedSignalEvent_2');

          const sharedSignal = findSignal(getBusinessObject(event1));
          const initialRootElementsCount = bpmnjs.getDefinitions().get('rootElements').length;

          expect(findSignal(getBusinessObject(event1))).to.equal(findSignal(getBusinessObject(event2)));

          // when - apply template with string input to event2
          event2 = changeTemplate(event2, newTemplate);

          // then - new signal should be created with copied name
          const event2Signal = findSignal(getBusinessObject(event2));
          expect(event2Signal).to.exist;
          expect(event2Signal).not.to.equal(sharedSignal);
          expect(event2Signal.get('name')).to.equal('sharedSignalName'); // name should be copied
          expect(event2Signal.get('zeebe:modelerTemplate')).to.equal(newTemplate.id);

          // event1 should still reference the original shared signal
          expect(findSignal(getBusinessObject(event1))).to.equal(sharedSignal);
          expect(sharedSignal.get('zeebe:modelerTemplate')).not.to.exist;

          // both signals should exist in definitions
          const definitions = bpmnjs.getDefinitions();
          const rootElements = definitions.get('rootElements');
          expect(rootElements).to.have.lengthOf(initialRootElementsCount + 1);
          expect(rootElements.find(e => e === sharedSignal)).to.exist;
          expect(rootElements.find(e => e === event2Signal)).to.exist;
        }));


      withBpmnJs('>=18.0.0')('should create new message when applying template with string input to element sharing message', inject(
        function(elementRegistry, bpmnjs) {

          // given - both events share the same message
          const newTemplate = require('./message-event-template-1.json');
          const event1 = elementRegistry.get('SharedMessageEvent_1');
          let event2 = elementRegistry.get('SharedMessageEvent_2');

          const sharedMessage = findMessage(getBusinessObject(event1));
          const initialRootElementsCount = bpmnjs.getDefinitions().get('rootElements').length;

          expect(findMessage(getBusinessObject(event1))).to.equal(findMessage(getBusinessObject(event2)));

          // when - apply template with string input to event2
          event2 = changeTemplate(event2, newTemplate);

          // then - new message should be created with copied name
          const event2Message = findMessage(getBusinessObject(event2));
          expect(event2Message).to.exist;
          expect(event2Message).not.to.equal(sharedMessage);
          expect(event2Message.get('name')).to.equal('sharedMessageName'); // name should be copied
          expect(event2Message.get('zeebe:modelerTemplate')).to.equal(newTemplate.id);

          // event1 should still reference the original shared message
          expect(findMessage(getBusinessObject(event1))).to.equal(sharedMessage);
          expect(sharedMessage.get('zeebe:modelerTemplate')).not.to.exist;

          // both messages should exist in definitions
          const definitions = bpmnjs.getDefinitions();
          const rootElements = definitions.get('rootElements');
          expect(rootElements).to.have.lengthOf(initialRootElementsCount + 1);
          expect(rootElements.find(e => e === sharedMessage)).to.exist;
          expect(rootElements.find(e => e === event2Message)).to.exist;
        }));

    });


    describe('generated value', function() {

      beforeEach(bootstrap(require('./generated-values.bpmn').default));


      it('should apply generated value (uuid)', inject(function(elementRegistry) {

        // given
        const uuidRegex = /^[\w\d]{8}(-[\w\d]{4}){3}-[\w\d]{12}$/;
        let task = elementRegistry.get('Task_1');

        // when
        task = changeTemplate(task, require('./generated-values.json')[0]);

        // then
        const bo = getBusinessObject(task);
        expect(bo.get('name')).to.match(uuidRegex, 'name is not a uuid');

        const zeebeProperties = findExtension(task, 'zeebe:Properties');
        const property = findZeebeProperty(zeebeProperties, { name: 'property' });
        expect(property.get('value')).to.match(uuidRegex, 'zeebe property is not a uuid');

        const ioMapping = findExtension(task, 'zeebe:IoMapping');
        const input = findInputParameter(ioMapping, { name: 'input' });
        expect(input.get('source')).to.match(uuidRegex, 'input parameter is not a uuid');

        const output = findOutputParameter(ioMapping, { source: 'source' });
        expect(output.get('target')).to.match(uuidRegex, 'output parameter is not a uuid');

        const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');
        const taskHeader = findTaskHeader(taskHeaders, { key: 'header' });
        expect(taskHeader.get('value')).to.match(uuidRegex, 'task header is not a uuid');

        const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');
        expect(taskDefinition.get('type')).to.match(uuidRegex, 'task definition type is not a uuid');
      }));


      it('should apply generated value on message (uuid)', inject(function(elementRegistry) {

        // given
        const uuidRegex = /^[\w\d]{8}(-[\w\d]{4}){3}-[\w\d]{12}$/;
        let event = elementRegistry.get('Event_1');

        // when
        event = changeTemplate(event, require('./generated-values.json')[1]);

        // then
        const bo = getBusinessObject(event);

        const message = findMessage(bo);
        expect(message.get('name')).to.match(uuidRegex, 'message name is not a uuid');

        const subscription = findZeebeSubscription(message);
        expect(subscription.get('correlationKey')).to.match(uuidRegex, 'correlation key is not a uuid');
      }));


      it('should apply generated value on signal (uuid)', inject(function(elementRegistry) {

        // given
        const uuidRegex = /^[\w\d]{8}(-[\w\d]{4}){3}-[\w\d]{12}$/;
        let event = elementRegistry.get('Event_1');

        // when
        event = changeTemplate(event, require('./generated-values-signal.json')[0]);

        // then
        const bo = getBusinessObject(event);

        const signal = findSignal(bo);
        expect(signal.get('name')).to.match(uuidRegex, 'signal name is not a uuid');
      }));

    });


    describe('integration', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));


      it('should NOT create unnecessary message', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        // when
        changeTemplate(task, {
          '$schema': 'https://unpkg.com/browse/@camunda/zeebe-element-templates-json-schema/resources/schema.json',
          'id': 'com.camunda.example.test',
          'name': 'TEST',
          'appliesTo': [
            'bpmn:FlowNode'
          ],
          'properties': []
        });

        // then
        const bo = getBusinessObject(task);

        expect(bo.$attrs).not.to.have.property('messageRef');
      }));


      it('should NOT create unnecessary signal', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        // when
        changeTemplate(task, {
          '$schema': 'https://unpkg.com/browse/@camunda/zeebe-element-templates-json-schema/resources/schema.json',
          'id': 'com.camunda.example.test.signal',
          'name': 'TEST SIGNAL',
          'appliesTo': [
            'bpmn:FlowNode'
          ],
          'properties': []
        });

        // then
        const bo = getBusinessObject(task);

        expect(bo.$attrs).not.to.have.property('signalRef');
      }));

    });


    describe('zeebe:adHoc', function() {

      beforeEach(bootstrap(require('./ad-hoc.bpmn').default));

      const newTemplate = require('./ad-hoc.json');

      it('should execute', inject(function(elementRegistry) {

        // given
        let subProcess = elementRegistry.get('AdHocSubProcess_1');

        // when
        changeTemplate(subProcess, newTemplate);

        // then
        expectElementTemplate(subProcess, 'com.camunda.example.AdHoc');

        const adHoc = findExtension(subProcess, 'zeebe:AdHoc');
        expect(adHoc).to.exist;
        expect(adHoc).to.have.property('outputCollection', 'toolCallResults');
        expect(adHoc).to.have.property('outputElement', '={ id: toolCall._meta.id }');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let subProcess = elementRegistry.get('AdHocSubProcess_1');
        changeTemplate(subProcess, newTemplate);

        // when
        commandStack.undo();

        // then
        subProcess = elementRegistry.get('AdHocSubProcess_1');
        expectNoElementTemplate(subProcess);
        const adHoc = findExtension(subProcess, 'zeebe:AdHoc');
        expect(adHoc).not.to.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let subProcess = elementRegistry.get('AdHocSubProcess_1');
        changeTemplate(subProcess, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        subProcess = elementRegistry.get('AdHocSubProcess_1');
        expectElementTemplate(subProcess, 'com.camunda.example.AdHoc');
        const adHoc = findExtension(subProcess, 'zeebe:AdHoc');
        expect(adHoc).to.exist;
        expect(adHoc).to.have.property('outputCollection', 'toolCallResults');
      }));


      it('should not override existing', inject(function(elementRegistry) {

        // given
        let subProcess = elementRegistry.get('AdHocSubProcess_existing');

        // when
        changeTemplate(subProcess, newTemplate);

        // then
        const adHoc = findExtension(subProcess, 'zeebe:AdHoc');
        expect(adHoc).to.exist;

        // existing values should be kept (non Hidden property types)
        expect(adHoc).to.have.property('outputCollection', 'existingCollection');
        expect(adHoc).to.have.property('outputElement', '={ existing: true }');
      }));

    });


    describe('update zeebe:LinkedElement', function() {

      beforeEach(bootstrap(require('./linked-resource.bpmn').default));


      describe('zeebe:LinekedElement specified', function() {

        const newTemplate = require('./linked-resource.json')[1];

        it('execute', inject(function(elementRegistry) {

          // given
          let task = elementRegistry.get('noResources');

          // when
          changeTemplate(task, newTemplate);

          // then
          task = elementRegistry.get('noResources');
          expectElementTemplate(task, 'linkedResource');

          const linkedResources = findExtension(task, 'zeebe:LinkedResources');

          expect(linkedResources).to.exist;

          const linkedResource = linkedResources.get('values')[0];
          expect(linkedResource).to.exist;
          expect(linkedResource).to.have.property('linkName', 'persistedLink');
          expect(linkedResource).to.have.property('resourceType', 'RPA');
          expect(linkedResource).to.have.property('resourceId', 'changed');
        }));


        it('undo', inject(function(commandStack, elementRegistry) {

          // given
          let task = elementRegistry.get('noResources');
          changeTemplate(task, newTemplate);

          // when
          commandStack.undo();

          // then
          task = elementRegistry.get('noResources');
          expectNoElementTemplate(task);

          const linkedResources = findExtension(task, 'zeebe:LinkedResources');
          expect(linkedResources).not.to.exist;
        }));


        it('redo', inject(function(commandStack, elementRegistry) {

          // given
          let task = elementRegistry.get('noResources');
          changeTemplate(task, newTemplate);

          // when
          commandStack.undo();
          commandStack.redo();

          // then
          task = elementRegistry.get('noResources');
          expectElementTemplate(task, 'linkedResource');

          const linkedResources = findExtension(task, 'zeebe:LinkedResources');

          expect(linkedResources).to.exist;

          const linkedResource = linkedResources.get('values')[0];
          expect(linkedResource).to.exist;
          expect(linkedResource).to.have.property('linkName', 'persistedLink');
          expect(linkedResource).to.have.property('resourceType', 'RPA');
          expect(linkedResource).to.have.property('resourceId', 'changed');
        }));


        it('should keep values', inject(function(elementRegistry) {

          // given
          let task = elementRegistry.get('withResources');

          // when
          changeTemplate(task, newTemplate);

          // then
          task = elementRegistry.get('withResources');
          expectElementTemplate(task, 'linkedResource');

          const linkedResources = findExtension(task, 'zeebe:LinkedResources');

          expect(linkedResources).to.exist;

          const linkedResource = linkedResources.get('values')[0];
          expect(linkedResource).to.exist;
          expect(linkedResource).to.have.property('linkName', 'persistedLink');
          expect(linkedResource).to.have.property('resourceType', 'originalType');
          expect(linkedResource).to.have.property('resourceId', 'originalResource');
        }));

      });


      describe('zeebe:LinkedElement not specified', function() {

        const newTemplate = require('./task-template-no-properties.json');

        it('execute', inject(function(elementRegistry) {

          // given
          let task = elementRegistry.get('withResources');

          // when
          changeTemplate(task, newTemplate);

          // then
          task = elementRegistry.get('withResources');
          expectElementTemplate(task, 'task-template-no-properties');

          const linkedResources = findExtension(task, 'zeebe:LinkedResources');

          expect(linkedResources).not.to.exist;
        }));


        it('undo', inject(function(commandStack, elementRegistry) {

          // given
          let task = elementRegistry.get('withResources');
          changeTemplate(task, newTemplate);

          // when
          commandStack.undo();

          // then
          task = elementRegistry.get('withResources');
          expectNoElementTemplate(task);

          const linkedResources = findExtension(task, 'zeebe:LinkedResources');

          expect(linkedResources).to.exist;
        }));


        it('redo', inject(function(commandStack, elementRegistry) {

          // given
          let task = elementRegistry.get('withResources');
          changeTemplate(task, newTemplate);

          // when
          commandStack.undo();
          commandStack.redo();

          // then
          task = elementRegistry.get('withResources');
          expectElementTemplate(task, 'task-template-no-properties');

          const linkedResources = findExtension(task, 'zeebe:LinkedResources');

          expect(linkedResources).not.to.exist;
        }));

      });

    });


    describe('update zeebe:calledDecision', function() {

      beforeEach(bootstrap(require('./business-rule-tasks.bpmn').default));

      const newTemplate = require('./called-decision.json');


      it('execute', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('withoutImplementation');

        // when
        changeTemplate(task, newTemplate);

        // then
        task = elementRegistry.get('withoutImplementation');
        expectElementTemplate(task, 'calledDecision');

        const calledDecision = findExtension(task, 'zeebe:CalledDecision');

        expect(calledDecision).to.exist;
        expect(calledDecision).to.have.property('decisionId', 'aDecisionId');
        expect(calledDecision).to.have.property('resultVariable', 'aDefaultResultVariable');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('withoutImplementation');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        task = elementRegistry.get('withoutImplementation');
        expectNoElementTemplate(task);

        const calledDecision = findExtension(task, 'zeebe:CalledDecision');

        expect(calledDecision).not.to.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('withoutImplementation');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        task = elementRegistry.get('withoutImplementation');
        expectElementTemplate(task, 'calledDecision');

        const calledDecision = findExtension(task, 'zeebe:CalledDecision');

        expect(calledDecision).to.exist;
        expect(calledDecision).to.have.property('decisionId', 'aDecisionId');
        expect(calledDecision).to.have.property('resultVariable', 'aDefaultResultVariable');
      }));


      it('should not override existing', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('withCalledDecision');

        // when
        changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'calledDecision');

        const calledDecision = findExtension(task, 'zeebe:CalledDecision');

        expect(calledDecision).to.exist;

        // Should keep the old values, not override with newTemplate's values
        expect(calledDecision).to.have.property('decisionId', 'aDecisionId');
        expect(calledDecision).to.have.property('resultVariable', 'aResultVariable');
      }));


      it('discards `taskDefinition` without template', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('withTaskDefinition');

        // when
        changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'calledDecision');

        const calledDecision = findExtension(task, 'zeebe:CalledDecision');

        expect(calledDecision).to.exist;

        const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

        expect(taskDefinition).to.not.exist;
      }));


      it('discards `taskDefinition` with template', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('withTaskDefinition');

        const oldTemplate = createTemplate([
          {
            value: 'unrelated',
            binding: {
              type: 'zeebe:taskDefinition',
              property: 'type'
            }
          },
          {
            value: 3,
            binding: {
              type: 'zeebe:taskDefinition',
              property: 'retries'
            }
          }
        ]);

        task = changeTemplate(task, oldTemplate);

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        expectElementTemplate(task, 'calledDecision');

        const calledDecision = findExtension(task, 'zeebe:CalledDecision');

        expect(calledDecision).to.exist;

        const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

        expect(taskDefinition).to.not.exist;
      }));

    });


    describe('zeebe:formDefinition', function() {

      beforeEach(bootstrap(require('./form-definition.bpmn').default));

      const newTemplate = require('./form-definition.json');

      it('should execute', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('Camunda_user_Task_no_implementation');

        // when
        changeTemplate(task, newTemplate);

        // then
        task = elementRegistry.get('Camunda_user_Task_no_implementation');
        expectElementTemplate(task, 'form-definition-template');

        const formDefinition = findExtension(task, 'zeebe:FormDefinition');

        expect(formDefinition).to.exist;
        expect(formDefinition).to.have.property('formId', 'complexFormId');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('Camunda_user_Task_no_implementation');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        task = elementRegistry.get('Camunda_user_Task_no_implementation');
        expectNoElementTemplate(task);

        const formDefinition = findExtension(task, 'zeebe:FormDefinition');

        expect(formDefinition).not.to.exist;

      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('Camunda_user_Task_no_implementation');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        task = elementRegistry.get('Camunda_user_Task_no_implementation');
        expectElementTemplate(task, 'form-definition-template');

        const formDefinition = findExtension(task, 'zeebe:FormDefinition');

        expect(formDefinition).to.exist;
        expect(formDefinition).to.have.property('formId', 'complexFormId');
      }));


      it('should discard', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Job_worker_user_task_form_key');

        // when
        changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'form-definition-template');

        const formDefinition = findExtension(task, 'zeebe:FormDefinition');

        expect(formDefinition).to.exist;

        expect(formDefinition).to.have.property('formId', 'complexFormId');
        expect(formDefinition).to.not.have.property('formKey', 'formKey');
      }));


      it('should not override existing', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Camunda_user_task_form_id');
        const newTemplate = createTemplate([
          {
            'type': 'String',
            'value': 'someNewFormId',
            'binding': {
              'type': 'zeebe:formDefinition',
              'property': 'formId'
            }
          }
        ]);

        // when
        changeTemplate(task, newTemplate);

        // then
        const formDefinition = findExtension(task, 'zeebe:FormDefinition');

        expect(formDefinition).to.exist;

        // Should keep the old values, not override with newTemplate's values
        expect(formDefinition).to.have.property('formId', 'someId');

      }));

    });


    describe('update zeebe:script', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));

      const newTemplate = require('./script-task.json');

      it('execute', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        // when
        changeTemplate(task, newTemplate);

        // then
        task = elementRegistry.get('Task_1');

        expectElementTemplate(task, 'script-task-1');

        const scriptTask = findExtension(task, 'zeebe:Script');

        expect(scriptTask).to.exist;
        expect(scriptTask).to.have.property('expression', '=1 + 1');
        expect(scriptTask).to.have.property('resultVariable', 'aResultVariable');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        task = elementRegistry.get('Task_1');
        expectNoElementTemplate(task);

        const scriptTask = findExtension(task, 'zeebe:Script');

        expect(scriptTask).not.to.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        task = elementRegistry.get('Task_1');
        expectElementTemplate(task, 'script-task-1');

        const scriptTask = findExtension(task, 'zeebe:Script');

        expect(scriptTask).to.exist;
        expect(scriptTask).to.have.property('expression', '=1 + 1');
        expect(scriptTask).to.have.property('resultVariable', 'aResultVariable');
      }));


      it('discards `taskDefinition`', inject(function(elementRegistry) {

        // given
        bootstrap(require('./task-definition.bpmn').default);
        let task = elementRegistry.get('Task_1');

        // when
        task = changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'script-task-1');

        const script = findExtension(task, 'zeebe:Script');

        expect(script).to.exist;

        const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

        expect(taskDefinition).to.not.exist;
      }));

    });


    describe('zeebe:assignmentDefinition', function() {

      beforeEach(bootstrap(require('./assignment-definition.bpmn').default));

      const newTemplate = require('./assignment-definition.json');

      it('should execute', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('UserTask_1');

        // when
        changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'com.camunda.example.AssignmentDefinition');

        const assignmentDefinition = findExtension(task, 'zeebe:AssignmentDefinition');

        expect(assignmentDefinition).to.exist;
        expect(assignmentDefinition).to.have.property('assignee', 'anAssignee');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('UserTask_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        task = elementRegistry.get('UserTask_1');
        expectNoElementTemplate(task);

        const assignmentDefinition = findExtension(task, 'zeebe:AssignmentDefinition');

        expect(assignmentDefinition).not.to.exist;

      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('UserTask_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        task = elementRegistry.get('UserTask_1');
        expectElementTemplate(task, 'com.camunda.example.AssignmentDefinition');

        const assignmentDefinition = findExtension(task, 'zeebe:AssignmentDefinition');

        expect(assignmentDefinition).to.exist;
        expect(assignmentDefinition).to.have.property('assignee', 'anAssignee');
      }));


      it('should not override existing', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('UserTask_assignmentDefinition');

        // when
        changeTemplate(task, newTemplate);

        // then
        const assignmentDefinition = findExtension(task, 'zeebe:AssignmentDefinition');

        expect(assignmentDefinition).to.exist;

        // Should keep the old values, not override with newTemplate's values
        expect(assignmentDefinition).to.have.property('assignee', 'aCustomAssignee');
        expect(assignmentDefinition).to.have.property('candidateGroups', 'aCandidateGroup, anotherCandidateGroup');

      }));

    });


    describe('zeebe:priorityDefinition', function() {

      beforeEach(bootstrap(require('./priority-definition.bpmn').default));

      const newTemplate = require('./priority-definition.json');

      it('should execute', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('UserTask_1');

        // when
        changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'com.camunda.example.PriorityDefinition');

        const priorityDefinition = findExtension(task, 'zeebe:PriorityDefinition');

        expect(priorityDefinition).to.exist;
        expect(priorityDefinition).to.have.property('priority', 10);
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('UserTask_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        task = elementRegistry.get('UserTask_1');
        expectNoElementTemplate(task);

        const priorityDefinition = findExtension(task, 'zeebe:PriorityDefinition');

        expect(priorityDefinition).not.to.exist;

      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('UserTask_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        task = elementRegistry.get('UserTask_1');
        expectElementTemplate(task, 'com.camunda.example.PriorityDefinition');

        const priorityDefinition = findExtension(task, 'zeebe:PriorityDefinition');

        expect(priorityDefinition).to.exist;
        expect(priorityDefinition).to.have.property('priority', 10);
      }));


      it('should not override existing', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('UserTask_priorityDefinition');

        // when
        changeTemplate(task, newTemplate);

        // then
        const priorityDefinition = findExtension(task, 'zeebe:PriorityDefinition');

        expect(priorityDefinition).to.exist;

        // Should keep the old values, not override with newTemplate's values
        expect(priorityDefinition).to.have.property('priority', '5');

      }));

    });


    describe('zeebe:jobPriorityDefinition', function() {

      beforeEach(bootstrap(require('./job-priority-definition.bpmn').default));

      const newTemplate = require('./job-priority-definition.json');

      it('should execute', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('ServiceTask_1');

        // when
        changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'com.camunda.example.JobPriorityDefinition');

        const jobPriorityDefinition = findExtension(task, 'zeebe:JobPriorityDefinition');

        expect(jobPriorityDefinition).to.exist;
        expect(jobPriorityDefinition).to.have.property('priority', 10);
      }));


      it('should store FEEL value', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('ServiceTask_1');

        const template = createTemplate([
          {
            value: '=myVar',
            binding: {
              type: 'zeebe:jobPriorityDefinition',
              property: 'priority'
            }
          }
        ]);

        // when
        changeTemplate(task, template);

        // then
        const jobPriorityDefinition = findExtension(task, 'zeebe:JobPriorityDefinition');

        expect(jobPriorityDefinition).to.exist;
        expect(jobPriorityDefinition).to.have.property('priority', '=myVar');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('ServiceTask_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        task = elementRegistry.get('ServiceTask_1');
        expectNoElementTemplate(task);

        const jobPriorityDefinition = findExtension(task, 'zeebe:JobPriorityDefinition');

        expect(jobPriorityDefinition).not.to.exist;

      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('ServiceTask_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        task = elementRegistry.get('ServiceTask_1');
        expectElementTemplate(task, 'com.camunda.example.JobPriorityDefinition');

        const jobPriorityDefinition = findExtension(task, 'zeebe:JobPriorityDefinition');

        expect(jobPriorityDefinition).to.exist;
        expect(jobPriorityDefinition).to.have.property('priority', 10);
      }));


      it('should not override existing', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('ServiceTask_jobPriorityDefinition');

        // when
        changeTemplate(task, newTemplate);

        // then
        const jobPriorityDefinition = findExtension(task, 'zeebe:JobPriorityDefinition');

        expect(jobPriorityDefinition).to.exist;

        // Should keep the old values, not override with newTemplate's values
        expect(jobPriorityDefinition).to.have.property('priority', '5');

      }));

    });


    describe('zeebe:taskSchedule', function() {

      beforeEach(bootstrap(require('./task-schedule.bpmn').default));

      const newTemplate = require('./task-schedule.json');

      it('should execute', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('UserTask_1');

        // when
        changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'com.camunda.example.TaskSchedule');

        const taskSchedule = findExtension(task, 'zeebe:TaskSchedule');

        expect(taskSchedule).to.exist;
        expect(taskSchedule).to.have.property('dueDate', '2023-02-01T12:00:00Z');
        expect(taskSchedule).to.have.property('followUpDate', '2023-02-05T12:00:00Z');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('UserTask_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        task = elementRegistry.get('UserTask_1');
        expectNoElementTemplate(task);

        const taskSchedule = findExtension(task, 'zeebe:TaskSchedule');

        expect(taskSchedule).not.to.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('UserTask_1');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        task = elementRegistry.get('UserTask_1');
        expectElementTemplate(task, 'com.camunda.example.TaskSchedule');

        const taskSchedule = findExtension(task, 'zeebe:TaskSchedule');

        expect(taskSchedule).to.exist;
        expect(taskSchedule).to.have.property('dueDate', '2023-02-01T12:00:00Z');
        expect(taskSchedule).to.have.property('followUpDate', '2023-02-05T12:00:00Z');
      }));


      it('should not override existing', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('UserTask_taskSchedule');

        // when
        changeTemplate(task, newTemplate);

        // then
        const taskSchedule = findExtension(task, 'zeebe:TaskSchedule');

        expect(taskSchedule).to.exist;

        // Should keep the old values, not override with newTemplate's values
        expect(taskSchedule).to.have.property('dueDate', '2033-02-01T12:00:00Z');
        expect(taskSchedule).to.have.property('followUpDate', '2033-02-05T12:00:00Z');
      }));

    });


    describe('FEEL Boolean and Numbers', function() {

      beforeEach(bootstrap(require('./casted-values.bpmn').default));


      describe('Boolean', function() {

        const template = require('./casted-values.json')[0];

        it('should apply generated value (uuid)', inject(function(elementRegistry) {

          // given
          let task = elementRegistry.get('Task_1');

          // when
          task = changeTemplate(task, template);

          // then
          expect(getZeebeProperty(task, 'StaticBooleanProperty').value).to.eql('=true');
          expect(getZeebeProperty(task, 'OptionalBooleanProperty').value).to.eql('=true');
        }));


        // cf. https://github.com/camunda/camunda-modeler/issues/6174
        describe('existing user-configured value', function() {

          beforeEach(bootstrap(require('./boolean-zeebe-property-existing.bpmn').default));


          it('should keep existing value', inject(function(elementRegistry) {

            // given
            let task = elementRegistry.get('Task_1');

            // when
            task = changeTemplate(task, template);

            // then
            expect(getZeebeProperty(task, 'StaticBooleanProperty').value).to.eql('=false');
            expect(getZeebeProperty(task, 'OptionalBooleanProperty').value).to.eql('=false');
          }));

        });

      });


      describe('Number', function() {

        const template = require('./casted-values.json')[1];

        it('should apply generated value (uuid)', inject(function(elementRegistry) {

          // given
          let task = elementRegistry.get('Task_1');

          // when
          task = changeTemplate(task, template);

          // then
          expect(getZeebeProperty(task, 'StaticNumberProperty').value).to.eql('=123');
          expect(getZeebeProperty(task, 'OptionalNumberProperty').value).to.eql('=123');
        }));

      });

    });


    describe('Dropdown default value', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));

      const choices = [
        { name: 'Low', value: 'low' },
        { name: 'High', value: 'high' }
      ];


      it('should apply first choice if no value is set', inject(function(elementRegistry) {

        // given
        const template = createTemplate({
          type: 'Dropdown',
          choices,
          binding: {
            type: 'zeebe:property',
            name: 'priority'
          }
        });

        let task = elementRegistry.get('Task_1');

        // when
        task = changeTemplate(task, template);

        // then
        expect(getZeebeProperty(task, 'priority').get('value')).to.eql('low');
      }));


      it('should apply explicit value', inject(function(elementRegistry) {

        // given
        const template = createTemplate({
          type: 'Dropdown',
          value: 'high',
          choices,
          binding: {
            type: 'zeebe:property',
            name: 'priority'
          }
        });

        let task = elementRegistry.get('Task_1');

        // when
        task = changeTemplate(task, template);

        // then
        expect(getZeebeProperty(task, 'priority').get('value')).to.eql('high');
      }));


      it('should NOT apply first choice to optional dropdown', inject(function(elementRegistry) {

        // given
        const template = createTemplate({
          type: 'Dropdown',
          optional: true,
          choices,
          binding: {
            type: 'zeebe:property',
            name: 'priority'
          }
        });

        let task = elementRegistry.get('Task_1');

        // when
        task = changeTemplate(task, template);

        // then
        expect(getZeebeProperty(task, 'priority')).not.to.exist;
      }));

    });


    describe('conditions', function() {

      describe('bpmn:Message#property', function() {

        beforeEach(bootstrap(require('../fixtures/condition-message.bpmn').default));

        const template = require('../fixtures/condition-message.json')[0];


        it('should add conditional entries', inject(async function() {

          // when
          const element = changeTemplate('Event_3', template);

          // then
          const message = findMessage(getBusinessObject(element));

          expect(message).to.have.property('name', 'one');
        }));


        it('should set zeebe:modelerTemplate on created message', inject(function() {

          // when
          const element = changeTemplate('Event_3', template);

          // then
          const message = findMessage(getBusinessObject(element));

          expect(message.get('zeebe:modelerTemplate')).to.eql(template.id);
        }));

      });


      describe('bpmn:Message#zeebe:subscription#property', function() {

        beforeEach(bootstrap(require('../fixtures/condition-message.bpmn').default));

        const template = require('../fixtures/condition-message.json')[1];


        it('should add conditional entries', inject(async function() {

          // when
          const element = changeTemplate('SubscriptionEvent_3', template);

          // then
          const message = findMessage(getBusinessObject(element));
          const subscription = findZeebeSubscription(message);

          expect(subscription).to.have.property('correlationKey', 'one');
        }));


        it('should set zeebe:modelerTemplate on created message', inject(function() {

          // when
          const element = changeTemplate('SubscriptionEvent_3', template);

          // then
          const message = findMessage(getBusinessObject(element));

          expect(message.get('zeebe:modelerTemplate')).to.eql(template.id);
        }));

      });


      describe('bpmn:Signal#property', function() {

        beforeEach(bootstrap(require('../fixtures/condition-signal.bpmn').default));

        const template = require('../fixtures/condition-signal.json')[0];


        it('should add conditional entries', inject(async function() {

          // when
          const element = changeTemplate('SignalEvent_3', template);

          // then
          const signal = findSignal(getBusinessObject(element));

          expect(signal).to.have.property('name', 'one');
        }));


        it('should set zeebe:modelerTemplate on created signal', inject(function() {

          // when
          const element = changeTemplate('SignalEvent_3', template);

          // then
          const signal = findSignal(getBusinessObject(element));

          expect(signal.get('zeebe:modelerTemplate')).to.eql(template.id);
        }));

      });


      describe('chained conditional properties', function() {

        beforeEach(bootstrap(require('../fixtures/condition.bpmn').default));

        const chainedConditionsSimpleTemplate = require('../fixtures/condition-chained.json');
        const chainedConditionsComplexTemplate = require('../behavior/ConditionalBehavior.condition-chained.json');
        const chainedConditionsSharedBindingTemplate = require('../behavior/ConditionalBehavior.condition-chained-shared-binding.json');


        describe('simple', function() {

          it('should set when applying template', inject(
            function(modeling) {

              // when
              const element = changeTemplate('Task_1', chainedConditionsSimpleTemplate);

              // then
              const businessObject = getBusinessObject(element);

              expect(businessObject.get('prop1')).to.exist;
              expect(businessObject.get('prop1')).to.eql('foo');

              expect(businessObject.get('prop2')).to.exist;
              expect(businessObject.get('prop2')).to.eql('prop2:foo');

              expect(businessObject.get('prop3')).to.exist;
              expect(businessObject.get('prop3')).to.eql('prop3:foo');
            }
          ));

        });


        describe('complex', function() {

          it('should set when applying template', inject(
            function() {

              // when
              const element = changeTemplate(
                'Task_1', chainedConditionsComplexTemplate
              );

              // then
              const businessObject = getBusinessObject(element);

              expect(businessObject.get('prop1')).to.exist;
              expect(businessObject.get('prop1')).to.eql('prop1:foo');

              expect(businessObject.get('prop2')).to.exist;
              expect(businessObject.get('prop2')).to.eql('prop2:foo');

              expect(businessObject.get('prop3')).to.exist;
              expect(businessObject.get('prop3')).to.eql('prop3:foo');

              expect(businessObject.get('prop4')).to.exist;
              expect(businessObject.get('prop4')).to.eql('prop4:foo');

              expect(businessObject.get('prop5')).to.exist;
              expect(businessObject.get('prop5')).to.eql('prop5:foo');
            }
          ));

        });


        describe('shared-binding', function() {

          it('should set when applying template', inject(
            function() {

              // when
              const element = changeTemplate(
                'Task_1', chainedConditionsSharedBindingTemplate
              );

              // then
              const businessObject = getBusinessObject(element);

              expect(businessObject.get('prop1')).to.exist;
              expect(businessObject.get('prop1')).to.eql('prop1:foo');

              expect(businessObject.get('prop3')).to.exist;
              expect(businessObject.get('prop3')).to.eql('prop3_a:foo');

              // TODO(nikku): the following scenario is not the expected output
              // and currently broken:
              //
              //   [ prop4 -> prop4:bar | depends on prop3_b ] -
              //   It is only valid when prop3_b is active with a particular
              //   value, but due to the fact that another property [prop3_a]
              //   uses the same technical binding it activates regardless
              expect(businessObject.get('prop4')).to.to.exist;
              expect(businessObject.get('prop4')).to.eql('prop4:bar');
            }
          ));

        });

      });


      describe('user input', function() {

        beforeEach(bootstrap(require('../fixtures/condition.bpmn').default));

        const dependentDropdownsTemplate = require('../behavior/ConditionalBehavior.dependent-dropdowns.json');


        describe('should preserve valid <dropdown> values', function() {

          it('when applying template', inject(
            function(elementRegistry, modeling) {

              // given
              const element = elementRegistry.get('ServiceTask_1');
              const businessObject = getBusinessObject(element);

              modeling.updateModdleProperties(element, businessObject, {
                root: 'Root B',
                sub: '/B/2'
              });

              // assume
              expect(businessObject.get('root')).to.eql('Root B');
              expect(businessObject.get('sub')).to.eql('/B/2');

              // when
              const updatedElement = changeTemplate(element, dependentDropdownsTemplate);
              const updatedBusinessObject = getBusinessObject(updatedElement);

              // then
              expect(updatedBusinessObject.get('root')).to.eql('Root B');
              expect(updatedBusinessObject.get('sub')).to.eql('/B/2');
            }
          ));

        });

      });


      describe('number', function() {

        beforeEach(bootstrap(require('../fixtures/condition.bpmn').default));

        const numberTemplate = require('../fixtures/condition-number.json');


        it('should keep number property value when condition property is feel-static', inject(function() {

          // given
          const element = changeTemplate('Task_1', numberTemplate);

          // when
          const businessObject = getBusinessObject(element);

          // then
          expectZeebeProperty(businessObject, 'text-static');
        }));


        it('should keep number property value when condition property is feel-optional', inject(function() {

          // given
          const element = changeTemplate('Task_1', numberTemplate);

          // when
          const businessObject = getBusinessObject(element);

          // then
          expectZeebeProperty(businessObject, 'text-optional');
        }));


        it('should keep number property value when condition property is feel-required', inject(function() {

          // given
          const element = changeTemplate('Task_1', numberTemplate);

          // when
          const businessObject = getBusinessObject(element);

          // then
          expectZeebeProperty(businessObject, 'text-required');
        }));


        it('should match when property type is Number but value is a numeric string and condition expects a Number', inject(function() {

          // given
          const element = changeTemplate('Task_1', numberTemplate);

          // when
          const businessObject = getBusinessObject(element);

          // then
          // Even though number-string = "100", its type is Number;
          // therefore, a compare-with-number property should be considered valid (number-string = 100).
          expectZeebeProperty(businessObject, 'compare-with-number');
        }));


        it('should match number property with number value when condition has numeric value', inject(function() {

          // given
          const element = changeTemplate('Task_1', numberTemplate);

          // when
          const businessObject = getBusinessObject(element);

          // then
          expectZeebeProperty(businessObject, 'compare-number-with-number');
        }));

      });


      describe('boolean', function() {

        beforeEach(bootstrap(require('../fixtures/condition.bpmn').default));

        const booleanTemplate = require('../fixtures/condition-boolean.json');


        it('should match `true`', inject(function() {

          // given
          const element = changeTemplate('Task_1', booleanTemplate);

          // when
          const businessObject = getBusinessObject(element);

          // then
          expectZeebeProperty(businessObject, 'booleanStaticProp', '=true');
          expectZeebeProperty(businessObject, 'inputForActiveStaticCheckbox');

          const zeebeProperties = findExtension(element, 'zeebe:Properties').get('properties');

          expect(zeebeProperties.find(p => p.name === 'inputForInactiveStaticCheckbox')).to.not.exist;
        }));


        it('should match `false`', inject(function(modeling) {

          // given
          const element = changeTemplate('Task_1', booleanTemplate);

          // when
          const property = findExtension(element, 'zeebe:Properties').get('properties').find(p => p.name === 'booleanStaticProp');
          modeling.updateModdleProperties(element, property, {
            value: '=false'
          });

          // then
          const businessObject = getBusinessObject(element);
          expectZeebeProperty(businessObject, 'booleanStaticProp', '=false');
          expectZeebeProperty(businessObject, 'inputForInactiveStaticCheckbox');
        }));


        it('should match "=true"', inject(function() {

          // given
          const element = changeTemplate('Task_1', booleanTemplate);

          // when
          const businessObject = getBusinessObject(element);

          // then
          expectZeebeProperty(businessObject, 'booleanStaticFeelProp', '=true');
          expectZeebeProperty(businessObject, 'inputForActiveStaticFeelCheckbox');

          const zeebeProperties = findExtension(element, 'zeebe:Properties').get('properties');
          expect(zeebeProperties.find(p => p.name === 'inputForInactiveStaticFeelCheckbox')).to.not.exist;
        }));


        it('should match "=false"', inject(function(modeling) {

          // given
          const element = changeTemplate('Task_1', booleanTemplate);

          // when
          const property = findExtension(element, 'zeebe:Properties').get('properties').find(p => p.name === 'booleanStaticFeelProp');
          modeling.updateModdleProperties(element, property, {
            value: '=false'
          });

          // then
          const businessObject = getBusinessObject(element);
          expectZeebeProperty(businessObject, 'booleanStaticFeelProp', '=false');
          expectZeebeProperty(businessObject, 'inputForInactiveStaticFeelCheckbox');
        }));

      });


      describe('isEmpty', function() {

        beforeEach(bootstrap(require('../fixtures/condition.bpmn').default));

        const isEmptyTemplate = require('../fixtures/condition-is-empty.json');


        it('should match when property is empty', inject(function() {

          // given
          const element = changeTemplate('Task_1', isEmptyTemplate);

          // then
          expect(getZeebeProperty(element, 'showIfEmpty')).to.exist;
          expect(getZeebeProperty(element, 'showIfNotEmpty')).to.not.exist;
        }));


        it('should not match when property has a value', inject(function(modeling) {

          // given
          const element = changeTemplate('Task_1', isEmptyTemplate);

          // when
          modeling.updateModdleProperties(element, getZeebeProperty(element, 'stringProp'), {
            value: 'some value'
          });

          // then
          const businessObject = getBusinessObject(element);
          expect(getZeebeProperty(element, 'showIfEmpty')).to.not.exist;
          expectZeebeProperty(businessObject, 'showIfNotEmpty');
        }));


        it('should match for Dropdown with empty value', inject(function(elementTemplates) {

          // given
          const element = changeTemplate('Task_1', isEmptyTemplate);

          const dropdownProperty = isEmptyTemplate.properties.find(({ id }) => id === 'dropdownProp');

          // assume - no dropdown value set initially
          expect(getZeebeProperty(element, 'showIfDropdownEmpty')).to.exist;
          expect(getZeebeProperty(element, 'showIfDropdownNotEmpty')).to.not.exist;

          // when - select a dropdown value
          elementTemplates.setPropertyValue(element, dropdownProperty, 'a');

          // then
          const businessObject = getBusinessObject(element);
          expect(getZeebeProperty(element, 'showIfDropdownEmpty')).to.not.exist;
          expectZeebeProperty(businessObject, 'showIfDropdownNotEmpty');
        }));


        it('should match for Number with no input', inject(function(modeling) {

          // given
          const element = changeTemplate('Task_1', isEmptyTemplate);

          // assume - no number value set initially
          expect(getZeebeProperty(element, 'showIfNumberEmpty')).to.exist;
          expect(getZeebeProperty(element, 'showIfNumberNotEmpty')).to.not.exist;

          // when - enter a number value
          modeling.updateModdleProperties(element, getZeebeProperty(element, 'numberProp'), { value: '42' });

          // then
          const businessObject = getBusinessObject(element);
          expect(getZeebeProperty(element, 'showIfNumberEmpty')).to.not.exist;
          expectZeebeProperty(businessObject, 'showIfNumberNotEmpty');
        }));


        it('should match for zeebe:input when source is empty', inject(function() {

          // given
          const element = changeTemplate('Task_1', isEmptyTemplate);

          // then
          expect(getZeebeProperty(element, 'showIfInputEmpty')).to.exist;
          expect(getZeebeProperty(element, 'showIfInputNotEmpty')).to.not.exist;
        }));


        it('should not match for zeebe:input when source has a value', inject(function(modeling) {

          // given
          const element = changeTemplate('Task_1', isEmptyTemplate);
          const businessObject = getBusinessObject(element);

          // when
          const ioMapping = findExtension(businessObject, 'zeebe:IoMapping');
          const inputParam = ioMapping.get('inputParameters').find(p => p.target === 'inputProp');
          modeling.updateModdleProperties(element, inputParam, { source: '=credential.value' });

          // then
          expect(getZeebeProperty(element, 'showIfInputEmpty')).to.not.exist;
          expectZeebeProperty(businessObject, 'showIfInputNotEmpty');
        }));


        it('should match for Configuration when source is empty', inject(function() {

          // given
          const element = changeTemplate('Task_1', isEmptyTemplate);

          // then
          expect(getZeebeProperty(element, 'showIfConfigurationEmpty')).to.exist;
          expect(getZeebeProperty(element, 'showIfConfigurationNotEmpty')).to.not.exist;
        }));


        it('should not match for Configuration when source has a value', inject(function(modeling) {

          // given
          const element = changeTemplate('Task_1', isEmptyTemplate);
          const businessObject = getBusinessObject(element);

          // when
          const ioMapping = findExtension(businessObject, 'zeebe:IoMapping');
          const inputParam = ioMapping.get('inputParameters').find(p => p.target === 'configurationProp');
          modeling.updateModdleProperties(element, inputParam, { source: '=camunda.vars.env.slackProduction' });

          // then
          expect(getZeebeProperty(element, 'showIfConfigurationEmpty')).to.not.exist;
          expectZeebeProperty(businessObject, 'showIfConfigurationNotEmpty');
        }));


        it('should match for optional zeebe:input when binding is absent from XML', inject(function() {

          // given
          const element = changeTemplate('Task_1', isEmptyTemplate);
          const businessObject = getBusinessObject(element);

          // assume - optional binding with no value is not written to XML at all
          const ioMapping = findExtension(businessObject, 'zeebe:IoMapping');
          expect(ioMapping && ioMapping.get('inputParameters').find(p => p.target === 'optionalInputProp')).to.not.exist;

          // then - isEmpty: true fires even for absent (not just empty-valued) binding
          expect(getZeebeProperty(element, 'showIfOptionalEmpty')).to.exist;
          expect(getZeebeProperty(element, 'showIfOptionalNotEmpty')).to.not.exist;
        }));


        it('should evaluate inside allMatch', inject(function(modeling) {

          // given
          const element = changeTemplate('Task_1', isEmptyTemplate);

          // assume - stringProp and dropdownProp are both empty → allMatch fires
          expect(getZeebeProperty(element, 'showIfBothEmpty')).to.exist;

          // when - set stringProp to a value (breaks allMatch)
          modeling.updateModdleProperties(element, getZeebeProperty(element, 'stringProp'), {
            value: 'something'
          });

          // then
          expect(getZeebeProperty(element, 'showIfBothEmpty')).to.not.exist;
        }));

      });

    });

  });


  describe('change template (new and old template specified)', function() {

    describe('update zeebe:modelerTemplate and zeebe:modelerTemplateVersion', function() {

      beforeEach(bootstrap(require('./task-template.bpmn').default));

      const newTemplate = require('./task-template-2.json');


      it('execute', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        // when
        changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'task-template', 2);
      }));

    });


    describe('update zeebe:modelerTemplateIcon', function() {

      beforeEach(bootstrap(require('./icon-template.bpmn').default));

      const newTemplate = require('./icon-template-2.json');


      it('execute', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        // when
        changeTemplate(task, newTemplate);

        // then
        const icon = getBusinessObject(task).get('zeebe:modelerTemplateIcon');

        expect(icon).to.exist;
        expect(icon).to.eql('https://example.com/foo.svg');
      }));


      it('should remove icon when none new', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        // when
        changeTemplate(task, require('./icon-template-no-icon.json'));

        // then
        const icon = getBusinessObject(task).get('zeebe:modelerTemplateIcon');

        expect(icon).to.not.exist;
      }));

    });


    describe('update properties', function() {

      describe('update name', function() {

        beforeEach(bootstrap(require('./task.bpmn').default));


        it('property changed', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_1'),
                businessObject = getBusinessObject(task);

          const oldTemplate = createTemplate({
            value: 'task-old-name',
            binding: {
              type: 'property',
              name: 'name'
            }
          });

          const newTemplate = createTemplate({
            value: 'task-new-name',
            binding: {
              type: 'property',
              name: 'name'
            }
          });

          changeTemplate('Task_1', oldTemplate);

          let name = businessObject.get('bpmn:name');

          updateBusinessObject('Task_1', businessObject, {
            'name': 'task-name-changed'
          });

          // when
          changeTemplate(task, newTemplate, oldTemplate);

          // then
          name = businessObject.get('bpmn:name');

          expect(name).to.exist;
          expect(name).to.equal('task-name-changed');
        }));


        it('property unchanged', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_1'),
                businessObject = getBusinessObject(task);

          const oldTemplate = createTemplate({
            value: 'task-old-name',
            binding: {
              type: 'property',
              name: 'name'
            }
          });

          const newTemplate = createTemplate({
            value: 'task-new-name',
            binding: {
              type: 'property',
              name: 'name'
            }
          });

          changeTemplate('Task_1', oldTemplate);

          // when
          changeTemplate(task, newTemplate, oldTemplate);

          // then
          const name = businessObject.get('bpmn:name');

          expect(name).to.exist;
          expect(name).to.equal('task-new-name');
        }));


        it('property removed', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_1'),
                businessObject = getBusinessObject(task);

          const oldTemplate = createTemplate({
            value: 'task-old-name',
            binding: {
              type: 'property',
              name: 'name'
            }
          });

          const newTemplate = createTemplate([]);

          changeTemplate('Task_1', oldTemplate);

          // when
          changeTemplate('Task_1', newTemplate, oldTemplate);

          // then
          const name = businessObject.get('bpmn:name');

          expect(name).not.to.exist;
        }));


        it('new default on created element', inject(function(elementRegistry, modeling, templateElementFactory) {

          // given
          const oldTemplate = createTemplate({
            label: 'Name',
            type: 'String',
            binding: {
              type: 'property',
              name: 'name'
            }
          });

          const newTemplate = createTemplate({
            label: 'Name',
            type: 'String',
            value: 'task-new-name',
            binding: {
              type: 'property',
              name: 'name'
            }
          });

          let task = modeling.createShape(
            templateElementFactory.create({ ...oldTemplate, appliesTo: [ 'bpmn:Task' ] }),
            { x: 500, y: 300 },
            elementRegistry.get('Process_1')
          );

          // when
          task = changeTemplate(task, newTemplate, oldTemplate);

          // then
          expect(getBusinessObject(task).get('name')).to.equal('task-new-name');
        }));

      });

    });


    describe('update zeebe:taskDefinition', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'task-type-old',
            binding: {
              type: 'zeebe:taskDefinition:type'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'task-type-new',
            binding: {
              type: 'zeebe:taskDefinition:type'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        let taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

        updateBusinessObject('Task_1', taskDefinition, {
          type: 'task-type-changed'
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

        expect(taskDefinition).to.exist;
        expect(taskDefinition.get('type')).to.equal('task-type-changed');
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'task-type-old',
            binding: {
              type: 'zeebe:taskDefinition:type'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'task-type-new',
            binding: {
              type: 'zeebe:taskDefinition:type'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

        expect(taskDefinition).to.exist;
        expect(taskDefinition.get('type')).to.equal('task-type-new');
      }));


      it('property cleared', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            label: 'Retries',
            type: 'String',
            value: '3',
            binding: {
              type: 'zeebe:taskDefinition',
              property: 'retries'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            label: 'Retries',
            type: 'String',
            value: '5',
            binding: {
              type: 'zeebe:taskDefinition',
              property: 'retries'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        let taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

        updateBusinessObject('Task_1', taskDefinition, {
          retries: ''
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

        expect(taskDefinition).to.exist;
        expect(taskDefinition.get('retries')).to.equal('');
      }));

    });


    describe('update zeebe:Input and zeebe:Output', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'input-1-old-value',
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            value: 'output-1-old-value',
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'input-1-new-value',
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            value: 'output-1-new-value',
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        const input = getInputParameter(task, 'input-1-target');

        updateBusinessObject('Task_1', input, {
          source: 'input-1-changed-value'
        });

        const output = getOutputParameter(task, 'output-1-source');

        updateBusinessObject('Task_1', output, {
          target: 'output-1-changed-value'
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const ioMapping = findExtension(task, 'zeebe:IoMapping');

        expect(ioMapping).to.exist;
        expect(ioMapping.get('zeebe:inputParameters')).to.have.length(1);
        expect(ioMapping.get('zeebe:outputParameters')).to.have.length(1);

        expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Input',
            source: 'input-1-changed-value',
            target: 'input-1-target',
          }
        ]);

        expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Output',
            source: 'output-1-source',
            target: 'output-1-changed-value'
          }
        ]);
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'input-1-old-value',
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            value: 'output-1-old-value',
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'input-1-new-value',
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            value: 'output-1-new-value',
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const ioMapping = findExtension(task, 'zeebe:IoMapping');

        expect(ioMapping).to.exist;
        expect(ioMapping.get('zeebe:inputParameters')).to.have.length(1);
        expect(ioMapping.get('zeebe:outputParameters')).to.have.length(1);

        expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Input',
            source: 'input-1-new-value',
            target: 'input-1-target'
          }
        ]);

        expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Output',
            source: 'output-1-source',
            target: 'output-1-new-value'
          }
        ]);
      }));


      it('complex', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'input-1-old-value',
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            value: 'output-1-old-value',
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          },
          {
            value: 'input-2-old-value',
            binding: {
              type: 'zeebe:input',
              name: 'input-2-target'
            }
          },
          {
            value: 'output-2-old-value',
            binding: {
              type: 'zeebe:output',
              source: 'output-2-source'
            }
          },
          {
            value: 'input-3-old-value',
            binding: {
              type: 'zeebe:input',
              name: 'input-3-target'
            }
          },
          {
            value: 'output-3-old-value',
            binding: {
              type: 'zeebe:output',
              source: 'output-3-source'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'input-1-new-value',
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            value: 'output-1-new-value',
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          },
          {
            value: 'input-2-new-value',
            binding: {
              type: 'zeebe:input',
              name: 'input-2-target'
            }
          },
          {
            value: 'output-2-new-value',
            binding: {
              type: 'zeebe:output',
              source: 'output-2-source'
            }
          },
          {
            value: 'input-4-new-value',
            binding: {
              type: 'zeebe:input',
              name: 'input-4-target'
            }
          },
          {
            value: 'output-4-new-value',
            binding: {
              type: 'zeebe:output',
              source: 'output-4-source'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        const input1 = getInputParameter(task, 'input-1-target');

        updateBusinessObject('Task_1', input1, {
          source: 'input-1-changed-value'
        });

        const output1 = getOutputParameter(task, 'output-1-source');

        updateBusinessObject('Task_1', output1, {
          target: 'output-1-changed-value'
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const ioMapping = findExtension(task, 'zeebe:IoMapping');

        expect(ioMapping).to.exist;
        expect(ioMapping.get('zeebe:inputParameters')).to.have.length(3);
        expect(ioMapping.get('zeebe:outputParameters')).to.have.length(3);

        // Expect 1st input to not have been overridden because it was changed
        // Expect 2nd input to have been updated
        // Expect 3rd input to have been removed
        // Expect 4th input to have been added
        expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Input',
            source: 'input-1-changed-value',
            target: 'input-1-target'
          },
          {
            $type: 'zeebe:Input',
            source: 'input-2-new-value',
            target: 'input-2-target'
          },
          {
            $type: 'zeebe:Input',
            source: 'input-4-new-value',
            target: 'input-4-target'
          }
        ]);

        // Expect 1st output to not have been overridden because it was changed
        // Expect 2nd output to have been updated
        // Expect 3rd output to have been removed
        // Expect 4th output to have been added
        expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Output',
            source: 'output-1-source',
            target: 'output-1-changed-value'
          },
          {
            $type: 'zeebe:Output',
            source: 'output-2-source',
            target: 'output-2-new-value'
          },
          {
            $type: 'zeebe:Output',
            source: 'output-4-source',
            target: 'output-4-new-value'
          }
        ]);
      }));


      describe('with visible outputs (entriesVisible.outputs === true)', function() {

        beforeEach(bootstrap(require('./user-defined-outputs.bpmn').default));


        it('should preserve user-defined outputs on apply', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_without_template');
          const newTemplate = require('../fixtures/user-outputs-template-1.json');

          // when
          changeTemplate(task, newTemplate);

          // then
          const ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping).to.exist;

          expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Input',
              source: 'input-1-value',
              target: 'input-1-target'
            }
          ]);

          expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Output',
              source: 'user-output-source',
              target: 'user-output-target'
            }
          ]);
        }));


        it('should preserve user-defined outputs on update', inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_with_template');
          const oldTemplate = require('../fixtures/user-outputs-template-1.json');
          const newTemplate = require('../fixtures/user-outputs-template-2.json');

          // when
          changeTemplate(task, newTemplate, oldTemplate);

          // then
          const ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping).to.exist;

          expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Input',
              source: 'input-1-new-value',
              target: 'input-1-target'
            }
          ]);

          expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Output',
              source: 'user-output-source',
              target: 'user-output-target'
            }
          ]);
        }));

      });

    });


    describe('optional - zeebe:Input and zeebe:Output', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));


      it('should create - optional -> non optional (no value)', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            optional: true,
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            optional: true,
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        let ioMapping = findExtension(task, 'zeebe:IoMapping');

        // assume
        expect(ioMapping.get('zeebe:inputParameters')).to.be.empty;
        expect(ioMapping.get('zeebe:outputParameters')).to.be.empty;

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        ioMapping = findExtension(task, 'zeebe:IoMapping');

        expect(ioMapping).to.exist;
        expect(ioMapping.get('zeebe:inputParameters')).to.have.length(1);
        expect(ioMapping.get('zeebe:outputParameters')).to.have.length(1);

        expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Input',
            source: undefined,
            target: 'input-1-target',
          }
        ]);

        expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Output',
            source: 'output-1-source',
            target: undefined
          }
        ]);
      }));


      it('should create - optional -> non optional (value)', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            optional: true,
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            optional: true,
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'input-1-new-value',
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            value: 'output-1-new-value',
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        let ioMapping = findExtension(task, 'zeebe:IoMapping');

        // assume
        expect(ioMapping.get('zeebe:inputParameters')).to.be.empty;
        expect(ioMapping.get('zeebe:outputParameters')).to.be.empty;

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        ioMapping = findExtension(task, 'zeebe:IoMapping');

        expect(ioMapping).to.exist;
        expect(ioMapping.get('zeebe:inputParameters')).to.have.length(1);
        expect(ioMapping.get('zeebe:outputParameters')).to.have.length(1);

        expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Input',
            source: 'input-1-new-value',
            target: 'input-1-target'
          }
        ]);

        expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Output',
            source: 'output-1-source',
            target: 'output-1-new-value'
          }
        ]);
      }));


      it('should remove - non optional (value) -> optional (no value)', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'input-1-source',
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            value: 'output-2-source',
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            optional: true,
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            optional: true,
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        let ioMapping = findExtension(task, 'zeebe:IoMapping');

        // assume
        expect(ioMapping.get('zeebe:inputParameters')).not.to.be.empty;
        expect(ioMapping.get('zeebe:outputParameters')).not.to.be.empty;

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        ioMapping = findExtension(task, 'zeebe:IoMapping');

        expect(ioMapping.get('zeebe:inputParameters')).to.be.empty;
        expect(ioMapping.get('zeebe:outputParameters')).to.to.be.empty;
      }));


      it('should remove - non optional (no value)  -> optional (no value)', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            optional: true,
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            optional: true,
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        let ioMapping = findExtension(task, 'zeebe:IoMapping');

        // assume
        expect(ioMapping.get('zeebe:inputParameters')).not.to.be.empty;
        expect(ioMapping.get('zeebe:outputParameters')).not.to.be.empty;

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        ioMapping = findExtension(task, 'zeebe:IoMapping');

        expect(ioMapping.get('zeebe:inputParameters')).to.be.empty;
        expect(ioMapping.get('zeebe:outputParameters')).to.to.be.empty;
      }));


      it('should update - non optional -> optional (new value)', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'input-1-source',
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            value: 'input-2-source',
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'input-1-new-source',
            optional: true,
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            value: 'output-1-new-target',
            optional: true,
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        let ioMapping = findExtension(task, 'zeebe:IoMapping');

        // assume
        expect(ioMapping.get('zeebe:inputParameters')).not.to.be.empty;
        expect(ioMapping.get('zeebe:outputParameters')).not.to.be.empty;

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        ioMapping = findExtension(task, 'zeebe:IoMapping');

        expect(ioMapping.get('zeebe:inputParameters')).to.have.length(1);
        expect(ioMapping.get('zeebe:outputParameters')).to.have.length(1);

        expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Input',
            source: 'input-1-new-source',
            target: 'input-1-target',
          }
        ]);

        expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Output',
            source: 'output-1-source',
            target: 'output-1-new-target'
          }
        ]);
      }));


      it('should update - optional -> optional', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            optional: true,
            value: 'input-1-old-source',
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            optional: true,
            value: 'output-1-old-target',
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            optional: true,
            value: 'input-1-new-source',
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            optional: true,
            value: 'output-1-new-target',
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        // assume
        let ioMapping = findExtension(task, 'zeebe:IoMapping');

        // assume
        expect(ioMapping.get('zeebe:inputParameters')).to.be.not.empty;
        expect(ioMapping.get('zeebe:outputParameters')).to.be.not.empty;

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        ioMapping = findExtension(task, 'zeebe:IoMapping');

        expect(ioMapping.get('zeebe:inputParameters')).to.have.length(1);
        expect(ioMapping.get('zeebe:outputParameters')).to.have.length(1);

        expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Input',
            source: 'input-1-new-source',
            target: 'input-1-target',
          }
        ]);

        expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Output',
            source: 'output-1-source',
            target: 'output-1-new-target'
          }
        ]);
      }));


      it('should keep - optional -> optional (changed)',
        inject(function(elementRegistry, bpmnFactory) {

          // given
          const task = elementRegistry.get('Task_1');

          const oldTemplate = createTemplate([
            {
              optional: true,
              binding: {
                type: 'zeebe:input',
                name: 'input-1-target'
              }
            },
            {
              optional: true,
              binding: {
                type: 'zeebe:output',
                source: 'output-1-source'
              }
            }
          ]);

          const newTemplate = createTemplate([
            {
              optional: true,
              binding: {
                type: 'zeebe:input',
                name: 'input-1-target'
              }
            },
            {
              optional: true,
              binding: {
                type: 'zeebe:output',
                source: 'output-1-source'
              }
            }
          ]);

          changeTemplate('Task_1', oldTemplate);

          let ioMapping = findExtension(task, 'zeebe:IoMapping');

          const input = createInputParameter({
            name: 'input-1-target'
          }, 'input-1-changed-source', bpmnFactory, ioMapping);

          const output = createOutputParameter({
            source: 'output-1-source'
          }, 'output-1-changed-target', bpmnFactory, ioMapping);

          updateBusinessObject('Task_1', ioMapping, {
            inputParameters: [ input ],
            outputParameters: [ output ]
          });

          // when
          changeTemplate(task, newTemplate, oldTemplate);

          // then
          ioMapping = findExtension(task, 'zeebe:IoMapping');

          expect(ioMapping.get('zeebe:inputParameters')).to.have.length(1);
          expect(ioMapping.get('zeebe:outputParameters')).to.have.length(1);

          expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Input',
              source: 'input-1-changed-source',
              target: 'input-1-target',
            }
          ]);

          expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
            {
              $type: 'zeebe:Output',
              source: 'output-1-source',
              target: 'output-1-changed-target'
            }
          ]);
        })
      );


      it('should create - optional -> optional (new value)', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            optional: true,
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            optional: true,
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            optional: true,
            value: 'input-1-new-source',
            binding: {
              type: 'zeebe:input',
              name: 'input-1-target'
            }
          },
          {
            optional: true,
            value: 'output-1-new-target',
            binding: {
              type: 'zeebe:output',
              source: 'output-1-source'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const ioMapping = findExtension(task, 'zeebe:IoMapping');

        expect(ioMapping.get('zeebe:inputParameters')).to.have.length(1);
        expect(ioMapping.get('zeebe:outputParameters')).to.have.length(1);

        expect(ioMapping.get('zeebe:inputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Input',
            source: 'input-1-new-source',
            target: 'input-1-target',
          }
        ]);

        expect(ioMapping.get('zeebe:outputParameters')).to.jsonEqual([
          {
            $type: 'zeebe:Output',
            source: 'output-1-source',
            target: 'output-1-new-target'
          }
        ]);
      }));

    });


    describe('update zeebe:Header', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'header-1-old-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-1-key'
            }
          },
          {
            value: 'header-2-old-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-2-key'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'header-1-new-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-1-key'
            }
          },
          {
            value: 'header-2-new-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-2-key'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        const header = getTaskHeader(task, 'header-1-key');

        updateBusinessObject('Task_1', header, {
          value: 'header-1-changed-value'
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');

        expect(taskHeaders).to.exist;
        expect(taskHeaders.get('zeebe:values')).to.have.length(2);

        expect(taskHeaders.get('zeebe:values')).to.jsonEqual([
          {
            $type: 'zeebe:Header',
            key: 'header-1-key',
            value: 'header-1-changed-value',
          },
          {
            $type: 'zeebe:Header',
            key: 'header-2-key',
            value: 'header-2-new-value',
          }
        ]);
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'header-1-old-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-1-key'
            }
          },
          {
            value: 'header-2-old-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-2-key'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'header-1-new-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-1-key'
            }
          },
          {
            value: 'header-2-new-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-2-key'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');

        expect(taskHeaders).to.exist;
        expect(taskHeaders.get('zeebe:values')).to.have.length(2);

        expect(taskHeaders.get('zeebe:values')).to.jsonEqual([
          {
            $type: 'zeebe:Header',
            key: 'header-1-key',
            value: 'header-1-new-value'
          },
          {
            $type: 'zeebe:Header',
            key: 'header-2-key',
            value: 'header-2-new-value'
          }
        ]);
      }));


      it('complex', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'header-1-old-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-1-key'
            }
          },
          {
            value: 'header-2-old-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-2-key'
            }
          },
          {
            value: 'header-3-old-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-3-key'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'header-1-new-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-1-key'
            }
          },
          {
            value: 'header-2-new-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-2-key'
            }
          },
          {
            value: 'header-4-new-value',
            binding: {
              type: 'zeebe:taskHeader',
              key: 'header-4-key'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        const header1 = getTaskHeader(task, 'header-1-key');

        updateBusinessObject('Task_1', header1, {
          value: 'header-1-changed-value'
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');

        expect(taskHeaders).to.exist;
        expect(taskHeaders.get('zeebe:values')).to.have.length(3);

        // Expect 1st header to not have been overridden because it was changed
        // Expect 2nd header to have been updated
        // Expect 3rd header to have been removed
        // Expect 4th header to have been added
        expect(taskHeaders.get('zeebe:values')).to.jsonEqual([
          {
            $type: 'zeebe:Header',
            key: 'header-1-key',
            value: 'header-1-changed-value'
          },
          {
            $type: 'zeebe:Header',
            key: 'header-2-key',
            value: 'header-2-new-value'
          },
          {
            $type: 'zeebe:Header',
            key: 'header-4-key',
            value: 'header-4-new-value'
          },
        ]);
      }));

    });


    describe('update task type', function() {

      const oldTemplate = require('./task-template-elementType-1.json');
      const newTemplate = require('./task-template-elementType-2.json');

      beforeEach(bootstrap(require('./task.bpmn').default, [ oldTemplate, newTemplate ]));


      it('execute', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');
        task = changeTemplate(task, oldTemplate);

        // when
        task = changeTemplate(task, newTemplate);

        // then
        expectElementTemplate(task, 'element-type-template-new', 1);
        expect(is(task, 'bpmn:ServiceTask')).to.be.true;
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');
        task = changeTemplate(task, oldTemplate);

        // when
        changeTemplate('Task_1', newTemplate);
        commandStack.undo();

        // then
        const currentTask = elementRegistry.get('Task_1');

        expect(currentTask).to.eql(task);
        expectElementTemplate(currentTask, 'element-type-template', 1);
        expect(is(currentTask, 'bpmn:UserTask')).to.be.true;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');
        task = changeTemplate(task, oldTemplate);

        // when
        task = changeTemplate('Task_1', newTemplate);
        commandStack.undo();
        commandStack.redo();

        // then
        const currentTask = elementRegistry.get('Task_1');

        expect(currentTask).to.eql(task);
        expectElementTemplate(currentTask, 'element-type-template-new', 1);
        expect(is(currentTask, 'bpmn:ServiceTask')).to.be.true;
      }));

    });


    describe('update zeebe:Property', function() {

      beforeEach(bootstrap(require('./zeebe-properties.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given
        const serviceTask = elementRegistry.get('ServiceTask_NoProperties');

        const oldTemplate = createTemplate([
          {
            value: 'property-1-old-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          },
          {
            value: 'property-2-old-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-2-name'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'property-1-new-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          },
          {
            value: 'property-2-new-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-2-name'
            }
          }
        ]);

        changeTemplate('ServiceTask_NoProperties', oldTemplate);

        const zeebeProperty = getZeebeProperty(serviceTask, 'property-1-name');

        updateBusinessObject('ServiceTask_NoProperties', zeebeProperty, {
          value: 'property-1-changed-value'
        });

        // when
        changeTemplate(serviceTask, newTemplate, oldTemplate);

        // then
        const zeebeProperties = findExtension(serviceTask, 'zeebe:Properties');

        expect(zeebeProperties).to.exist;
        expect(zeebeProperties.get('zeebe:properties')).to.have.length(2);

        expect(zeebeProperties.get('zeebe:properties')).to.jsonEqual([
          {
            $type: 'zeebe:Property',
            name: 'property-1-name',
            value: 'property-1-changed-value',
          },
          {
            $type: 'zeebe:Property',
            name: 'property-2-name',
            value: 'property-2-new-value',
          }
        ]);
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given
        const serviceTask = elementRegistry.get('ServiceTask_NoProperties');

        const oldTemplate = createTemplate([
          {
            value: 'property-1-old-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          },
          {
            value: 'property-2-old-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-2-name'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'property-1-new-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          },
          {
            value: 'property-2-new-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-2-name'
            }
          }
        ]);

        changeTemplate('ServiceTask_NoProperties', oldTemplate);

        // when
        changeTemplate(serviceTask, newTemplate, oldTemplate);

        // then
        const zeebeProperties = findExtension(serviceTask, 'zeebe:Properties');

        expect(zeebeProperties).to.exist;
        expect(zeebeProperties.get('zeebe:properties')).to.have.length(2);

        expect(zeebeProperties.get('zeebe:properties')).to.jsonEqual([
          {
            $type: 'zeebe:Property',
            name: 'property-1-name',
            value: 'property-1-new-value',
          },
          {
            $type: 'zeebe:Property',
            name: 'property-2-name',
            value: 'property-2-new-value',
          }
        ]);
      }));


      it('complex', inject(function(elementRegistry) {

        // given
        const serviceTask = elementRegistry.get('ServiceTask_NoProperties');

        const oldTemplate = createTemplate([
          {
            value: 'property-1-old-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          },
          {
            value: 'property-2-old-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-2-name'
            }
          },
          {
            value: 'property-3-old-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-3-name'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'property-1-new-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          },
          {
            value: 'property-2-new-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-2-name'
            }
          },
          {
            value: 'property-4-new-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-4-name'
            }
          }
        ]);

        changeTemplate('ServiceTask_NoProperties', oldTemplate);

        const zeebeProperty = getZeebeProperty(serviceTask, 'property-1-name');

        updateBusinessObject('ServiceTask_NoProperties', zeebeProperty, {
          value: 'property-1-changed-value'
        });

        // when
        changeTemplate(serviceTask, newTemplate, oldTemplate);

        // then
        const zeebeProperties = findExtension(serviceTask, 'zeebe:Properties');

        expect(zeebeProperties).to.exist;
        expect(zeebeProperties.get('zeebe:properties')).to.have.length(3);

        // expect 1st zeebe:Property to not have been overridden because it was changed
        // expect 2nd zeebe:Property to have been updated
        // expect 3rd zeebe:Property to have been removed
        // expect 4th zeebe:Property to have been added
        expect(zeebeProperties.get('zeebe:properties')).to.jsonEqual([
          {
            $type: 'zeebe:Property',
            name: 'property-1-name',
            value: 'property-1-changed-value'
          },
          {
            $type: 'zeebe:Property',
            name: 'property-2-name',
            value: 'property-2-new-value'
          },
          {
            $type: 'zeebe:Property',
            name: 'property-4-name',
            value: 'property-4-new-value'
          },
        ]);
      }));

    });


    describe('optional - zeebe:Property', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));


      it('should create - optional -> non optional (value)', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            optional: true,
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'property-1-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        let zeebeProperties = findExtension(task, 'zeebe:Properties');

        // assume
        expect(zeebeProperties.get('zeebe:properties')).to.be.empty;

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        zeebeProperties = findExtension(task, 'zeebe:Properties');

        expect(zeebeProperties).to.exist;
        expect(zeebeProperties.get('zeebe:properties')).to.have.length(1);

        expect(zeebeProperties.get('zeebe:properties')).to.jsonEqual([
          {
            $type: 'zeebe:Property',
            name: 'property-1-name',
            value: 'property-1-value'
          }
        ]);
      }));


      it('should create - optional -> non optional (no value)', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            optional: true,
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        let zeebeProperties = findExtension(task, 'zeebe:Properties');

        // assume
        expect(zeebeProperties.get('zeebe:properties')).to.be.empty;

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        zeebeProperties = findExtension(task, 'zeebe:Properties');

        expect(zeebeProperties).to.exist;
        expect(zeebeProperties.get('zeebe:properties')).to.jsonEqual([
          {
            $type: 'zeebe:Property',
            name: 'property-1-name',
            value: ''
          }
        ]);
      }));


      it('should remove - non optional -> optional (empty value)', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'property-1-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            optional: true,
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        let zeebeProperties = findExtension(task, 'zeebe:Properties');

        // assume
        expect(zeebeProperties.get('zeebe:properties')).not.to.be.empty;

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        zeebeProperties = findExtension(task, 'zeebe:Properties');

        expect(zeebeProperties.get('zeebe:properties')).to.be.empty;
      }));


      it('should keep - non optional -> optional (new value)', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'property-1-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'property-1-new-value',
            optional: true,
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        let zeebeProperties = findExtension(task, 'zeebe:Properties');

        // assume
        expect(zeebeProperties.get('zeebe:properties')).not.to.be.empty;

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        zeebeProperties = findExtension(task, 'zeebe:Properties');

        expect(zeebeProperties.get('zeebe:properties')).to.have.length(1);

        expect(zeebeProperties.get('zeebe:properties')).to.jsonEqual([
          {
            $type: 'zeebe:Property',
            name: 'property-1-name',
            value: 'property-1-new-value'
          }
        ]);
      }));


      it('should update - optional -> optional', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            optional: true,
            value: 'property-1-old-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            optional: true,
            value: 'property-1-new-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        // assume
        let zeebeProperties = findExtension(task, 'zeebe:Properties');

        // assume
        expect(zeebeProperties.get('zeebe:properties')).to.be.not.empty;

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        zeebeProperties = findExtension(task, 'zeebe:Properties');

        expect(zeebeProperties.get('zeebe:properties')).to.have.length(1);

        expect(zeebeProperties.get('zeebe:properties')).to.jsonEqual([
          {
            $type: 'zeebe:Property',
            name: 'property-1-name',
            value: 'property-1-new-value',
          }
        ]);
      }));


      it('should keep - optional -> optional (changed)',
        inject(function(elementRegistry, bpmnFactory) {

          // given
          const task = elementRegistry.get('Task_1');

          const oldTemplate = createTemplate([
            {
              optional: true,
              binding: {
                type: 'zeebe:property',
                name: 'property-1-name'
              }
            }
          ]);

          const newTemplate = createTemplate([
            {
              optional: true,
              binding: {
                type: 'zeebe:property',
                name: 'property-1-name'
              }
            }
          ]);

          changeTemplate('Task_1', oldTemplate);

          const zeebeProperty = createZeebeProperty({
            name: 'property-1-name'
          }, 'property-1-changed-value', bpmnFactory);

          let zeebeProperties = findExtension(task, 'zeebe:Properties');

          updateBusinessObject('Task_1', zeebeProperties, {
            properties: [ zeebeProperty ]
          });

          // when
          changeTemplate(task, newTemplate, oldTemplate);

          // then
          zeebeProperties = findExtension(task, 'zeebe:Properties');

          expect(zeebeProperties.get('zeebe:properties')).to.have.length(1);

          expect(zeebeProperties.get('zeebe:properties')).to.jsonEqual([
            {
              $type: 'zeebe:Property',
              name: 'property-1-name',
              value: 'property-1-changed-value'
            }
          ]);
        })
      );


      it('should create - optional -> optional (new value)', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            optional: true,
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            optional: true,
            value: 'property-1-new-value',
            binding: {
              type: 'zeebe:property',
              name: 'property-1-name'
            }
          }
        ]);

        changeTemplate('Task_1', oldTemplate);

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const zeebeProperties = findExtension(task, 'zeebe:Properties');

        expect(zeebeProperties.get('zeebe:properties')).to.have.length(1);

        expect(zeebeProperties.get('zeebe:properties')).to.jsonEqual([
          {
            $type: 'zeebe:Property',
            name: 'property-1-name',
            value: 'property-1-new-value'
          }
        ]);
      }));

    });


    describe('update zeebe:adHoc', function() {

      beforeEach(bootstrap(require('./ad-hoc.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given
        const subProcess = elementRegistry.get('AdHocSubProcess_1');

        const oldTemplate = createTemplate([
          {
            value: 'oldCollection',
            binding: {
              type: 'zeebe:adHoc',
              property: 'outputCollection'
            }
          },
          {
            value: '={ id: oldValue }',
            feel: 'required',
            binding: {
              type: 'zeebe:adHoc',
              property: 'outputElement'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'newCollection',
            binding: {
              type: 'zeebe:adHoc',
              property: 'outputCollection'
            }
          },
          {
            value: '={ id: newValue }',
            feel: 'required',
            binding: {
              type: 'zeebe:adHoc',
              property: 'outputElement'
            }
          }
        ]);

        changeTemplate('AdHocSubProcess_1', oldTemplate);

        let adHoc = findExtension(subProcess, 'zeebe:AdHoc');

        updateBusinessObject('AdHocSubProcess_1', adHoc, {
          outputCollection: 'manuallyChanged'
        });

        // when
        changeTemplate(subProcess, newTemplate, oldTemplate);

        // then
        adHoc = findExtension(subProcess, 'zeebe:AdHoc');

        expect(adHoc).to.exist;
        expect(adHoc.get('outputCollection')).to.equal('manuallyChanged');
        expect(adHoc.get('outputElement')).to.equal('={ id: newValue }');
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given
        const subProcess = elementRegistry.get('AdHocSubProcess_1');

        const oldTemplate = createTemplate([
          {
            value: 'oldCollection',
            binding: {
              type: 'zeebe:adHoc',
              property: 'outputCollection'
            }
          },
          {
            value: '={ id: oldValue }',
            feel: 'required',
            binding: {
              type: 'zeebe:adHoc',
              property: 'outputElement'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'newCollection',
            binding: {
              type: 'zeebe:adHoc',
              property: 'outputCollection'
            }
          },
          {
            value: '={ id: newValue }',
            binding: {
              type: 'zeebe:adHoc',
              property: 'outputElement'
            }
          }
        ]);

        changeTemplate('AdHocSubProcess_1', oldTemplate);

        // when
        changeTemplate(subProcess, newTemplate, oldTemplate);

        // then
        const adHoc = findExtension(subProcess, 'zeebe:AdHoc');

        expect(adHoc).to.exist;
        expect(adHoc.get('outputCollection')).to.equal('newCollection');
        expect(adHoc.get('outputElement')).to.equal('={ id: newValue }');
      }));


      it('should keep cleared completion condition', inject(function(elementRegistry) {

        // given
        const createCompletionTemplate = value => ({
          ...createTemplate([
            {
              label: 'Completion condition',
              type: 'String',
              value,
              binding: { type: 'property', name: 'completionCondition' }
            }
          ]),
          id: 'completion-template'
        });

        const oldTemplate = createCompletionTemplate('=done'),
              newTemplate = createCompletionTemplate('=finished');

        let subProcess = changeTemplate('AdHocSubProcess_1', oldTemplate);

        updateBusinessObject(subProcess, getBusinessObject(subProcess).get('completionCondition'), { body: '' });

        // when
        subProcess = changeTemplate(subProcess, newTemplate, oldTemplate);

        // then
        expect(getBusinessObject(subProcess).get('completionCondition').get('body')).to.equal('');
      }));

    });


    describe('update zeebe:agentDefinition', function() {

      beforeEach(bootstrap(require('./agent-definition.bpmn').default));

      const newTemplate = require('./agent-definition.json');


      it('execute', inject(function(elementRegistry) {

        // given
        let serviceTask = elementRegistry.get('ServiceTask_1');

        // when
        changeTemplate(serviceTask, newTemplate);

        // then
        serviceTask = elementRegistry.get('ServiceTask_1');
        expectElementTemplate(serviceTask, 'com.camunda.example.AgentDefinition');

        const agentDefinition = findExtension(serviceTask, 'zeebe:AgentDefinition');

        expect(agentDefinition).to.exist;
        expect(agentDefinition).to.have.property('agentType', 'external');
      }));


      it('execute on ad-hoc sub-process', inject(function(elementRegistry) {

        // given
        let subProcess = elementRegistry.get('AdHocSubProcess_1');

        // when
        changeTemplate(subProcess, newTemplate);

        // then
        subProcess = elementRegistry.get('AdHocSubProcess_1');
        expectElementTemplate(subProcess, 'com.camunda.example.AgentDefinition');

        const agentDefinition = findExtension(subProcess, 'zeebe:AgentDefinition');

        expect(agentDefinition).to.exist;
        expect(agentDefinition).to.have.property('agentType', 'external');
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        let serviceTask = elementRegistry.get('ServiceTask_1');

        changeTemplate(serviceTask, newTemplate);

        // when
        commandStack.undo();

        // then
        serviceTask = elementRegistry.get('ServiceTask_1');
        expectNoElementTemplate(serviceTask);

        const agentDefinition = findExtension(serviceTask, 'zeebe:AgentDefinition');

        expect(agentDefinition).not.to.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        let serviceTask = elementRegistry.get('ServiceTask_1');

        changeTemplate(serviceTask, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        serviceTask = elementRegistry.get('ServiceTask_1');
        expectElementTemplate(serviceTask, 'com.camunda.example.AgentDefinition');

        const agentDefinition = findExtension(serviceTask, 'zeebe:AgentDefinition');

        expect(agentDefinition).to.exist;
        expect(agentDefinition).to.have.property('agentType', 'external');
      }));


      it('should not override existing', inject(function(elementRegistry) {

        // given
        const serviceTask = elementRegistry.get('ServiceTask_existing');

        // when
        changeTemplate(serviceTask, newTemplate);

        // then
        expectElementTemplate(serviceTask, 'com.camunda.example.AgentDefinition');

        const agentDefinition = findExtension(serviceTask, 'zeebe:AgentDefinition');

        expect(agentDefinition).to.exist;

        // Should keep the old value, not override with newTemplate's value
        expect(agentDefinition).to.have.property('agentType', 'aiAgentTask');
      }));


      it('should not override existing on ad-hoc sub-process', inject(function(elementRegistry) {

        // given
        const subProcess = elementRegistry.get('AdHocSubProcess_existing');

        // when
        changeTemplate(subProcess, newTemplate);

        // then
        expectElementTemplate(subProcess, 'com.camunda.example.AgentDefinition');

        const agentDefinition = findExtension(subProcess, 'zeebe:AgentDefinition');

        expect(agentDefinition).to.exist;

        // Should keep the old value, not override with newTemplate's value
        expect(agentDefinition).to.have.property('agentType', 'aiAgentSubProcess');
      }));


      it('discards other bindings', inject(function(elementRegistry) {

        // given
        let serviceTask = elementRegistry.get('ServiceTask_1');

        const oldTemplate = createTemplate([
          {
            value: 'oldCollection',
            binding: {
              type: 'zeebe:adHoc',
              property: 'outputCollection'
            }
          }
        ]);

        serviceTask = changeTemplate(serviceTask, oldTemplate);

        // when
        changeTemplate(serviceTask, newTemplate, oldTemplate);

        // then
        expectElementTemplate(serviceTask, 'com.camunda.example.AgentDefinition');

        const agentDefinition = findExtension(serviceTask, 'zeebe:AgentDefinition');
        expect(agentDefinition).to.exist;

        const adHoc = findExtension(serviceTask, 'zeebe:AdHoc');
        expect(adHoc).to.not.exist;
      }));


      it('should remove on template removal', inject(function(elementTemplates, elementRegistry) {

        // given
        let serviceTask = elementRegistry.get('ServiceTask_1');

        changeTemplate(serviceTask, newTemplate);

        // when
        serviceTask = elementTemplates.removeTemplate(serviceTask);

        // then
        const agentDefinition = findExtension(serviceTask, 'zeebe:AgentDefinition');

        expect(agentDefinition).to.not.exist;
      }));


      it('should keep extension element on unlink', inject(function(elementTemplates, elementRegistry) {

        // given
        let serviceTask = elementRegistry.get('ServiceTask_1');

        changeTemplate(serviceTask, newTemplate);

        // when
        serviceTask = elementTemplates.unlinkTemplate(serviceTask);

        // then
        expectNoElementTemplate(serviceTask);

        const agentDefinition = findExtension(serviceTask, 'zeebe:AgentDefinition');

        expect(agentDefinition).to.exist;
        expect(agentDefinition).to.have.property('agentType', 'external');
      }));

    });


    describe('update zeebe:LinkedResource', function() {

      beforeEach(bootstrap(require('./linked-resource.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given
        const serviceTask = elementRegistry.get('noResources');

        const oldTemplate = createTemplate([
          {
            value: 'property-1-old-value',
            binding: {
              type: 'zeebe:linkedResource',
              linkName: 'resource1',
              property: 'resourceId'
            }
          },
          {
            value: 'property-2-old-value',
            binding: {
              type: 'zeebe:linkedResource',
              linkName: 'resource1',
              property: 'resourceType'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'property-1-new-value',
            binding: {
              type: 'zeebe:linkedResource',
              linkName: 'resource1',
              property: 'resourceId'
            }
          },
          {
            value: 'property-2-new-value',
            binding: {
              type: 'zeebe:linkedResource',
              linkName: 'resource1',
              property: 'resourceType'
            }
          }
        ]);

        changeTemplate('noResources', oldTemplate);

        let linkedResource = getLinkedResource(serviceTask, 'resource1');

        updateBusinessObject('noResources', linkedResource, {
          resourceId: 'property-1-changed-value'
        });

        // when
        changeTemplate(serviceTask, newTemplate, oldTemplate);

        // then
        linkedResource = getLinkedResource(serviceTask, 'resource1');

        expect(linkedResource).to.exist;
        expect(linkedResource).to.jsonEqual(
          {
            $type: 'zeebe:LinkedResource',
            linkName: 'resource1',
            resourceId: 'property-1-changed-value',
            resourceType: 'property-2-new-value',
          }
        );
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given
        const serviceTask = elementRegistry.get('noResources');

        const oldTemplate = createTemplate([
          {
            value: 'property-1-old-value',
            binding: {
              type: 'zeebe:linkedResource',
              linkName: 'resource1',
              property: 'resourceId'
            }
          },
          {
            value: 'property-2-old-value',
            binding: {
              type: 'zeebe:linkedResource',
              linkName: 'resource1',
              property: 'resourceType'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'property-1-new-value',
            binding: {
              type: 'zeebe:linkedResource',
              linkName: 'resource1',
              property: 'resourceId'
            }
          },
          {
            value: 'property-2-new-value',
            binding: {
              type: 'zeebe:linkedResource',
              linkName: 'resource1',
              property: 'resourceType'
            }
          }
        ]);

        changeTemplate(serviceTask, oldTemplate);

        // when
        changeTemplate(serviceTask, newTemplate, oldTemplate);

        // then
        const linkedResource = getLinkedResource(serviceTask, 'resource1');

        expect(linkedResource).to.exist;
        expect(linkedResource).to.jsonEqual(
          {
            $type: 'zeebe:LinkedResource',
            linkName: 'resource1',
            resourceId: 'property-1-new-value',
            resourceType: 'property-2-new-value',
          }
        );
      }));


      it('complex', inject(function(elementRegistry) {

        // given
        const serviceTask = elementRegistry.get('noResources');

        const oldTemplate = createTemplate([
          {
            value: 'unrelated',
            binding: {
              type: 'zeebe:taskDefinition',
              property: 'type'
            }
          },
          {
            value: 'old-value',
            binding: {
              type: 'zeebe:linkedResource',
              linkName: 'changed-resource',
              property: 'resourceId'
            }
          },
          {
            value: 'removed-property',
            binding: {
              type: 'zeebe:linkedResource',
              linkName: 'changed-resource',
              property: 'resourceType'
            }
          },
          {
            value: 'removed-resource',
            binding: {
              type: 'zeebe:linkedResource',
              linkName: 'removed-resource',
              property: 'resourceType'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'unrelated',
            binding: {
              type: 'zeebe:taskDefinition',
              property: 'type'
            }
          },
          {
            value: 'new-value',
            binding: {
              type: 'zeebe:linkedResource',
              linkName: 'changed-resource',
              property: 'resourceId'
            }
          }
        ]);

        changeTemplate(serviceTask, oldTemplate);

        // when
        changeTemplate(serviceTask, newTemplate, oldTemplate);

        // then
        const linkedResources = findExtension(serviceTask, 'zeebe:LinkedResources');

        expect(linkedResources).to.exist;
        expect(linkedResources.get('values')).to.have.length(1);

        const linkedResource = getLinkedResource(serviceTask, 'changed-resource');

        expect(linkedResource).to.exist;
        expect(linkedResource).to.jsonEqual(
          {
            $type: 'zeebe:LinkedResource',
            linkName: 'changed-resource',
            resourceId: 'new-value',
          }
        );

        // does not update unrelated properties
        const taskDefinition = findExtension(serviceTask, 'zeebe:TaskDefinition');

        expect(taskDefinition).to.exist;
        expect(taskDefinition.get('type')).to.eql('unrelated');
      }));

    });


    describe('update bpmn:Message', function() {

      beforeEach(bootstrap(require('./event.bpmn').default));


      it('should update zeebe:modelerTemplate', inject(function(elementRegistry) {

        // given
        const oldTemplate = require('./event-template-1.json'),
              newTemplate = { ...oldTemplate, id: 'newId' };
        let event = elementRegistry.get('Event_3');

        // when
        event = changeTemplate(event, newTemplate, oldTemplate);

        // then
        expectElementTemplate(event, newTemplate.id, 1);

        const message = findMessage(getBusinessObject(event));
        expect(message).to.exist;
        expect(message.get('zeebe:modelerTemplate')).to.eql(newTemplate.id);
      }));

    });


    describe('update zeebe:CalledDecision', function() {

      beforeEach(bootstrap(require('./business-rule-tasks.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given a user applies a template and updates a property
        let task = elementRegistry.get('withoutImplementation');

        const oldTemplate = createTemplate([
          {
            value: 'aDecisionID-old',
            binding: {
              type: 'zeebe:calledDecision',
              property: 'decisionId'
            }
          },
          {
            value: 'aResultVariable-old',
            binding: {
              type: 'zeebe:calledDecision',
              property: 'resultVariable'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'aDecisionID-new',
            binding: {
              type: 'zeebe:calledDecision',
              property: 'decisionId'
            }
          },
          {
            value: 'aResultVariable-new',
            binding: {
              type: 'zeebe:calledDecision',
              property: 'resultVariable'
            }
          }
        ]);

        changeTemplate(task, oldTemplate);

        task = elementRegistry.get('withoutImplementation');
        let calledDecision = findExtension(task, 'zeebe:CalledDecision');

        updateBusinessObject('withoutImplementation', calledDecision, {
          resultVariable: 'aResultVariable-changed'
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        calledDecision = findExtension(task, 'zeebe:CalledDecision');

        expect(calledDecision).to.exist;
        expect(calledDecision.get('decisionId')).to.equal('aDecisionID-new');
        expect(calledDecision.get('resultVariable')).to.equal('aResultVariable-changed');
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('withoutImplementation');

        const oldTemplate = createTemplate([
          {
            value: 'aDecisionID-old',
            binding: {
              type: 'zeebe:calledDecision',
              property: 'decisionId'
            }
          },
          {
            value: 'aResultVariable-old',
            binding: {
              type: 'zeebe:calledDecision',
              property: 'resultVariable'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'aDecisionID-new',
            binding: {
              type: 'zeebe:calledDecision',
              property: 'decisionId'
            }
          },
          {
            value: 'aResultVariable-new',
            binding: {
              type: 'zeebe:calledDecision',
              property: 'resultVariable'
            }
          }
        ]);

        changeTemplate(task, oldTemplate);

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const calledDecision = findExtension(task, 'zeebe:CalledDecision');

        expect(calledDecision).to.exist;
        expect(calledDecision.get('decisionId')).to.equal('aDecisionID-new');
        expect(calledDecision.get('resultVariable')).to.equal('aResultVariable-new');
      }));

    });


    describe('update zeebe:script', function() {

      beforeEach(bootstrap(require('./task.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given a user applies a template and updates a property
        let task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'aResultVariable-old',
            binding: {
              type: 'zeebe:script',
              property: 'resultVariable'
            }
          },
          {
            value: '= get value({oldVal: 123}, "oldVal")',
            binding: {
              type: 'zeebe:script',
              property: 'expression'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'aResultVariable-new',
            binding: {
              type: 'zeebe:script',
              property: 'resultVariable'
            }
          },
          {
            value: '= get value({newVal: 123}, "newVal")',
            binding: {
              type: 'zeebe:script',
              property: 'expression'
            }
          }
        ]);

        task = changeTemplate(task, oldTemplate);

        let script = findExtension(task, 'zeebe:Script');

        updateBusinessObject('Task_1', script, {
          resultVariable: 'aResultVariable-changed'
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        script = findExtension(task, 'zeebe:Script');

        expect(script).to.exist;
        expect(script.get('expression')).to.equal('= get value({newVal: 123}, "newVal")');
        expect(script.get('resultVariable')).to.equal('aResultVariable-changed');
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        const oldTemplate = createTemplate([
          {
            value: 'aResultVariable-old',
            binding: {
              type: 'zeebe:script',
              property: 'resultVariable'
            }
          },
          {
            value: '= get value({oldVal: 123}, "oldVal")',
            binding: {
              type: 'zeebe:script',
              property: 'expression'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'aResultVariable-new',
            binding: {
              type: 'zeebe:script',
              property: 'resultVariable'
            }
          },
          {
            value: '= get value({newVal: 123}, "newVal")',
            binding: {
              type: 'zeebe:script',
              property: 'expression'
            }
          }
        ]);

        task = changeTemplate(task, oldTemplate);

        // when
        task = changeTemplate(task, newTemplate, oldTemplate);

        // then
        const script = findExtension(task, 'zeebe:Script');

        expect(script).to.exist;
        expect(script.get('expression')).to.equal('= get value({newVal: 123}, "newVal")');
        expect(script.get('resultVariable')).to.equal('aResultVariable-new');
      }));


      it('discards `taskDefinition`', inject(function(elementRegistry) {

        // given
        let task = elementRegistry.get('Task_1');

        const oldTemplate = require('./script-task-task-definition.json');
        const newTemplate = require('./script-task.json');

        task = changeTemplate(task, oldTemplate);

        // when
        task = changeTemplate(task, newTemplate, oldTemplate);

        // then
        expectElementTemplate(task, 'script-task-1');

        const script = findExtension(task, 'zeebe:Script');

        expect(script).to.exist;

        const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

        expect(taskDefinition).to.not.exist;

        const taskHeaders = findExtension(task, 'zeebe:TaskHeaders');

        expect(taskHeaders).to.not.exist;
      }));

    });


    describe('update zeebe:FormDefinition', function() {

      beforeEach(bootstrap(require('./form-definition.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given a user applies a template and updates a property
        let task = elementRegistry.get('Camunda_user_Task_no_implementation');

        const oldTemplate = createTemplate([
          {
            value: 'anExternalFormReference-old',
            binding: {
              type: 'zeebe:formDefinition',
              property: 'externalReference'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'anExternalFormReference-new',
            binding: {
              type: 'zeebe:formDefinition',
              property: 'externalReference'
            }
          }
        ]);

        changeTemplate(task, oldTemplate);

        task = elementRegistry.get('Camunda_user_Task_no_implementation');
        let formDefinition = findExtension(task, 'zeebe:FormDefinition');

        updateBusinessObject('Camunda_user_Task_no_implementation', formDefinition, {
          externalReference: 'anExternalFormReference-changed'
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        formDefinition = findExtension(task, 'zeebe:FormDefinition');

        expect(formDefinition).to.exist;
        expect(formDefinition.get('externalReference')).to.equal('anExternalFormReference-changed');
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given a user applies a template and does not update a property
        let task = elementRegistry.get('Camunda_user_Task_no_implementation');

        const oldTemplate = createTemplate([
          {
            value: 'anExternalFormReference-old',
            binding: {
              type: 'zeebe:formDefinition',
              property: 'externalReference'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'anExternalFormReference-new',
            binding: {
              type: 'zeebe:formDefinition',
              property: 'externalReference'
            }
          }
        ]);

        changeTemplate(task, oldTemplate);

        task = elementRegistry.get('Camunda_user_Task_no_implementation');

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const formDefinition = findExtension(task, 'zeebe:FormDefinition');

        expect(formDefinition).to.exist;
        expect(formDefinition.get('externalReference')).to.equal('anExternalFormReference-new');

      }));

    });


    describe('update zeebe:AssignmentDefinition', function() {

      beforeEach(bootstrap(require('./assignment-definition.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given a user applies a template and updates a property
        let task = elementRegistry.get('UserTask_1');

        const oldTemplate = createTemplate([
          {
            value: 'anAssignee-old',
            binding: {
              type: 'zeebe:assignmentDefinition',
              property: 'assignee'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'anAssignee-new',
            binding: {
              type: 'zeebe:assignmentDefinition',
              property: 'assignee'
            }
          }
        ]);

        changeTemplate(task, oldTemplate);

        task = elementRegistry.get('UserTask_1');
        let assignmentDefinition = findExtension(task, 'zeebe:AssignmentDefinition');

        updateBusinessObject('UserTask_1', assignmentDefinition, {
          assignee: 'anAssignee-changed'
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        assignmentDefinition = findExtension(task, 'zeebe:AssignmentDefinition');

        expect(assignmentDefinition).to.exist;
        expect(assignmentDefinition.get('assignee')).to.equal('anAssignee-changed');
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given a user applies a template and does not update a property
        let task = elementRegistry.get('UserTask_1');

        const oldTemplate = createTemplate([
          {
            value: 'anAssignee-old',
            binding: {
              type: 'zeebe:assignmentDefinition',
              property: 'assignee'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'anAssignee-new',
            binding: {
              type: 'zeebe:assignmentDefinition',
              property: 'assignee'
            }
          }
        ]);

        changeTemplate(task, oldTemplate);

        task = elementRegistry.get('UserTask_1');

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const assignmentDefinition = findExtension(task, 'zeebe:AssignmentDefinition');

        expect(assignmentDefinition).to.exist;
        expect(assignmentDefinition.get('assignee')).to.equal('anAssignee-new');
      }));

    });


    describe('update zeebe:PriorityDefinition', function() {

      beforeEach(bootstrap(require('./priority-definition.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given a user applies a template and updates a property
        let task = elementRegistry.get('UserTask_1');

        const oldTemplate = createTemplate([
          {
            value: 5,
            binding: {
              type: 'zeebe:priorityDefinition',
              property: 'priority'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 10,
            binding: {
              type: 'zeebe:priorityDefinition',
              property: 'priority'
            }
          }
        ]);

        changeTemplate(task, oldTemplate);

        task = elementRegistry.get('UserTask_1');
        let priorityDefinition = findExtension(task, 'zeebe:PriorityDefinition');

        updateBusinessObject('UserTask_1', priorityDefinition, {
          priority: 7
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        priorityDefinition = findExtension(task, 'zeebe:PriorityDefinition');

        expect(priorityDefinition).to.exist;
        expect(priorityDefinition.get('priority')).to.equal(7);
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given a user applies a template and does not update a property
        let task = elementRegistry.get('UserTask_1');

        const oldTemplate = createTemplate([
          {
            value: 5,
            binding: {
              type: 'zeebe:priorityDefinition',
              property: 'priority'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 10,
            binding: {
              type: 'zeebe:priorityDefinition',
              property: 'priority'
            }
          }
        ]);

        changeTemplate(task, oldTemplate);

        task = elementRegistry.get('UserTask_1');

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const priorityDefinition = findExtension(task, 'zeebe:PriorityDefinition');

        expect(priorityDefinition).to.exist;
        expect(priorityDefinition.get('priority')).to.equal(10);
      }));

    });


    describe('update zeebe:JobPriorityDefinition', function() {

      beforeEach(bootstrap(require('./job-priority-definition.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given a user applies a template and updates a property
        let task = elementRegistry.get('ServiceTask_1');

        const oldTemplate = createTemplate([
          {
            value: 5,
            binding: {
              type: 'zeebe:jobPriorityDefinition',
              property: 'priority'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 10,
            binding: {
              type: 'zeebe:jobPriorityDefinition',
              property: 'priority'
            }
          }
        ]);

        changeTemplate(task, oldTemplate);

        task = elementRegistry.get('ServiceTask_1');
        let jobPriorityDefinition = findExtension(task, 'zeebe:JobPriorityDefinition');

        updateBusinessObject('ServiceTask_1', jobPriorityDefinition, {
          priority: 7
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        jobPriorityDefinition = findExtension(task, 'zeebe:JobPriorityDefinition');

        expect(jobPriorityDefinition).to.exist;
        expect(jobPriorityDefinition.get('priority')).to.equal(7);
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given a user applies a template and does not update a property
        let task = elementRegistry.get('ServiceTask_1');

        const oldTemplate = createTemplate([
          {
            value: 5,
            binding: {
              type: 'zeebe:jobPriorityDefinition',
              property: 'priority'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 10,
            binding: {
              type: 'zeebe:jobPriorityDefinition',
              property: 'priority'
            }
          }
        ]);

        changeTemplate(task, oldTemplate);

        task = elementRegistry.get('ServiceTask_1');

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const jobPriorityDefinition = findExtension(task, 'zeebe:JobPriorityDefinition');

        expect(jobPriorityDefinition).to.exist;
        expect(jobPriorityDefinition.get('priority')).to.equal(10);
      }));

    });


    describe('update zeebe:TaskSchedule', function() {

      beforeEach(bootstrap(require('./task-schedule.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given a user applies a template and updates a property
        let task = elementRegistry.get('UserTask_1');

        const oldTemplate = createTemplate([
          {
            value: '2023-02-01T12:00:00Z',
            binding: {
              type: 'zeebe:taskSchedule',
              property: 'dueDate'
            }
          },
          {
            value: '2023-02-05T12:00:00Z',
            binding: {
              type: 'zeebe:taskSchedule',
              property: 'followUpDate'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: '3023-03-01T12:00:00Z',
            binding: {
              type: 'zeebe:taskSchedule',
              property: 'dueDate'
            }
          },
          {
            value: '3023-03-05T12:00:00Z',
            binding: {
              type: 'zeebe:taskSchedule',
              property: 'followUpDate'
            }
          }
        ]);

        changeTemplate(task, oldTemplate);

        task = elementRegistry.get('UserTask_1');
        let taskSchedule = findExtension(task, 'zeebe:TaskSchedule');

        updateBusinessObject('UserTask_1', taskSchedule, {
          dueDate: '4023-02-15T12:00:00Z'
        });

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        taskSchedule = findExtension(task, 'zeebe:TaskSchedule');

        expect(taskSchedule).to.exist;
        expect(taskSchedule.get('dueDate')).to.equal('4023-02-15T12:00:00Z');
        expect(taskSchedule.get('followUpDate')).to.equal('3023-03-05T12:00:00Z');
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given a user applies a template and does not update a property
        let task = elementRegistry.get('UserTask_1');

        const oldTemplate = createTemplate([
          {
            value: '2023-02-01T12:00:00Z',
            binding: {
              type: 'zeebe:taskSchedule',
              property: 'dueDate'
            }
          },
          {
            value: '2023-02-05T12:00:00Z',
            binding: {
              type: 'zeebe:taskSchedule',
              property: 'followUpDate'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: '3023-03-01T12:00:00Z',
            binding: {
              type: 'zeebe:taskSchedule',
              property: 'dueDate'
            }
          },
          {
            value: '3023-03-05T12:00:00Z',
            binding: {
              type: 'zeebe:taskSchedule',
              property: 'followUpDate'
            }
          }
        ]);

        changeTemplate(task, oldTemplate);

        task = elementRegistry.get('UserTask_1');

        // when
        changeTemplate(task, newTemplate, oldTemplate);

        // then
        const taskSchedule = findExtension(task, 'zeebe:TaskSchedule');

        expect(taskSchedule).to.exist;
        expect(taskSchedule.get('dueDate')).to.equal('3023-03-01T12:00:00Z');
        expect(taskSchedule.get('followUpDate')).to.equal('3023-03-05T12:00:00Z');
      }));

    });


    describe('update bpmn:TimerEventDefinition#property', function() {

      beforeEach(bootstrap(require('./timer-event.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given
        const event = elementRegistry.get('TimerCatchEvent_1');

        const oldTemplate = createTemplate([
          {
            value: 'PT30M',
            binding: {
              type: 'bpmn:TimerEventDefinition#property',
              name: 'timeDuration'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'PT2H',
            binding: {
              type: 'bpmn:TimerEventDefinition#property',
              name: 'timeDuration'
            }
          }
        ]);

        changeTemplate('TimerCatchEvent_1', oldTemplate);

        const timerEventDefinition = findTimerEventDefinition(event);
        const timeDuration = timerEventDefinition.get('timeDuration');

        updateBusinessObject('TimerCatchEvent_1', timeDuration, {
          body: 'PT45M'
        });

        // when
        changeTemplate(event, newTemplate, oldTemplate);

        // then
        const updatedTimerEventDefinition = findTimerEventDefinition(event);
        const updatedTimeDuration = updatedTimerEventDefinition.get('timeDuration');

        expect(updatedTimeDuration).to.exist;
        expect(updatedTimeDuration.get('body')).to.equal('PT45M');
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given
        const event = elementRegistry.get('TimerCatchEvent_1');

        const oldTemplate = createTemplate([
          {
            value: 'PT30M',
            binding: {
              type: 'bpmn:TimerEventDefinition#property',
              name: 'timeDuration'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'PT2H',
            binding: {
              type: 'bpmn:TimerEventDefinition#property',
              name: 'timeDuration'
            }
          }
        ]);

        changeTemplate('TimerCatchEvent_1', oldTemplate);

        // when
        changeTemplate(event, newTemplate, oldTemplate);

        // then
        const timerEventDefinition = findTimerEventDefinition(event);
        const timeDuration = timerEventDefinition.get('timeDuration');

        expect(timeDuration).to.exist;
        expect(timeDuration.get('body')).to.equal('PT2H');
      }));


      it('change timer definition type', inject(function(elementRegistry) {

        // given
        const event = elementRegistry.get('TimerCatchEvent_1');

        const oldTemplate = createTemplate([
          {
            value: '2024-12-24T18:00:00Z',
            binding: {
              type: 'bpmn:TimerEventDefinition#property',
              name: 'timeDate'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'PT1H',
            binding: {
              type: 'bpmn:TimerEventDefinition#property',
              name: 'timeDuration'
            }
          }
        ]);

        changeTemplate('TimerCatchEvent_1', oldTemplate);

        const timerEventDefinition = findTimerEventDefinition(event);

        expect(timerEventDefinition.get('timeDate')).to.exist;
        expect(timerEventDefinition.get('timeDate').get('body')).to.equal('2024-12-24T18:00:00Z');

        // when
        changeTemplate(event, newTemplate, oldTemplate);

        // then
        const updatedTimerEventDefinition = findTimerEventDefinition(event);

        expect(updatedTimerEventDefinition.get('timeDate')).not.to.exist;
        expect(updatedTimerEventDefinition.get('timeDuration')).to.exist;
        expect(updatedTimerEventDefinition.get('timeDuration').get('body')).to.equal('PT1H');
      }));


      it('property cleared', inject(function(elementRegistry) {

        // given
        const event = elementRegistry.get('TimerCatchEvent_1');

        const oldTemplate = createTemplate([
          {
            type: 'String',
            value: 'PT30M',
            binding: {
              type: 'bpmn:TimerEventDefinition#property',
              name: 'timeDuration'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            type: 'String',
            value: 'PT2H',
            binding: {
              type: 'bpmn:TimerEventDefinition#property',
              name: 'timeDuration'
            }
          }
        ]);

        changeTemplate('TimerCatchEvent_1', oldTemplate);

        const timeDuration = findTimerEventDefinition(event).get('timeDuration');

        updateBusinessObject('TimerCatchEvent_1', timeDuration, {
          body: ''
        });

        // when
        changeTemplate(event, newTemplate, oldTemplate);

        // then
        const updatedTimeDuration = findTimerEventDefinition(event).get('timeDuration');

        expect(updatedTimeDuration).to.exist;
        expect(updatedTimeDuration.get('body')).to.equal('');
      }));

    });


    describe('update bpmn:ConditionalEventDefinition#property', function() {

      beforeEach(bootstrap(require('./conditional-event.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given
        const event = elementRegistry.get('ConditionalEvent_1');

        const oldTemplate = createTemplate([
          {
            value: '=oldCondition',
            binding: {
              type: 'bpmn:ConditionalEventDefinition#property',
              name: 'condition'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: '=newCondition',
            binding: {
              type: 'bpmn:ConditionalEventDefinition#property',
              name: 'condition'
            }
          }
        ]);

        changeTemplate('ConditionalEvent_1', oldTemplate);

        const conditionalEventDefinition = findConditionalEventDefinition(event);
        const condition = conditionalEventDefinition.get('condition');

        updateBusinessObject('ConditionalEvent_1', condition, {
          body: '=userModifiedCondition'
        });

        // when
        changeTemplate(event, newTemplate, oldTemplate);

        // then
        const updatedConditionalEventDefinition = findConditionalEventDefinition(event);
        const updatedCondition = updatedConditionalEventDefinition.get('condition');

        expect(updatedCondition).to.exist;
        expect(updatedCondition.get('body')).to.equal('=userModifiedCondition');
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given
        const event = elementRegistry.get('ConditionalEvent_1');

        const oldTemplate = createTemplate([
          {
            value: '=oldCondition',
            binding: {
              type: 'bpmn:ConditionalEventDefinition#property',
              name: 'condition'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: '=newCondition',
            binding: {
              type: 'bpmn:ConditionalEventDefinition#property',
              name: 'condition'
            }
          }
        ]);

        changeTemplate('ConditionalEvent_1', oldTemplate);

        // when
        changeTemplate(event, newTemplate, oldTemplate);

        // then
        const conditionalEventDefinition = findConditionalEventDefinition(event);
        const condition = conditionalEventDefinition.get('condition');

        expect(condition).to.exist;
        expect(condition.get('body')).to.equal('=newCondition');
      }));

    });


    describe('update bpmn:ConditionalEventDefinition#zeebe:conditionalFilter#property', function() {

      beforeEach(bootstrap(require('./conditional-event.bpmn').default));


      it('property changed', inject(function(elementRegistry) {

        // given
        const event = elementRegistry.get('ConditionalEvent_1');

        const oldTemplate = createTemplate([
          {
            value: 'create',
            binding: {
              type: 'bpmn:ConditionalEventDefinition#zeebe:conditionalFilter#property',
              name: 'variableEvents'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'update',
            binding: {
              type: 'bpmn:ConditionalEventDefinition#zeebe:conditionalFilter#property',
              name: 'variableEvents'
            }
          }
        ]);

        changeTemplate('ConditionalEvent_1', oldTemplate);

        const conditionalEventDefinition = findConditionalEventDefinition(event);
        const conditionalFilter = conditionalEventDefinition.get('extensionElements').get('values').find(
          ext => is(ext, 'zeebe:ConditionalFilter')
        );

        updateBusinessObject('ConditionalEvent_1', conditionalFilter, {
          variableEvents: 'create,update'
        });

        // when
        changeTemplate(event, newTemplate, oldTemplate);

        // then
        const updatedConditionalEventDefinition = findConditionalEventDefinition(event);
        const updatedConditionalFilter = updatedConditionalEventDefinition.get('extensionElements').get('values').find(
          ext => is(ext, 'zeebe:ConditionalFilter')
        );

        expect(updatedConditionalFilter).to.exist;
        expect(updatedConditionalFilter.get('variableEvents')).to.equal('create,update');
      }));


      it('property unchanged', inject(function(elementRegistry) {

        // given
        const event = elementRegistry.get('ConditionalEvent_1');

        const oldTemplate = createTemplate([
          {
            value: 'create',
            binding: {
              type: 'bpmn:ConditionalEventDefinition#zeebe:conditionalFilter#property',
              name: 'variableEvents'
            }
          }
        ]);

        const newTemplate = createTemplate([
          {
            value: 'update',
            binding: {
              type: 'bpmn:ConditionalEventDefinition#zeebe:conditionalFilter#property',
              name: 'variableEvents'
            }
          }
        ]);

        changeTemplate(event, oldTemplate);

        // when
        changeTemplate(event, newTemplate, oldTemplate);

        // then
        const conditionalEventDefinition = findConditionalEventDefinition(event);
        const conditionalFilter = conditionalEventDefinition.get('extensionElements').get('values').find(
          ext => is(ext, 'zeebe:ConditionalFilter')
        );

        expect(conditionalFilter).to.exist;
        expect(conditionalFilter.get('variableEvents')).to.equal('update');
      }));

    });


    describe('conditions', function() {

      beforeEach(bootstrap(require('../fixtures/condition.bpmn').default));

      const updateTemplates = require('../fixtures/condition-update.json');
      const dependentDropdownsTemplate = require('../behavior/ConditionalBehavior.dependent-dropdowns.json');


      it('should keep property value when condition property is still active', inject(function(modeling) {

        // given
        const element = changeTemplate('Task_1', updateTemplates[0]);

        modeling.updateProperties(element, {
          name: 'foo'
        });

        const businessObject = getBusinessObject(element);

        // assume
        expect(businessObject.get('customProperty')).to.exist;
        expect(businessObject.get('customProperty')).to.eql('defaultValue');


        // when
        modeling.updateProperties(element, {
          customProperty: 'customValue'
        });

        // assume
        expect(businessObject.get('customProperty')).to.eql('customValue');

        // when
        changeTemplate(element, updateTemplates[1], updateTemplates[0]);

        // then
        expect(businessObject.get('customProperty')).to.eql('customValue');

      }));


      describe('should preserve valid <dropdown> values', function() {

        it('when upgrading template', inject(
          function(modeling) {

            // given
            const newTemplate = {
              ...dependentDropdownsTemplate,
              version: 2
            };

            const element = changeTemplate('ServiceTask_1', dependentDropdownsTemplate);
            const businessObject = getBusinessObject(element);

            modeling.updateModdleProperties(element, businessObject, {
              root: 'Root B',
              sub: '/B/2'
            });

            // assume
            expect(businessObject.get('root')).to.eql('Root B');
            expect(businessObject.get('sub')).to.eql('/B/2');

            // when
            const updatedElement = changeTemplate(element, newTemplate, dependentDropdownsTemplate);
            const updatedBusinessObject = getBusinessObject(updatedElement);

            // then
            expect(updatedBusinessObject.get('root')).to.eql('Root B');
            expect(updatedBusinessObject.get('sub')).to.eql('/B/2');
          }
        ));


        it('when changing template', inject(
          function(modeling) {

            // given
            const newTemplate = {
              ...dependentDropdownsTemplate,
              id: dependentDropdownsTemplate.id + '::v2'
            };

            const element = changeTemplate('ServiceTask_1', dependentDropdownsTemplate);
            const businessObject = getBusinessObject(element);

            modeling.updateModdleProperties(element, businessObject, {
              root: 'Root B',
              sub: '/B/2'
            });

            // assume
            expect(businessObject.get('root')).to.eql('Root B');
            expect(businessObject.get('sub')).to.eql('/B/2');

            // when
            const updatedElement = changeTemplate(element, newTemplate, dependentDropdownsTemplate);
            const updatedBusinessObject = getBusinessObject(updatedElement);

            // then
            expect(updatedBusinessObject.get('root')).to.eql('Root B');
            expect(updatedBusinessObject.get('sub')).to.eql('/B/2');
          }
        ));

      });


      it('should keep input guarded by cleared value', inject(function(elementRegistry, modeling, templateElementFactory) {

        // given
        const timeout = { type: 'zeebe:input', name: 'timeout' };

        const createTimeoutTemplate = value => ({
          ...createTemplate([
            { id: 'timeout', label: 'Timeout', type: 'Number', value, binding: timeout },
            {
              label: 'Fallback',
              type: 'String',
              binding: { type: 'zeebe:input', name: 'fallback' },
              condition: { property: 'timeout', isEmpty: true }
            }
          ]),
          id: 'timeout-template',
          appliesTo: [ 'bpmn:Task' ]
        });

        const oldTemplate = createTimeoutTemplate(),
              newTemplate = createTimeoutTemplate(30);

        let task = modeling.createShape(
          templateElementFactory.create(oldTemplate),
          { x: 500, y: 300 },
          elementRegistry.get('Process_1')
        );

        updateBusinessObject(task, getInputParameter(task, 'timeout'), { source: '' });
        updateBusinessObject(task, getInputParameter(task, 'fallback'), { source: 'fallback' });

        // when
        task = changeTemplate(task, newTemplate, oldTemplate);

        // then
        expect(getInputParameter(task, 'timeout').get('source')).to.equal('');
        expect(getInputParameter(task, 'fallback').get('source')).to.equal('fallback');
      }));


      it('should keep property guarded by Boolean fixed in another mode', inject(function(elementRegistry) {

        // given
        // cf. inbound connectors deduplicating by an ID when the manual flag is set
        const manualFlag = { type: 'zeebe:property', name: 'deduplicationModeManualFlag' };

        const template = {
          ...createTemplate([
            {
              id: 'deduplication',
              label: 'Deduplication',
              type: 'Dropdown',
              value: 'manual',
              choices: [ { name: 'By ID', value: 'manual' }, { name: 'Configurable', value: 'configurable' } ],
              binding: { type: 'zeebe:property', name: 'deduplication' }
            },
            { type: 'Hidden', value: 'true', binding: manualFlag, condition: { property: 'deduplication', equals: 'manual' } },
            {
              id: 'deduplicationModeManualFlag',
              label: 'Manual mode',
              type: 'Boolean',
              value: false,
              binding: manualFlag,
              condition: { property: 'deduplication', equals: 'configurable' }
            },
            {
              label: 'Deduplication ID',
              type: 'String',
              value: 'default-id',
              binding: { type: 'zeebe:property', name: 'deduplicationId' },
              condition: { property: 'deduplicationModeManualFlag', equals: true }
            }
          ]),
          id: 'inbound-template'
        };

        let task = changeTemplate('Task_1', template);

        updateBusinessObject(task, getZeebeProperty(task, 'deduplicationId'), { value: 'order-events' });

        // when
        task = changeTemplate(task, template, template);

        // then
        expect(getZeebeProperty(task, 'deduplicationId').get('value')).to.equal('order-events');
      }));

    });

  });


  describe('change template (no new template specified)', function() {

    describe('should not remove properties', function() {

      beforeEach(bootstrap(require('./task-template.bpmn').default));


      it('execute', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        // when
        changeTemplate(task, null);

        // then
        expectNoElementTemplate(task);

        expect(findExtension(task, 'zeebe:TaskDefinition')).to.exist;
        expect(findExtension(task, 'zeebe:IoMapping')).to.exist;
        expect(findExtension(task, 'zeebe:TaskHeaders')).to.exist;
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        changeTemplate(task, null);

        // when
        commandStack.undo();

        // then
        expectElementTemplate(task, 'task-template', 1);
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        changeTemplate(task, null);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        expectNoElementTemplate(task);

        expect(findExtension(task, 'zeebe:TaskDefinition')).to.exist;
        expect(findExtension(task, 'zeebe:IoMapping')).to.exist;
        expect(findExtension(task, 'zeebe:TaskHeaders')).to.exist;
      }));

    });


    describe('should remove template icon', function() {

      beforeEach(bootstrap(require('./icon-template.bpmn').default));


      it('execute', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        // assume
        expect(getBusinessObject(task).get('zeebe:modelerTemplateIcon')).to.exist;

        // when
        changeTemplate(task, null);

        // then
        expectNoElementTemplate(task);

        expect(getBusinessObject(task).get('zeebe:modelerTemplateIcon')).not.to.exist;
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        changeTemplate(task, null);

        // when
        commandStack.undo();

        // then
        expectElementTemplate(task, 'icon-template', 1);
        expect(getBusinessObject(task).get('zeebe:modelerTemplateIcon')).to.exist;
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        changeTemplate(task, null);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        expectNoElementTemplate(task);

        expect(getBusinessObject(task).get('zeebe:modelerTemplateIcon')).not.to.exist;
      }));

    });


    describe('conditions', function() {

      beforeEach(bootstrap(require('../fixtures/condition.bpmn').default));


      it('should apply template, not adding conditional properties', inject(function(elementRegistry) {

        // given
        const newTemplate = require('../fixtures/condition.json');

        const task = elementRegistry.get('Task_1');

        // when
        changeTemplate(task, newTemplate);

        const businessObject = getBusinessObject(task);

        // then
        // expect properties
        expect(businessObject.get('customProperty')).to.be.undefined;

        // expect ioMapping
        const ioMapping = findExtension(businessObject, 'zeebe:IoMapping');
        expect(ioMapping).to.be.undefined;

        // expect taskHeaders
        const taskHeaders = findExtension(businessObject, 'zeebe:TaskHeaders');
        expect(taskHeaders).to.be.undefined;

        // expect taskDefinition
        const taskDefinition = findExtension(businessObject, 'zeebe:TaskDefinition');
        expect(taskDefinition).to.be.undefined;
      }));


      it('should apply template, adding conditional properties', inject(function(elementRegistry) {

        // given
        const newTemplate = require('../fixtures/condition.json');

        const task = elementRegistry.get('Task_3');

        // when
        changeTemplate(task, newTemplate);

        const businessObject = getBusinessObject(task);

        // then

        // expect properties
        expect(businessObject.get('customProperty')).to.exist;

        // expect ioMapping
        const ioMapping = findExtension(businessObject, 'zeebe:IoMapping');
        const inputs = ioMapping.get('zeebe:inputParameters');
        const outputs = ioMapping.get('zeebe:outputParameters');

        expect(inputs).to.have.lengthOf(1);
        expect(outputs).to.have.lengthOf(1);

        // expect taskHeaders
        const taskHeaders = findExtension(businessObject, 'zeebe:TaskHeaders');
        expect(taskHeaders.get('values')).to.have.lengthOf(1);

        // expect taskDefinition
        const taskDefinition = findExtension(businessObject, 'zeebe:TaskDefinition');
        expect(taskDefinition).to.exist;
      }));


      it('should apply chained updates', inject(function(elementRegistry) {

        // given
        const newTemplate = require('../fixtures/condition-chained.json');

        const task = elementRegistry.get('Task_3');

        // when
        const setTemplate = function() {
          changeTemplate(task, newTemplate);
        };

        // then
        expect(setTemplate).not.to.throw();
      }));


      it('should apply chained updates (shared binding / duplicate property#id)', inject(function(elementRegistry) {

        // given
        const newTemplate = require('../fixtures/condition-chained-shared-binding.json');

        const task = elementRegistry.get('Task_1');

        // when
        const setTemplate = function() {
          changeTemplate(task, newTemplate);
        };

        // then
        expect(setTemplate).not.to.throw();
      }));

    });


    describe('update zeebe execution listeners', function() {

      beforeEach(bootstrap(require('./listeners-existing.bpmn').default));


      it('should replace existing execution listeners from template', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');
        const newTemplate = require('./execution-listeners-template.json');

        // when
        changeTemplate(task, newTemplate);

        // then
        const executionListeners = findExtension(task, 'zeebe:ExecutionListeners');

        expect(executionListeners).to.exist;
        expect(executionListeners.get('listeners')).to.jsonEqual([
          {
            $type: 'zeebe:ExecutionListener',
            eventType: 'start',
            type: '=template-start',
            retries: '=3'
          },
          {
            $type: 'zeebe:ExecutionListener',
            eventType: 'end',
            type: '=template-end'
          }
        ]);
      }));


      it('should undo', inject(function(commandStack, elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');
        const newTemplate = require('./execution-listeners-template.json');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();

        // then
        const executionListeners = findExtension(task, 'zeebe:ExecutionListeners');

        expect(executionListeners).to.exist;
        expect(executionListeners.get('listeners')).to.jsonEqual([
          {
            $type: 'zeebe:ExecutionListener',
            eventType: 'start',
            type: '=manual-start',
            retries: '=1'
          },
          {
            $type: 'zeebe:ExecutionListener',
            eventType: 'end',
            type: '=manual-end',
            retries: '=2'
          }
        ]);
      }));


      it('shoud redo', inject(function(commandStack, elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');
        const newTemplate = require('./execution-listeners-template.json');

        changeTemplate(task, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        const executionListeners = findExtension(task, 'zeebe:ExecutionListeners');

        expect(executionListeners).to.exist;
        expect(executionListeners.get('listeners')).to.jsonEqual([
          {
            $type: 'zeebe:ExecutionListener',
            eventType: 'start',
            type: '=template-start',
            retries: '=3'
          },
          {
            $type: 'zeebe:ExecutionListener',
            eventType: 'end',
            type: '=template-end'
          }
        ]);
      }));


      it('should not override execution listeners when template does not specify them', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');

        const newTemplate = createTemplate([
          {
            value: 'My task',
            binding: {
              type: 'property',
              name: 'name'
            }
          }
        ]);

        // when
        changeTemplate(task, newTemplate);

        // then
        const executionListeners = findExtension(task, 'zeebe:ExecutionListeners');

        expect(executionListeners).to.exist;
        expect(executionListeners.get('listeners')).to.jsonEqual([
          {
            $type: 'zeebe:ExecutionListener',
            eventType: 'start',
            type: '=manual-start',
            retries: '=1'
          },
          {
            $type: 'zeebe:ExecutionListener',
            eventType: 'end',
            type: '=manual-end',
            retries: '=2'
          }
        ]);
      }));


      it('should remove execution listeners when switching from template with listeners to one without',
        inject(function(elementRegistry) {

          // given
          const task = elementRegistry.get('Task_1');
          const listenersTemplate = require('./execution-listeners-template.json');

          // apply template with execution listeners first
          changeTemplate(task, listenersTemplate);

          let executionListeners = findExtension(task, 'zeebe:ExecutionListeners');
          expect(executionListeners).to.exist;

          // when - switch to a template without execution listeners
          const templateWithoutListeners = require('./simple-template.json');

          changeTemplate(task, templateWithoutListeners, listenersTemplate);

          // then - execution listeners should be removed
          executionListeners = findExtension(task, 'zeebe:ExecutionListeners');

          expect(executionListeners).not.to.exist;
        }));


      it('should apply execution listeners with headers', inject(function(elementRegistry) {

        // given
        const task = elementRegistry.get('Task_1');
        const newTemplate = require('./execution-listeners-headers-template.json');

        // when
        changeTemplate(task, newTemplate);

        // then
        const executionListeners = findExtension(task, 'zeebe:ExecutionListeners');

        expect(executionListeners).to.exist;

        const listeners = executionListeners.get('listeners');
        expect(listeners).to.have.length(2);

        // first listener has headers
        expect(listeners[0]).to.jsonEqual({
          $type: 'zeebe:ExecutionListener',
          eventType: 'start',
          type: '=template-start',
          retries: '=3',
          headers: {
            $type: 'zeebe:TaskHeaders',
            values: [
              { $type: 'zeebe:Header', key: 'header-1', value: 'value-1' },
              { $type: 'zeebe:Header', key: 'header-2', value: 'value-2' }
            ]
          }
        });

        // second listener has no headers
        expect(listeners[1]).to.jsonEqual({
          $type: 'zeebe:ExecutionListener',
          eventType: 'end',
          type: '=template-end'
        });
      }));

    });


    describe('update zeebe task listeners', function() {

      beforeEach(bootstrap(require('./listeners-existing.bpmn').default));


      it('should replace existing task listeners from template', inject(function(elementRegistry) {

        // given
        const userTask = elementRegistry.get('UserTask_1');
        const newTemplate = require('./task-listeners-template.json');

        // when
        changeTemplate(userTask, newTemplate);

        // then
        const taskListeners = findExtension(userTask, 'zeebe:TaskListeners');

        expect(taskListeners).to.exist;
        expect(taskListeners.get('listeners')).to.jsonEqual([
          {
            $type: 'zeebe:TaskListener',
            eventType: 'creating',
            type: '=template-creating'
          },
          {
            $type: 'zeebe:TaskListener',
            eventType: 'completing',
            type: '=template-completing',
            retries: '=5'
          }
        ]);
      }));


      it('undo', inject(function(commandStack, elementRegistry) {

        // given
        const userTask = elementRegistry.get('UserTask_1');
        const newTemplate = require('./task-listeners-template.json');

        changeTemplate(userTask, newTemplate);

        // when
        commandStack.undo();

        // then
        const taskListeners = findExtension(userTask, 'zeebe:TaskListeners');

        expect(taskListeners).to.exist;
        expect(taskListeners.get('listeners')).to.jsonEqual([
          {
            $type: 'zeebe:TaskListener',
            eventType: 'creating',
            type: '=manual-creating'
          }
        ]);
      }));


      it('redo', inject(function(commandStack, elementRegistry) {

        // given
        const userTask = elementRegistry.get('UserTask_1');
        const newTemplate = require('./task-listeners-template.json');

        changeTemplate(userTask, newTemplate);

        // when
        commandStack.undo();
        commandStack.redo();

        // then
        const taskListeners = findExtension(userTask, 'zeebe:TaskListeners');

        expect(taskListeners).to.exist;
        expect(taskListeners.get('listeners')).to.jsonEqual([
          {
            $type: 'zeebe:TaskListener',
            eventType: 'creating',
            type: '=template-creating'
          },
          {
            $type: 'zeebe:TaskListener',
            eventType: 'completing',
            type: '=template-completing',
            retries: '=5'
          }
        ]);
      }));


      it('should not override task listeners when template does not specify them', inject(function(elementRegistry) {

        // given
        const userTask = elementRegistry.get('UserTask_1');

        const newTemplate = createTemplate([
          {
            value: 'My task',
            binding: {
              type: 'property',
              name: 'name'
            }
          }
        ]);

        // when
        changeTemplate(userTask, newTemplate);

        // then
        const taskListeners = findExtension(userTask, 'zeebe:TaskListeners');

        expect(taskListeners).to.exist;
        expect(taskListeners.get('listeners')).to.jsonEqual([
          {
            $type: 'zeebe:TaskListener',
            eventType: 'creating',
            type: '=manual-creating'
          }
        ]);
      }));


      it('should remove task listeners when switching from template with listeners to one without',
        inject(function(elementRegistry) {

          // given
          const userTask = elementRegistry.get('UserTask_1');
          const listenersTemplate = require('./task-listeners-template.json');

          // apply template with task listeners first
          changeTemplate(userTask, listenersTemplate);

          let taskListeners = findExtension(userTask, 'zeebe:TaskListeners');
          expect(taskListeners).to.exist;

          // when - switch to a template without task listeners
          const templateWithoutListeners = require('./simple-template.json');

          changeTemplate(userTask, templateWithoutListeners, listenersTemplate);

          // then - task listeners should be removed
          taskListeners = findExtension(userTask, 'zeebe:TaskListeners');

          expect(taskListeners).not.to.exist;
        }));

    });

  });


  describe('apply preset', function() {

    beforeEach(bootstrap(require('./task.bpmn').default));

    const newTemplate = require('./preset-template.json');


    it('should apply preset values on top of template defaults', inject(
      function(elementRegistry, elementTemplates) {

        // given
        const task = elementRegistry.get('Task_1');

        elementTemplates.set([ newTemplate ]);

        // when
        elementTemplates.applyTemplate(task, newTemplate, { presetId: 'createItem' });

        // then
        const zeebeProperties = findExtension(task, 'zeebe:Properties');

        expect(findZeebeProperty(zeebeProperties, { name: 'operation' }).get('value')).to.equal('create');
        expect(findZeebeProperty(zeebeProperties, { name: 'resource' }).get('value')).to.equal('item');
      }
    ));


    it('should apply template defaults for properties not in preset', inject(
      function(elementRegistry, elementTemplates) {

        // given
        const task = elementRegistry.get('Task_1');

        elementTemplates.set([ newTemplate ]);

        // when
        elementTemplates.applyTemplate(task, newTemplate, { presetId: 'createItem' });

        // then
        const taskDefinition = findExtension(task, 'zeebe:TaskDefinition');

        expect(taskDefinition.get('type')).to.equal('default-type');
      }
    ));


    it('should apply preset value onto conditional property controlled by preset', inject(
      function(elementRegistry, elementTemplates) {

        // given
        const task = elementRegistry.get('Task_1');
        const template = require('./preset-conditional-template.json');

        elementTemplates.set([ template ]);

        // when
        elementTemplates.applyTemplate(task, template, { presetId: 'createIssue' });

        // then
        const zeebeProperties = findExtension(task, 'zeebe:Properties');

        expect(findZeebeProperty(zeebeProperties, { name: 'operationGroup' }).get('value')).to.equal('issues');
        expect(findZeebeProperty(zeebeProperties, { name: 'operationType' }).get('value')).to.equal('createIssue');
      }
    ));


    it('should undo and redo preset application', inject(
      function(commandStack, elementRegistry, elementTemplates) {

        // given
        const task = elementRegistry.get('Task_1');

        elementTemplates.set([ newTemplate ]);

        elementTemplates.applyTemplate(task, newTemplate, { presetId: 'createItem' });

        // when
        commandStack.undo();

        // then
        expectNoElementTemplate(task);

        // when
        commandStack.redo();

        // then
        const zeebeProperties = findExtension(task, 'zeebe:Properties');

        expect(findZeebeProperty(zeebeProperties, { name: 'operation' }).get('value')).to.equal('create');
        expect(findZeebeProperty(zeebeProperties, { name: 'resource' }).get('value')).to.equal('item');
      }
    ));


    describe('switching preset on the same template', function() {

      const switchTemplate = require('./preset-switch-template.json');


      it('should switch the discriminator to the new preset value', inject(
        function(elementRegistry, elementTemplates) {

          // given
          const task = elementRegistry.get('Task_1');

          elementTemplates.set([ switchTemplate ]);
          elementTemplates.applyTemplate(task, switchTemplate, { presetId: 'createOp' });

          // when
          elementTemplates.applyTemplate(task, switchTemplate, { presetId: 'deleteOp' });

          // then
          const zeebeProperties = findExtension(task, 'zeebe:Properties');

          expect(findZeebeProperty(zeebeProperties, { name: 'operation' }).get('value')).to.equal('delete');
        }
      ));


      it('should replace the previous operation\'s conditional properties', inject(
        function(elementRegistry, elementTemplates) {

          // given
          const task = elementRegistry.get('Task_1');

          elementTemplates.set([ switchTemplate ]);
          elementTemplates.applyTemplate(task, switchTemplate, { presetId: 'createOp' });

          // when
          elementTemplates.applyTemplate(task, switchTemplate, { presetId: 'deleteOp' });

          // then
          const zeebeProperties = findExtension(task, 'zeebe:Properties');

          expect(findZeebeProperty(zeebeProperties, { name: 'createField' })).not.to.exist;
          expect(findZeebeProperty(zeebeProperties, { name: 'deleteField' }).get('value')).to.equal('delete-default');
        }
      ));

    });


    it('should preserve operation configuration on version update without preset', inject(
      function(elementRegistry, elementTemplates) {

        // given
        const task = elementRegistry.get('Task_1');
        const template = require('./preset-switch-template.json');
        const templateV2 = { ...template, version: 2 };

        elementTemplates.set([ template, templateV2 ]);
        elementTemplates.applyTemplate(task, template, { presetId: 'createOp' });

        // when
        elementTemplates.applyTemplate(task, templateV2);

        // then
        const zeebeProperties = findExtension(task, 'zeebe:Properties');

        expect(findZeebeProperty(zeebeProperties, { name: 'operation' }).get('value')).to.equal('create');
        expect(findZeebeProperty(zeebeProperties, { name: 'createField' }).get('value')).to.equal('create-default');
      }
    ));

  });

});


// helpers //////////

function changeTemplate(element, newTemplate, oldTemplate) {
  const templates = [];

  newTemplate && templates.push(newTemplate);
  oldTemplate && templates.push(oldTemplate);

  return getBpmnJS().invoke(function(elementTemplates, elementRegistry) {
    if (isString(element)) {
      element = elementRegistry.get(element);
    }

    expect(element).to.exist;

    elementTemplates.set(templates);

    return elementTemplates.applyTemplate(element, newTemplate);
  });
}

function expectElementTemplate(element, id, version) {
  getBpmnJS().invoke(function(elementRegistry) {
    if (isString(element)) {
      element = elementRegistry.get(element);
    }

    expect(element).to.exist;

    const businessObject = getBusinessObject(element);

    expect(businessObject.get('zeebe:modelerTemplate')).to.exist;
    expect(businessObject.get('zeebe:modelerTemplate')).to.equal(id);

    if (isUndefined(version)) {
      return;
    }

    expect(businessObject.get('zeebe:modelerTemplateVersion')).to.exist;
    expect(businessObject.get('zeebe:modelerTemplateVersion')).to.equal(version);
  });
}

function expectNoElementTemplate(element) {
  getBpmnJS().invoke(function(elementRegistry) {
    if (isString(element)) {
      element = elementRegistry.get(element);
    }

    expect(element).to.exist;

    const businessObject = getBusinessObject(element);

    expect(businessObject.get('zeebe:modelerTemplate')).not.to.exist;
    expect(businessObject.get('zeebe:modelerTemplateVersion')).not.to.exist;
  });
}

let runningId = 0;

function createTemplate(properties, scope) {
  if (!isArray(properties)) {
    properties = [ properties ];
  }

  const template = {
    id: '' + runningId++,
    properties: [],
    scopes: []
  };

  if (scope) {
    template.scopes = [
      {
        type: scope,
        properties: properties
      }
    ];
  } else {
    template.properties = properties;
  }

  return template;
}

function getInputParameter(element, name) {
  const ioMapping = findExtension(element, 'zeebe:IoMapping');

  return find(ioMapping.get('zeebe:inputParameters'), function(inputParameter) {
    return inputParameter.get('zeebe:target') === name;
  });
}

function getOutputParameter(element, source) {
  const ioMapping = findExtension(element, 'zeebe:IoMapping');

  return find(ioMapping.get('zeebe:outputParameters'), function(outputParameter) {
    return outputParameter.get('zeebe:source') === source;
  });
}

function getTaskHeader(element, key) {
  const taskHeaders = findExtension(element, 'zeebe:TaskHeaders');

  return find(taskHeaders.get('zeebe:values'), function(outputParameter) {
    return outputParameter.get('zeebe:key') === key;
  });
}

function getZeebeProperty(element, name) {
  const zeebeProperties = findExtension(element, 'zeebe:Properties');

  return zeebeProperties && zeebeProperties.get('properties').find((zeebeProperty) => {
    return zeebeProperty.get('name') === name;
  });
}

function getLinkedResource(element, linkName) {
  const linkedResources = findExtension(element, 'zeebe:LinkedResources');

  return linkedResources.get('values').find((resource) => {
    return resource.get('linkName') === linkName;
  });
}

function updateBusinessObject(element, businessObject, properties) {
  getBpmnJS().invoke(function(commandStack, elementRegistry) {
    if (isString(element)) {
      element = elementRegistry.get(element);
    }

    expect(element).to.exist;

    commandStack.execute('element.updateModdleProperties', {
      element,
      moddleElement: businessObject,
      properties
    });
  });
}

function expectZeebeProperty(businessObject, key, value) {
  const property = getZeebeProperty(businessObject, key);

  expect(property, `<zeebe:property name="${ key }" />`).to.exist;

  if (value) {
    expect(property).to.have.property('value', value);
  }
}
