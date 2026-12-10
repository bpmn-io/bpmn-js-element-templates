import TestContainer from 'mocha-test-container-support';

import { expect } from 'chai';
import { spy } from 'sinon';

import {
  bootstrapPropertiesPanel,
  changeInput,
  getBpmnJS,
  withPropertiesPanel,
  inject,
  setEditorValue,
  blurInput
} from 'test/TestHelper';

import {
  act,
  cleanup,
  fireEvent,
  waitFor,
  within
} from '@testing-library/preact';

import {
  map
} from 'min-dash';

import {
  classes as domClasses,
  query as domQuery,
  queryAll as domQueryAll,
  closest as domClosest
} from 'min-dom';

import { is } from 'bpmn-js/lib/util/ModelUtil';

import {
  findExtension,
  findInputParameter,
  findMessage,
  findOutputParameter,
  findSignal,
  findTaskHeader,
  findZeebeProperty,
  findZeebeSubscription
} from 'src/cloud-element-templates/Helper';

import coreModule from 'bpmn-js/lib/core';
import modelingModule from 'bpmn-js/lib/features/modeling';
import zeebeModdlePackage from 'zeebe-bpmn-moddle/resources/zeebe.json';

import { getBusinessObject } from 'bpmn-js/lib/util/ModelUtil';

import { BpmnPropertiesPanelModule as BpmnPropertiesPanel } from 'bpmn-js-properties-panel';
import elementTemplatesModule from 'src/cloud-element-templates';
import ZeebeBehaviorsModule from 'camunda-bpmn-js-behaviors/lib/camunda-cloud';
import { getPropertyEntryId } from 'src/cloud-element-templates/util/customPropertyEntryIds';
import { isConfigurationChooserEdited } from 'src/cloud-element-templates/properties-panel/properties/custom-properties/ConfigurationProperty';

import diagramXML from './CustomProperties.bpmn';
import messageCorrelationDiagramXML from '../fixtures/message-correlation-key.bpmn';
import messageCorrelationTemplate from '../fixtures/message-correlation-key.json';
import templates from './CustomProperties.json';

import descriptionDiagramXML from './CustomProperties.description.bpmn';
import descriptionElementTemplates from './CustomProperties.description.json';

import tooltipDiagramXML from './CustomProperties.tooltip.bpmn';
import tooltipElementTemplates from './CustomProperties.tooltip.json';

import editableDiagramXML from './CustomProperties.editable.bpmn';
import editableElementTemplates from './CustomProperties.editable.json';

import feelDiagramXML from './CustomProperties.feel.bpmn';
import feelElementTemplates from './CustomProperties.feel.json';

import defaultTypesDiagramXML from './CustomProperties.default-types.bpmn';
import defaultTypesElementTemplates from './CustomProperties.default-types.json';

import defaultValuesDiagramXML from './CustomProperties.default-values.bpmn';
import defaultValuesElementTemplates from './CustomProperties.default-values.json';

import generatedValuesDiagramXML from './CustomProperties.generated-values.bpmn';
import generatedValuesElementTemplates from './CustomProperties.generated-values.json';

import groupsDiagramXML from './CustomProperties.groups.bpmn';
import groupsElementTemplates from './CustomProperties.groups.json';

import textLanguageDiagramXML from './CustomProperties.text-language.bpmn';
import textLanguageElementTemplates from './CustomProperties.text-language.json';

import placeholderDiagramXML from './CustomProperties.placeholder.bpmn';
import placeholderElementTemplates from './CustomProperties.placeholder.json';

import bpmnExpressionXML from './CustomProperties.bpmn-expression.bpmn';
import bpmnExpressionTemplates from '../fixtures/completion-condition.json';

import complexPropertyTemplates from './CustomProperties.complex-property.json';

import configurationMetadataCleanupTemplates from './CustomProperties.configuration-metadata-cleanup.json';

import configurationConstraintsTemplates from '../fixtures/configuration-constraints.json';

import timerDiagramXML from './CustomProperties.timer.bpmn';
import timerElementTemplates from './CustomProperties.timer.json';


describe('provider/cloud-element-templates - CustomProperties', function() {

  let container;

  beforeEach(function() {
    container = TestContainer.get(this);
  });

  beforeEach(bootstrapPropertiesPanel(diagramXML, {
    container,
    debounceInput: false,
    elementTemplates: templates,
    moddleExtensions: {
      zeebe: zeebeModdlePackage
    },
    modules: [
      BpmnPropertiesPanel,
      coreModule,
      elementTemplatesModule,
      modelingModule
    ]
  }));


  describe('property', function() {

    it('should display', async function() {

      // when
      await expectSelected('Task_1');

      // then
      const entry = findEntry('custom-entry-my.example.template-0', container);

      expect(entry).to.exist;

      const input = findInput('text', entry);

      expect(input).to.exist;
      expect(input.value).to.equal('My task');
    });


    it('should change', async function() {

      // given
      const task = await expectSelected('Task_1'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-my.example.template-0', container),
            input = findInput('text', entry);

      changeInput(input, 'foo');

      // then
      expect(input.value).to.equal('foo');
      expect(businessObject.get('name')).to.equal('foo');
    });


    it('should change String property to empty string when erased', async function() {

      // given
      const task = await expectSelected('Task_1'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-my.example.template-0', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      expect(input.value).to.eql('');
      expect(businessObject.get('name')).to.be.eql('');
    });

  });


  describe('property (bpmn:Expression)', function() {

    beforeEach(bootstrapPropertiesPanel(bpmnExpressionXML, {
      container,
      debounceInput: false,
      elementTemplates: bpmnExpressionTemplates,
      moddleExtensions: {
        zeebe: zeebeModdlePackage
      },
      modules: [
        BpmnPropertiesPanel,
        coreModule,
        elementTemplatesModule,
        modelingModule
      ]
    }));


    it('should display property of type bpmn:Expression', async function() {

      // when
      await expectSelected('AdHocSubProcess');

      // then
      const entry = findEntry('custom-entry-completion-condition-0', container);

      expect(entry).to.exist;
      expectEditor(entry, 'foo');
    });


    it('should change property of type bpmn:Expression and use bpmn:FormalExpression', async function() {

      // given
      const task = await expectSelected('AdHocSubProcess'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-completion-condition-0', container),
            editor = findEditor(entry);

      await act(() => {
        editor.textContent = 'bar';
      });

      // then
      const expression = businessObject.get('completionCondition');

      expect(expression).to.exist;
      expect(is(expression, 'bpmn:FormalExpression')).to.be.true;
      expect(expression.get('body')).to.equal('=bar');
    });


    it('should re-use existing bpmn:FormalExpression', async function() {

      // given
      const task = await expectSelected('AdHocSubProcess'),
            businessObject = getBusinessObject(task);

      // when
      const initialExpression = businessObject.get('completionCondition');
      const entry = findEntry('custom-entry-completion-condition-0', container),
            editor = findEditor(entry);

      await act(() => {
        editor.textContent = 'bar';
      });

      // then
      const expression = businessObject.get('completionCondition');

      expect(expression === initialExpression, 'should reuse expression').to.be.true;
    });


    it('should create bpmn:FormalExpression if non-existing', inject(async function(elementTemplates) {

      // given
      const task = await expectSelected('AdHocSubProcess_empty'),
            businessObject = getBusinessObject(task);

      await act(() => {
        elementTemplates.applyTemplate(task, bpmnExpressionTemplates[0]);
      });

      // when
      const entry = findEntry('custom-entry-completion-condition-0', container),
            editor = findEditor(entry);

      await act(() => {
        editor.textContent = 'bar';
      });

      // then
      const expression = businessObject.get('completionCondition');

      expect(expression).to.exist;
      expect(is(expression, 'bpmn:FormalExpression')).to.be.true;
      expect(expression.get('body')).to.equal('=bar');
    }));

  });


  describe('property (complex)', function() {

    let errorHandler;

    beforeEach(function() {
      errorHandler = window.onerror;
    });

    afterEach(function() {
      window.onerror = errorHandler;
    });


    it('should fail to change', inject(async function(elementTemplates) {

      // given
      const task = await expectSelected('Task_1');
      elementTemplates.set(complexPropertyTemplates);
      await act(() => {
        elementTemplates.applyTemplate(task, complexPropertyTemplates[0]);
      });
      const initialValue = task.businessObject.get('extensionElements');
      const entry = findEntry('custom-entry-my.custom.ComplexProperty-0', container),
            input = findInput('text', entry);

      // input event causes an uncaught error which cannot be caught in try/catch
      const changeSpy = spy();
      window.onerror = changeSpy;

      // when
      changeInput(input, 'foo');

      // then
      expect(changeSpy).to.have.been.calledOnce;
      expect(task.businessObject.get('extensionElements')).to.equal(initialValue);
    }));

  });


  describe('property (non-existing)', function() {

    it('should display', async function() {

      // when
      await expectSelected('nonexisting');

      // then
      const entry = findEntry('custom-entry-my.example.non-existing-property-0', container);

      expect(entry).to.exist;

      const input = findInput('text', entry);

      expect(input).to.exist;
      expect(input.value).to.equal('value');
    });


    it('should change', async function() {

      // given
      const task = await expectSelected('nonexisting'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-my.example.non-existing-property-0', container),
            input = findInput('text', entry);

      changeInput(input, 'foo');

      // then
      expect(input.value).to.equal('foo');
      expect(businessObject.get('test')).to.equal('foo');
    });


    it('should change String property to empty string when erased', async function() {

      // given
      const task = await expectSelected('nonexisting'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-my.example.non-existing-property-0', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      expect(input.value).to.eql('');
      expect(businessObject.get('test')).to.be.eql('');
    });

  });


  describe('zeebe:taskDefinition:type', function() {

    it('should display', async function() {

      // when
      await expectSelected('RestTask');

      // then
      const entry = findEntry('custom-entry-com.example.rest-0', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('task-type');
    });


    it('should NOT display (type=hidden)', async function() {

      // when
      await expectSelected('RestTask_hidden');

      // then
      const entry = findEntry('custom-entry-com.example.rest-hidden-0', container);

      expect(entry).to.not.exist;
    });


    it('should change, setting zeebe:TaskDefinition#type (plain)', inject(async function() {

      // given
      const task = await expectSelected('RestTask'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-0', container),
            input = findInput('text', entry);

      changeInput(input, 'foo@bar');

      // then
      const taskDefinition = findExtension(businessObject, 'zeebe:TaskDefinition');

      expect(taskDefinition).to.exist;
      expect(taskDefinition).to.jsonEqual({
        $type: 'zeebe:TaskDefinition',
        type: 'foo@bar'
      });
    }));


    it('should change, creating zeebe:TaskDefinition if non-existing', async function() {

      // given
      const task = await expectSelected('RestTask_noData'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-0', container),
            input = findInput('text', entry);

      changeInput(input, 'foo@bar');

      // then
      const taskDefinition = findExtension(businessObject, 'zeebe:TaskDefinition');

      // then
      expect(taskDefinition).to.exist;
      expect(taskDefinition).to.jsonEqual({
        $type: 'zeebe:TaskDefinition',
        type: 'foo@bar'
      });
    });

  });


  describe('zeebe:AdHoc', function() {

    it('should display', async function() {

      // when
      await expectSelected('AdHocSubProcess_1');

      // then
      const outputCollectionEntry = findEntry('custom-entry-com.camunda.example.AdHoc-1', container),
            outputCollectionInput = findInput('text', outputCollectionEntry);

      const outputElementEntry = findEntry('custom-entry-com.camunda.example.AdHoc-2', container),
            outputElementInput = findEditor(outputElementEntry);

      expect(outputCollectionEntry).to.exist;
      expect(outputCollectionInput).to.exist;
      expect(outputCollectionInput.value).to.equal('toolCallResults');

      expect(outputElementEntry).to.exist;
      expect(outputElementInput).to.exist;
      expect(outputElementInput.textContent).to.equal('element.result');
    });


    it('should change, setting `outputCollection`', async function() {

      // given
      const element = await expectSelected('AdHocSubProcess_1'),
            businessObject = getBusinessObject(element);

      // when
      const entry = findEntry('custom-entry-com.camunda.example.AdHoc-1', container),
            input = findInput('text', entry);

      changeInput(input, 'newOutputCollection');

      // then
      const adHoc = findExtension(businessObject, 'zeebe:AdHoc');
      expect(adHoc).to.exist;
      expect(adHoc).to.have.property('outputCollection', 'newOutputCollection');
    });


    it('should change, setting `outputElement`', async function() {

      // given
      const element = await expectSelected('AdHocSubProcess_1'),
            businessObject = getBusinessObject(element);

      // when
      const entry = findEntry('custom-entry-com.camunda.example.AdHoc-2', container),
            editor = findEditor(entry);

      await setEditorValue(
        editor,
        '{ result: element.result }'
      );

      // then
      const adHoc = findExtension(businessObject, 'zeebe:AdHoc');
      expect(adHoc).to.exist;
      expect(adHoc).to.have.property('outputElement', '={ result: element.result }');
    });


    it('should change, creating zeebe:AdHoc if non-existing', inject(async function(elementTemplates, elementRegistry) {

      // given
      const element = await expectSelected('AdHocSubProcess_empty'),
            businessObject = getBusinessObject(element);
      const template = templates.find(t => t.id === 'com.camunda.example.AdHoc');
      const subProcess = elementRegistry.get('AdHocSubProcess_empty');

      // when
      await act(() => {
        elementTemplates.applyTemplate(subProcess, template);
      });

      const outputCollectionEntry = findEntry('custom-entry-com.camunda.example.AdHoc-1', container),
            outputCollectionInput = findInput('text', outputCollectionEntry);

      const outputElementEntry = findEntry('custom-entry-com.camunda.example.AdHoc-2', container),
            outputElementInput = findEditor(outputElementEntry);

      // then
      const adHoc = findExtension(businessObject, 'zeebe:AdHoc');

      expect(outputCollectionEntry).to.exist;
      expect(outputCollectionInput).to.exist;
      expect(outputCollectionInput.value).to.equal('toolCallResults');

      expect(outputElementEntry).to.exist;
      expect(outputElementInput).to.exist;
      expect(outputElementInput.textContent).to.equal('element.result');

      expect(adHoc).to.exist;
      expect(adHoc).to.have.property('outputCollection', 'toolCallResults');
      expect(adHoc).to.have.property('outputElement', '=element.result');
    }));

  });


  describe('zeebe:AgentDefinition', function() {

    it('should display', async function() {

      // when
      await expectSelected('ServiceTask_agentDefinition');

      // then
      const entry = findEntry('custom-entry-com.camunda.example.AgentDefinition-0', container),
            select = findSelect(entry);

      expect(entry).to.exist;
      expect(select).to.exist;
      expect(select.value).to.equal('aiAgentTask');
    });


    it('should change, setting `agentType`', async function() {

      // given
      const element = await expectSelected('ServiceTask_agentDefinition'),
            businessObject = getBusinessObject(element);

      // when
      const entry = findEntry('custom-entry-com.camunda.example.AgentDefinition-0', container),
            select = findSelect(entry);

      changeInput(select, 'external');

      // then
      const agentDefinition = findExtension(businessObject, 'zeebe:AgentDefinition');
      expect(agentDefinition).to.exist;
      expect(agentDefinition).to.have.property('agentType', 'external');
    });


    it('should change, creating zeebe:AgentDefinition if non-existing', inject(async function(elementTemplates, elementRegistry) {

      // given
      const element = await expectSelected('ServiceTask_agentDefinition_empty'),
            businessObject = getBusinessObject(element);
      const template = templates.find(t => t.id === 'com.camunda.example.AgentDefinition');
      const serviceTask = elementRegistry.get('ServiceTask_agentDefinition_empty');

      // when
      await act(() => {
        elementTemplates.applyTemplate(serviceTask, template);
      });

      const entry = findEntry('custom-entry-com.camunda.example.AgentDefinition-0', container),
            select = findSelect(entry);

      // then
      const agentDefinition = findExtension(businessObject, 'zeebe:AgentDefinition');

      expect(entry).to.exist;
      expect(select).to.exist;
      expect(select.value).to.equal('aiAgentTask');

      expect(agentDefinition).to.exist;
      expect(agentDefinition).to.have.property('agentType', 'aiAgentTask');
    }));


    it('should remove on template removal', inject(async function(elementTemplates) {

      // given
      let element = await expectSelected('ServiceTask_agentDefinition');

      // when
      await act(() => {
        elementTemplates.removeTemplate(element);
      });
      element = await expectSelected('ServiceTask_agentDefinition');

      // then
      const agentDefinition = findExtension(getBusinessObject(element), 'zeebe:AgentDefinition');
      expect(agentDefinition).to.not.exist;
    }));

  });


  describe('zeebe:taskDefinition', function() {

    it('should display', async function() {

      // when
      await expectSelected('TaskDefinition');

      // then
      const entry = findEntry('custom-entry-taskDefinitionTemplate-0', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('http');
    });


    it('should change value', async function() {

      // given
      const task = await expectSelected('TaskDefinition'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-taskDefinitionTemplate-0', container),
            input = findInput('text', entry);

      changeInput(input, 'foo@bar');

      // then
      const taskDefinition = findExtension(businessObject, 'zeebe:TaskDefinition');

      // then
      expect(taskDefinition).to.exist;
      expect(taskDefinition).to.jsonEqual({
        $type: 'zeebe:TaskDefinition',
        type: 'foo@bar',
        retries: '5'
      });
    });

  });


  describe('zeebe:input', function() {

    it('should display', async function() {

      // when
      await expectSelected('RestTask');

      // then
      const entry = findEntry('custom-entry-com.example.rest-3', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('input-1-source');
    });


    it('should display empty (optional)', async function() {

      // when
      await expectSelected('RestTask_optional');

      // then
      const entry = findEntry('custom-entry-com.example.rest-optional-2', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('');
    });


    it('should change, setting zeebe:Input (plain)', inject(async function() {

      // given
      const task = await expectSelected('RestTask'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-3', container),
            input = findInput('text', entry);

      changeInput(input, 'foo@bar');

      // then
      const ioMapping = findExtension(businessObject, 'zeebe:IoMapping'),
            inputParameter = findInputParameter(ioMapping, { name: 'input-1-target' });

      expect(inputParameter).to.exist;
      expect(inputParameter).to.jsonEqual({
        $type: 'zeebe:Input',
        source: 'foo@bar',
        target: 'input-1-target'
      });
      expect(inputParameter.$parent).to.equal(ioMapping);
    }));


    it('should change, creating zeebe:Input if non-existing', async function() {

      // given
      const task = await expectSelected('RestTask_noData'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-3', container),
            input = findInput('text', entry);

      changeInput(input, 'foo@bar');

      // then
      const ioMapping = findExtension(businessObject, 'zeebe:IoMapping'),
            inputParameter = findInputParameter(ioMapping, { name: 'input-1-target' });

      // then
      expect(inputParameter).to.exist;
      expect(inputParameter).to.jsonEqual({
        $type: 'zeebe:Input',
        source: 'foo@bar',
        target: 'input-1-target'
      });
    });


    it('should keep input (non optional)', inject(async function() {

      // given
      const task = await expectSelected('RestTask_optional'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-optional-0', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      const ioMapping = findExtension(businessObject, 'zeebe:IoMapping'),
            inputParameter = findInputParameter(ioMapping, { name: 'input-1-target' });

      expect(inputParameter).to.exist;
      expect(inputParameter).to.jsonEqual({
        $type: 'zeebe:Input',
        source: undefined,
        target: 'input-1-target'
      });
    }));


    it('should not keep input (optional)', inject(async function() {

      // given
      const task = await expectSelected('RestTask_optional'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-optional-1', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      const ioMapping = findExtension(businessObject, 'zeebe:IoMapping'),
            inputParameter = findInputParameter(ioMapping, { name: 'input-2-target' });

      expect(inputParameter).to.not.exist;
    }));

  });


  describe('zeebe:output', function() {

    it('should display', async function() {

      // when
      await expectSelected('RestTask');

      // then
      const entry = findEntry('custom-entry-com.example.rest-5', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('output-1-target');
    });


    it('should display empty (optional)', async function() {

      // when
      await expectSelected('RestTask_optional');

      // then
      const entry = findEntry('custom-entry-com.example.rest-optional-5', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('');
    });


    it('should change, setting zeebe:Output (plain)', inject(async function() {

      // given
      const task = await expectSelected('RestTask'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-5', container),
            input = findInput('text', entry);

      changeInput(input, 'foo@bar');

      // then
      const ioMapping = findExtension(businessObject, 'zeebe:IoMapping'),
            outputParameter = findOutputParameter(ioMapping, { source: 'output-1-source' });

      expect(outputParameter).to.exist;
      expect(outputParameter).to.jsonEqual({
        $type: 'zeebe:Output',
        source: 'output-1-source',
        target: 'foo@bar'
      });
      expect(outputParameter.$parent).to.equal(ioMapping);
    }));


    it('should change, creating zeebe:Output if non-existing', async function() {

      // given
      const task = await expectSelected('RestTask_noData'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-5', container),
            input = findInput('text', entry);

      changeInput(input, 'foo@bar');

      // then
      const ioMapping = findExtension(businessObject, 'zeebe:IoMapping'),
            outputParameter = findOutputParameter(ioMapping, { source: 'output-1-source' });

      // then
      expect(outputParameter).to.exist;
      expect(outputParameter).to.jsonEqual({
        $type: 'zeebe:Output',
        source: 'output-1-source',
        target: 'foo@bar'
      });
    });


    it('should keep output (non optional)', inject(async function() {

      // given
      const task = await expectSelected('RestTask_optional'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-optional-3', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      const ioMapping = findExtension(businessObject, 'zeebe:IoMapping'),
            outputParameter = findOutputParameter(ioMapping, { source: 'output-1-source' });

      expect(outputParameter).to.exist;
      expect(outputParameter).to.jsonEqual({
        $type: 'zeebe:Output',
        source: 'output-1-source',
        target: undefined
      });
    }));


    it('should NOT keep output (optional)', inject(async function() {

      // given
      const task = await expectSelected('RestTask_optional'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-optional-4', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      const ioMapping = findExtension(businessObject, 'zeebe:IoMapping'),
            outputParameter = findOutputParameter(ioMapping, { source: 'output-2-source' });

      expect(outputParameter).to.not.exist;
    }));

  });


  describe('zeebe:taskHeader', function() {

    it('should display', async function() {

      // when
      await expectSelected('RestTask');

      // then
      const entry = findEntry('custom-entry-com.example.rest-1', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('header-1-value');
    });


    it('should change, setting zeebe:Header (plain)', inject(async function() {

      // given
      const task = await expectSelected('RestTask'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-1', container),
            input = findInput('text', entry);

      changeInput(input, 'foo@bar');

      // then
      const taskHeaders = findExtension(businessObject, 'zeebe:TaskHeaders'),
            header = findTaskHeader(taskHeaders, { key: 'header-1-key' });

      expect(header).to.exist;
      expect(header).to.jsonEqual({
        $type: 'zeebe:Header',
        key: 'header-1-key',
        value: 'foo@bar'
      });
      expect(header.$parent).to.equal(taskHeaders);
    }));


    it('should change, creating zeebe:Header if non-existing', async function() {

      // given
      const task = await expectSelected('RestTask_noData'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-1', container),
            input = findInput('text', entry);

      changeInput(input, 'foo@bar');

      // then
      const taskHeaders = findExtension(businessObject, 'zeebe:TaskHeaders'),
            header = findTaskHeader(taskHeaders, { key: 'header-1-key' });

      // then
      expect(header).to.exist;
      expect(header).to.jsonEqual({
        $type: 'zeebe:Header',
        key: 'header-1-key',
        value: 'foo@bar'
      });
      expect(header.$parent).to.equal(taskHeaders);
    });


    it('should remove if empty value', inject(async function() {

      // given
      const task = await expectSelected('RestTask'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-1', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      const taskHeaders = findExtension(businessObject, 'zeebe:TaskHeaders'),
            header = findTaskHeader(taskHeaders, { key: 'header-1-key' });

      expect(header).not.to.exist;
    }));

  });


  describe('zeebe:property', function() {

    it('should display', async function() {

      // when
      await expectSelected('RestTask');

      // then
      const entry = findEntry('custom-entry-com.example.rest-7', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('property-1-value');
    });


    it('should change, setting zeebe:Property (plain)', inject(async function() {

      // given
      const task = await expectSelected('RestTask'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-7', container),
            input = findInput('text', entry);

      changeInput(input, 'property-1-changed-value');

      // then
      const zeebeProperties = findExtension(businessObject, 'zeebe:Properties'),
            zeebeProperty = findZeebeProperty(zeebeProperties, { name: 'property-1-name' });

      expect(zeebeProperty).to.exist;
      expect(zeebeProperty).to.jsonEqual({
        $type: 'zeebe:Property',
        name: 'property-1-name',
        value: 'property-1-changed-value'
      });
      expect(zeebeProperty.$parent).to.equal(zeebeProperties);
    }));


    it('should change, creating zeebe:Property if non-existing', async function() {

      // given
      const task = await expectSelected('RestTask_noData'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-7', container),
            input = findInput('text', entry);

      changeInput(input, 'property-1-changed-value');

      // then
      const zeebeProperties = findExtension(businessObject, 'zeebe:Properties'),
            zeebeProperty = findZeebeProperty(zeebeProperties, { name: 'property-1-name' });

      // then
      expect(zeebeProperty).to.exist;
      expect(zeebeProperty).to.jsonEqual({
        $type: 'zeebe:Property',
        name: 'property-1-name',
        value: 'property-1-changed-value'
      });
      expect(zeebeProperty.$parent).to.equal(zeebeProperties);
    });


    it('should not commit unchanged property on blur', inject(async function(eventBus) {

      // given
      await expectSelected('RestTask_empty');

      // open the (collapsed) custom properties group to focus the input
      await openGroup(getGroupById('ElementTemplates__CustomProperties', container));

      const entry = findEntry('custom-entry-com.example.rest-7', container),
            input = findInput('text', entry);

      const changedSpy = spy();

      eventBus.on('commandStack.changed', changedSpy);

      // when
      // re-committing the unchanged (empty) value, as save-on-blur does
      await blurInput(input);

      // then
      expect(changedSpy).not.to.have.been.called;
    }));


    it('should keep property (non optional)', inject(async function() {

      // given
      const task = await expectSelected('RestTask'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-7', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      const zeebeProperties = findExtension(businessObject, 'zeebe:Properties'),
            zeebeProperty = findZeebeProperty(zeebeProperties, { name: 'property-1-name' });

      expect(zeebeProperty).to.exist;
      expect(zeebeProperty).to.jsonEqual({
        $type: 'zeebe:Property',
        name: 'property-1-name',
        value: ''
      });
    }));


    it('should not keep property (optional)', inject(async function() {

      // given
      const task = await expectSelected('RestTask_optional'),
            businessObject = getBusinessObject(task);

      // when
      const entry = findEntry('custom-entry-com.example.rest-optional-8', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      const zeebeProperties = findExtension(businessObject, 'zeebe:Properties'),
            zeebeProperty = findZeebeProperty(zeebeProperties, { name: 'property-3-name' });

      // then
      expect(zeebeProperty).not.to.exist;
    }));


    it('should not leak the validation error into the moddle element when clearing a required property', inject(async function() {

      // given
      const task = await expectSelected('RestTask'),
            businessObject = getBusinessObject(task);

      const entry = findEntry('custom-entry-com.example.rest-8', container),
            input = findInput('text', entry);

      // when
      changeInput(input, '');

      // then
      const zeebeProperties = findExtension(businessObject, 'zeebe:Properties'),
            zeebeProperty = findZeebeProperty(zeebeProperties, { name: 'property-required-name' });

      expect(zeebeProperty).to.exist;
      expect(zeebeProperty).to.jsonEqual({
        $type: 'zeebe:Property',
        name: 'property-required-name',
        value: ''
      });
      expect(zeebeProperty.$attrs).to.eql({});
    }));

  });


  describe('configuration edited state', function() {

    it('should treat every bound configuration state as edited', function() {

      const selected = document.createElement('div');
      selected.innerHTML = '<div data-configuration-state="selected"></div>';
      const missing = document.createElement('div');
      missing.innerHTML = '<div data-configuration-state="missing"></div>';
      const loading = document.createElement('div');
      loading.innerHTML = '<div data-configuration-state="loading"></div>';
      const placeholder = document.createElement('div');
      placeholder.innerHTML = '<div data-configuration-state="placeholder"></div>';
      const empty = document.createElement('div');

      expect(isConfigurationChooserEdited(selected)).to.be.true;
      expect(isConfigurationChooserEdited(missing)).to.be.true;
      expect(isConfigurationChooserEdited(loading)).to.be.true;
      expect(isConfigurationChooserEdited(placeholder)).to.be.false;
      expect(isConfigurationChooserEdited(empty)).to.be.false;
    });

  });


  describe('configuration labels', function() {

    it('should use the property label or configuration template name', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-labels',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'destinationConfiguration',
          label: 'Destination AWS credential',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:aws-credential:1',
          binding: {
            type: 'zeebe:property',
            name: 'destinationConfiguration'
          }
        }, {
          id: 'configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:aws-credential:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ],
        configurationTemplates: [ {
          id: 'io.camunda:aws-credential:1',
          kind: 'CREDENTIAL',
          name: 'AWS Credential',
          version: 2,
          properties: []
        } ]
      };

      configurationInstances.setState({
        selectableInstances: [],
        available: true,
        loading: true
      });
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const labeledEntry = findEntry('custom-entry-configuration-labels-0', container),
            fallbackEntry = findEntry('custom-entry-configuration-labels-1', container);

      // then
      expect(domQuery('.bio-properties-panel-label', labeledEntry).textContent).to.equal('Destination AWS credential');
      expect(getConfigurationPlaceholder(labeledEntry).textContent).to.equal('Choose Destination AWS credential');
      expect(domQuery('.bio-properties-panel-label', fallbackEntry).textContent).to.equal('AWS Credential');
      expect(getConfigurationPlaceholder(fallbackEntry).textContent).to.equal('Choose AWS Credential');

      // when
      await act(() => {
        fireEvent.click(getConfigurationPlaceholder(fallbackEntry));
      });

      // then
      const refreshing = domQuery('.bio-properties-panel-configuration-chooser-refreshing', fallbackEntry);

      expect(refreshing.getAttribute('role')).to.equal('status');
      expect(refreshing.textContent).to.contain('Refreshing configurations...');

      // when
      await act(() => {
        configurationInstances.setLoading(false);
      });

      // then
      expect(domQuery('.bio-properties-panel-configuration-chooser-empty', fallbackEntry).textContent).to.equal('No compatible configurations are available in the connected cluster');

      // when
      await act(() => {
        configurationInstances.setSelectableInstances([ {
          name: 'awsProduction',
          metadata: {
            kind: 'CREDENTIAL',
            displayName: 'AWS Production',
            configurationTemplate: 'io.camunda:aws-credential:1',
            configurationTemplateVersion: 2
          }
        } ]);
      });

      clickConfigurationOption(fallbackEntry, 'AWS Production');

      await act(() => {
        configurationInstances.setSelectableInstances([ {
          name: 'awsProduction',
          metadata: {
            kind: 'CREDENTIAL',
            displayName: 'AWS Production',
            configurationTemplate: 'io.camunda:aws-credential:1',
            configurationTemplateVersion: 1
          }
        } ]);
      });

      // then
      expect(getConfigurationMissing(fallbackEntry).textContent).to.contain('AWS Production');

      // when
      await act(() => {
        configurationInstances.setState({
          selectableInstances: [],
          referencedInstances: [ {
            name: 'awsProduction',
            metadata: {
              kind: 'CREDENTIAL',
              displayName: 'AWS Production',
              configurationTemplate: 'io.camunda:other-credential:1',
              configurationTemplateVersion: 2
            }
          } ],
          permissions: {
            update: true
          }
        });
      });

      // then
      const typeMismatch = getConfigurationMissing(fallbackEntry);

      expect(typeMismatch.textContent).to.contain('AWS Production');
      expect(getConfigurationStatus(fallbackEntry).textContent).to.contain('Incompatible configuration type');
      expect(typeMismatch.textContent).not.to.contain('AWS Credential');
      expect(typeMismatch.textContent).not.to.contain('io.camunda:other-credential:1');

      openConfigurationMenu(fallbackEntry);

      expect(getConfigurationMenuItem(fallbackEntry, 'Unset')).to.exist;
    }));


    it('should use the latest configuration template name when the floor definition is not embedded', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-label-fallback',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:aws-credential:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ],
        configurationTemplates: [ {
          id: 'io.camunda:aws-credential:1',
          kind: 'CREDENTIAL',
          name: 'AWS Credential',
          version: 3,
          properties: []
        } ]
      };

      configurationInstances.setState({
        selectableInstances: [],
        available: true
      });
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-label-fallback-0', container);

      // then
      expect(domQuery('.bio-properties-panel-label', entry).textContent).to.equal('AWS Credential');
      expect(getConfigurationPlaceholder(entry).textContent).to.equal('Choose AWS Credential');
    }));


    it('should clear metadata when removing a configuration', inject(async function(elementTemplates, configurationInstances, commandStack) {

      // given
      const element = await expectSelected('RestTask_noData'),
            businessObject = getBusinessObject(element);
      const template = configurationMetadataCleanupTemplates[0];
      const instance = {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      };

      configurationInstances.setSelectableInstances([ instance ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const propertyEntry = findEntry('custom-entry-configuration-metadata-cleanup-0', container),
            inputEntry = findEntry('custom-entry-configuration-metadata-cleanup-1', container);

      await act(() => {
        fireEvent.click(getConfigurationPlaceholder(propertyEntry));
      });
      clickConfigurationOption(propertyEntry, 'Slack Production');

      await act(() => {
        fireEvent.click(getConfigurationPlaceholder(inputEntry));
      });
      clickConfigurationOption(inputEntry, 'Slack Production');

      // when
      clickConfigurationMenuItem(inputEntry, 'Unset');

      // then
      const ioMapping = findExtension(businessObject, 'zeebe:IoMapping');

      expect(findInputParameter(ioMapping, { name: 'inputConfiguration' })).to.jsonEqual({
        $type: 'zeebe:Input',
        source: '',
        target: 'inputConfiguration'
      });

      // when
      clickConfigurationMenuItem(propertyEntry, 'Unset');

      // then
      const zeebeProperties = findExtension(businessObject, 'zeebe:Properties');

      expect(findZeebeProperty(zeebeProperties, { name: 'propertyConfiguration' })).to.jsonEqual({
        $type: 'zeebe:Property',
        name: 'propertyConfiguration',
        value: ''
      });

      commandStack.undo();

      expect(findZeebeProperty(zeebeProperties, { name: 'propertyConfiguration' })).to.jsonEqual({
        $type: 'zeebe:Property',
        name: 'propertyConfiguration',
        value: '=camunda.vars.env.slackProduction',
        modelerConfigurationTemplate: 'io.camunda:slack-connection:1',
        modelerConfigurationName: 'Slack Production'
      });
    }));


    it('should not keep property (optional)', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData'),
            businessObject = getBusinessObject(element);
      const template = configurationMetadataCleanupTemplates[0];
      const instance = {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      };

      configurationInstances.setSelectableInstances([ instance ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const optionalPropertyEntry = findEntry('custom-entry-configuration-metadata-cleanup-2', container);

      await act(() => {
        fireEvent.click(domQuery('.bio-properties-panel-configuration-chooser-card--placeholder', optionalPropertyEntry));
      });
      clickConfigurationOption(optionalPropertyEntry, 'Slack Production');

      // when
      clickConfigurationMenuItem(optionalPropertyEntry, 'Unset');

      // then
      const zeebeProperties = findExtension(businessObject, 'zeebe:Properties');

      expect(findZeebeProperty(zeebeProperties, { name: 'optionalPropertyConfiguration' })).not.to.exist;
    }));


    it('should update metadata when replacing a configuration', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData'),
            businessObject = getBusinessObject(element);
      const template = configurationMetadataCleanupTemplates[0];
      const production = {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      };
      const development = {
        name: 'slackDevelopment',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Development',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      };

      configurationInstances.setSelectableInstances([ production, development ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const propertyEntry = findEntry('custom-entry-configuration-metadata-cleanup-0', container),
            inputEntry = findEntry('custom-entry-configuration-metadata-cleanup-1', container);

      const select = async (entry, name) => {
        await act(() => {
          fireEvent.click(domQuery(
            '.bio-properties-panel-configuration-chooser-card--placeholder, .bio-properties-panel-configuration-chooser-trigger',
            entry
          ));
        });
        clickConfigurationOption(entry, name);
      };

      await select(propertyEntry, 'Slack Production');
      await select(inputEntry, 'Slack Production');
      await select(propertyEntry, 'Slack Development');
      await select(inputEntry, 'Slack Development');

      // then
      const zeebeProperties = findExtension(businessObject, 'zeebe:Properties'),
            ioMapping = findExtension(businessObject, 'zeebe:IoMapping');

      expect(findZeebeProperty(zeebeProperties, { name: 'propertyConfiguration' })).to.jsonEqual({
        $type: 'zeebe:Property',
        name: 'propertyConfiguration',
        value: '=camunda.vars.env.slackDevelopment',
        modelerConfigurationTemplate: 'io.camunda:slack-connection:1',
        modelerConfigurationName: 'Slack Development'
      });
      expect(findInputParameter(ioMapping, { name: 'inputConfiguration' })).to.jsonEqual({
        $type: 'zeebe:Input',
        source: '=camunda.vars.env.slackDevelopment',
        target: 'inputConfiguration',
        modelerConfigurationTemplate: 'io.camunda:slack-connection:1',
        modelerConfigurationName: 'Slack Development'
      });
    }));

  });


  describe('configuration showEntry', function() {

    const template = {
      id: 'configuration-show-entry',
      appliesTo: [ 'bpmn:ServiceTask' ],
      elementType: {
        value: 'bpmn:ServiceTask'
      },
      groups: [ {
        id: 'credentials',
        label: 'Credentials'
      } ],
      properties: [ {
        id: 'stringProperty',
        label: 'String property',
        type: 'String',
        group: 'credentials',
        binding: {
          type: 'zeebe:property',
          name: 'stringProperty'
        }
      }, {
        id: 'configurationProperty',
        label: 'Configuration property',
        type: 'Configuration',
        group: 'credentials',
        configurationTemplate: 'io.camunda:slack-connection:1',
        binding: {
          type: 'zeebe:property',
          name: 'configurationProperty'
        }
      } ],
      configurationTemplates: [ {
        id: 'io.camunda:slack-connection:1',
        kind: 'CREDENTIAL',
        name: 'Slack Connection',
        version: 1,
        properties: []
      } ]
    };

    const STRING_ENTRY_ID = 'custom-entry-configuration-show-entry-credentials-0',
          CONFIGURATION_ENTRY_ID = 'custom-entry-configuration-show-entry-credentials-1',
          GROUP_ID = 'ElementTemplates__CustomProperties-credentials';

    beforeEach(inject(async function(elementTemplates, configurationInstances) {
      const element = await expectSelected('RestTask_noData');

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 1
        }
      } ]);

      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });
    }));


    it('should reveal the collapsed group of a String property', inject(async function(eventBus) {

      // given
      expectGroupOpen(getGroupById(GROUP_ID, container), false);

      // when
      await act(() => {
        eventBus.fire('propertiesPanel.showEntry', { id: STRING_ENTRY_ID });
      });

      // then
      expectGroupOpen(getGroupById(GROUP_ID, container), true);
    }));


    it('should reveal the collapsed group of a Configuration property', inject(async function(eventBus) {

      // given
      expectGroupOpen(getGroupById(GROUP_ID, container), false);

      // when
      await act(() => {
        eventBus.fire('propertiesPanel.showEntry', { id: CONFIGURATION_ENTRY_ID });
      });

      // then
      expectGroupOpen(getGroupById(GROUP_ID, container), true);
    }));


    it('should focus a String property entry', inject(async function(eventBus) {

      // given
      await act(() => {
        eventBus.fire('propertiesPanel.showEntry', { id: STRING_ENTRY_ID });
      });

      const entry = findEntry(STRING_ENTRY_ID, container);

      // when
      const focussed = document.activeElement;

      // then
      expect(entry.contains(focussed)).to.be.true;
    }));


    it('should focus a Configuration property entry', inject(async function(eventBus) {

      // given
      await act(() => {
        eventBus.fire('propertiesPanel.showEntry', { id: CONFIGURATION_ENTRY_ID });
      });

      const entry = findEntry(CONFIGURATION_ENTRY_ID, container);

      // when
      const focussed = document.activeElement;

      // then
      expect(entry.contains(focussed)).to.be.true;
    }));

  });


  describe('configuration references integration', function() {

    const template = {
      id: 'example.com.send-message',
      appliesTo: [ 'bpmn:ServiceTask' ],
      properties: [ {
        id: 'connection',
        label: 'Connection',
        type: 'Configuration',
        configurationTemplate: 'example.com.connection:1',
        binding: {
          type: 'zeebe:input',
          name: 'connection'
        }
      } ]
    };


    it('should show configuration error on chooser', inject(async function(
        elementTemplates, propertiesPanel, eventBus) {

      // given
      const element = await expectSelected('RestTask_noData');

      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
        elementTemplates.setPropertyValue(element, template.properties[0], '=camunda.vars.env.productionConnection');
      });

      // when
      // report a failed check of each configuration at the entry of its reference
      const diagnostics = {};

      for (const { path } of elementTemplates.getConfigurationReferences(element)) {
        diagnostics[ propertiesPanel.getEntryId(element, path) ] = [
          { severity: 'error', message: 'Connection failed' }
        ];
      }

      await act(() => {
        eventBus.fire('propertiesPanel.setDiagnostics', { diagnostics });
      });

      // then
      expectError(findEntry('custom-entry-example.com.send-message-0', container), 'Connection failed');
    }));

  });


  describe('configuration value', function() {

    it('should not resolve an instance from a value that is not a reference', inject(
      async function(elementTemplates, configurationInstances) {

        // given
        const element = await expectSelected('RestTask_noData');
        const template = {
          id: 'example.com.send-message',
          appliesTo: [ 'bpmn:ServiceTask' ],
          properties: [ {
            id: 'connection',
            label: 'Connection',
            type: 'Configuration',
            configurationTemplate: 'example.com.connection:1',
            binding: {
              type: 'zeebe:input',
              name: 'authentication'
            }
          } ]
        };

        configurationInstances.setState({
          selectableInstances: [],
          referencedInstances: [ {
            name: 'productionConnection',
            metadata: {
              kind: 'CREDENTIAL',
              displayName: 'Production connection',
              configurationTemplate: 'example.com.other-connection:1',
              configurationTemplateVersion: 1
            }
          } ],
          available: true
        });
        elementTemplates.set([ ...templates, template ]);

        await act(() => {
          elementTemplates.applyTemplate(element, template);
        });

        // when
        // a plain value, e.g. edited in the XML, names no configuration
        await act(() => {
          elementTemplates.setPropertyValue(element, template.properties[0], 'productionConnection');
        });

        // then
        const entry = findEntry('custom-entry-example.com.send-message-0', container);

        expect(getConfigurationMissing(entry).textContent).to.contain('productionConnection');
        expect(getConfigurationMissing(entry).textContent).not.to.contain('Production connection');
        expect(getConfigurationStatus(entry).textContent).to.equal('Configuration not found');
      }
    ));

  });


  describe('configuration constraints', function() {

    const template = configurationConstraintsTemplates[0];

    const TEXT_ENTRY_ID = 'custom-entry-io.camunda.examples.ConfigurationConstraints.v1-0',
          CONFIGURATION_ENTRY_ID = 'custom-entry-io.camunda.examples.ConfigurationConstraints.v1-1';

    const awsProduction = {
      name: 'awsProduction',
      metadata: {
        kind: 'CREDENTIAL',
        displayName: 'AWS Production',
        configurationTemplate: 'io.camunda:aws-credential:1',
        configurationTemplateVersion: 1
      }
    };

    beforeEach(inject(async function(elementTemplates, configurationInstances) {
      const element = await expectSelected('RestTask_noData');

      configurationInstances.setSelectableInstances([]);

      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });
    }));


    it('should reject an empty String property', async function() {

      // when
      const entry = findEntry(TEXT_ENTRY_ID, container);

      // then
      expectError(entry, 'Required text must not be empty.');
    });


    it('should reject an empty Configuration property', async function() {

      // when
      const entry = findEntry(CONFIGURATION_ENTRY_ID, container);

      // then
      expectError(entry, 'Required configuration must not be empty.');
      expect(domClasses(entry).contains('has-error')).to.be.true;
    });


    it('should accept a selected Configuration property', inject(async function(configurationInstances) {

      // given
      await act(() => {
        configurationInstances.setSelectableInstances([ awsProduction ]);
      });

      const entry = findEntry(CONFIGURATION_ENTRY_ID, container);

      await act(() => {
        fireEvent.click(getConfigurationPlaceholder(entry));
      });

      // when
      await act(() => {
        fireEvent.click(getConfigurationRow(entry));
      });

      // then
      expectValid(findEntry(CONFIGURATION_ENTRY_ID, container));
    }));


    it('should render an external error on a Configuration property', inject(async function(eventBus) {

      // when
      await act(() => {
        eventBus.fire('propertiesPanel.setErrors', {
          errors: {
            [ CONFIGURATION_ENTRY_ID ]: 'Configuration is not available on the cluster.'
          }
        });
      });

      // then
      expectError(
        findEntry(CONFIGURATION_ENTRY_ID, container),
        'Configuration is not available on the cluster.'
      );
    }));

  });


  describe('configuration', function() {

    it('should store metadata on zeebe:Property', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData'),
            businessObject = getBusinessObject(element);
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      } ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      expect(placeholder.textContent).to.equal('Choose Configuration');

      // when
      await act(() => {
        fireEvent.click(placeholder);
      });

      await waitFor(() => {
        expect(getConfigurationRow(container)).to.exist;
      });

      fireEvent.keyDown(getConfigurationOption(container, 'Slack Production'), {
        key: ' '
      });

      // then
      const zeebeProperties = findExtension(businessObject, 'zeebe:Properties'),
            zeebeProperty = findZeebeProperty(zeebeProperties, { name: 'configuration' });

      expect(zeebeProperty).to.jsonEqual({
        $type: 'zeebe:Property',
        name: 'configuration',
        value: '=camunda.vars.env.slackProduction',
        modelerConfigurationTemplate: 'io.camunda:slack-connection:1',
        modelerConfigurationName: 'Slack Production'
      });

      // when
      // when
      fireEvent.click(getConfigurationTrigger(entry));

      // then
      expect(getConfigurationPopover(entry)).to.exist;

    }));


    it('should NOT unset when re-choosing the current selection', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData'),
            businessObject = getBusinessObject(element);
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      } ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container);

      await act(() => {
        fireEvent.click(getConfigurationPlaceholder(entry));
      });
      clickConfigurationOption(entry, 'Slack Production');

      // re-open the dropdown on the now selected configuration
      const trigger = await waitFor(() => {
        const node = getConfigurationTrigger(entry);

        expect(node).to.exist;

        return node;
      });

      await act(() => {
        fireEvent.click(trigger);
      });

      await waitFor(() => {
        expect(getConfigurationRow(entry)).to.exist;
      });

      // when re-choosing the already selected instance
      clickConfigurationOption(entry, 'Slack Production');

      // then the selection is preserved (NOOP, not toggled off)
      const zeebeProperties = findExtension(businessObject, 'zeebe:Properties'),
            zeebeProperty = findZeebeProperty(zeebeProperties, { name: 'configuration' });

      expect(zeebeProperty).to.jsonEqual({
        $type: 'zeebe:Property',
        name: 'configuration',
        value: '=camunda.vars.env.slackProduction',
        modelerConfigurationTemplate: 'io.camunda:slack-connection:1',
        modelerConfigurationName: 'Slack Production'
      });

      // and the popover is closed
      expect(getConfigurationPopover(entry)).not.to.exist;
    }));


    it('should close the popover when clicking the open trigger', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      } ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container);

      await act(() => {
        fireEvent.click(getConfigurationPlaceholder(entry));
      });
      clickConfigurationOption(entry, 'Slack Production');

      const trigger = await waitFor(() => {
        const node = getConfigurationTrigger(entry);

        expect(node).to.exist;

        return node;
      });

      // when opening the dropdown
      await act(() => {
        fireEvent.click(trigger);
      });

      await waitFor(() => {
        expect(getConfigurationPopover(entry)).to.exist;
      });

      // then clicking the open trigger closes it (canonical dropdown behavior).
      // Its mousedown is prevented so the popover does not dismiss-then-reopen
      // when focus would otherwise shift to the trigger.
      const mousedown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });

      trigger.dispatchEvent(mousedown);

      expect(mousedown.defaultPrevented).to.be.true;

      await act(() => {
        fireEvent.click(trigger);
      });

      expect(getConfigurationPopover(entry)).not.to.exist;
    }));


    it('should move focus to the trigger after selecting', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      } ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      await act(() => {
        fireEvent.click(placeholder);
      });

      await waitFor(() => {
        expect(getConfigurationRow(container)).to.exist;
      });

      // spy on focus to observe which trigger receives focus (headless
      // browsers do not reliably move document.activeElement)
      const focusSpy = spy(HTMLElement.prototype, 'focus');

      try {

        // when
        await act(() => {
          fireEvent.keyDown(getConfigurationRow(container), {
            key: ' '
          });
        });

        // then
        // focus moves to the freshly rendered trigger, not the removed placeholder
        await waitFor(() => {
          const trigger = getConfigurationTrigger(entry);

          expect(trigger).to.exist;
          expect(focusSpy.getCalls().some((call) => call.thisValue === trigger)).to.be.true;
        });
      } finally {
        focusSpy.restore();
      }
    }));


    it('should restore focus to the trigger when closing via keyboard', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      } ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      await act(() => {
        fireEvent.click(placeholder);
      });

      const listbox = await waitFor(() => {
        const node = domQuery('[role="listbox"]', container);

        expect(node).to.exist;

        return node;
      });

      const focusSpy = spy(placeholder, 'focus');

      // when
      await act(() => {
        fireEvent.keyDown(listbox, { key: 'Escape' });
      });

      // then
      await waitFor(() => {
        expect(getConfigurationPopover(entry)).not.to.exist;
        expect(focusSpy).to.have.been.called;
      });

      focusSpy.restore();
    }));


    it('should reach the create action via keyboard navigation', inject(async function(elementTemplates, eventBus, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const property = {
        id: 'configuration',
        label: 'Configuration',
        type: 'Configuration',
        configurationTemplate: 'io.camunda:slack-connection:1',
        configurationTemplateVersion: 2,
        binding: {
          type: 'zeebe:property',
          name: 'configuration'
        }
      };
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ property ]
      };
      const createSpy = spy();

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      } ]);
      configurationInstances.setState({
        permissions: {
          create: true
        }
      });
      eventBus.on('configuration.create', createSpy);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      await act(() => {
        fireEvent.click(placeholder);
      });

      const listbox = await waitFor(() => {
        const node = domQuery('[role="listbox"]', container);

        expect(node).to.exist;

        return node;
      });

      const createOption = getConfigurationCreate(entry);

      expect(createOption).to.exist;

      // when
      // arrow down from the single instance to the create action, then activate
      await act(() => {
        fireEvent.keyDown(listbox, { key: 'ArrowDown' });
      });

      // then
      await waitFor(() => {
        expect(listbox.getAttribute('aria-activedescendant')).to.equal(createOption.id);
      });

      // when
      await act(() => {
        fireEvent.keyDown(listbox, { key: 'Enter' });
      });

      // then
      expect(createSpy).to.have.been.calledOnce;
    }));


    it('should dismiss the popover when focus leaves it', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      } ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      await act(() => {
        fireEvent.click(placeholder);
      });

      const popover = await waitFor(() => {
        const node = getConfigurationPopover(entry);

        expect(node).to.exist;

        return node;
      });

      const focusSpy = spy(placeholder, 'focus');

      const listbox = domQuery('[role="listbox"]', popover);

      // when
      // focus moves from the inner listbox to an element outside of the popover;
      // real browsers fire a bubbling `focusout` in this case
      await act(() => {
        listbox.dispatchEvent(new FocusEvent('focusout', {
          bubbles: true,
          relatedTarget: document.body
        }));
      });

      // then
      await waitFor(() => {
        expect(getConfigurationPopover(entry)).not.to.exist;
      });

      // focus is not forced back onto the trigger
      expect(focusSpy).not.to.have.been.called;

      focusSpy.restore();
    }));


    it('should keep the empty popover keyboard-operable', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      // no compatible instances and no create permission
      configurationInstances.setState({
        selectableInstances: [],
        available: true,
        loading: false
      });
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      // when
      await act(() => {
        fireEvent.click(placeholder);
      });

      const popover = await waitFor(() => {
        const node = getConfigurationPopover(entry);

        expect(node).to.exist;

        return node;
      });

      // then
      // the popover exposes a listbox the trigger points to, even without options
      const listbox = domQuery('[role="listbox"]', popover);

      expect(listbox).to.exist;
      expect(listbox.id).to.equal(placeholder.getAttribute('aria-controls'));

      // and the empty message is still announced
      expect(domQuery('.bio-properties-panel-configuration-chooser-empty', popover).textContent)
        .to.equal('No compatible configurations are available in the connected cluster');

      // and the popover can be closed via keyboard, returning focus to the trigger
      const focusSpy = spy(placeholder, 'focus');

      await act(() => {
        fireEvent.keyDown(listbox, { key: 'Escape' });
      });

      // then
      await waitFor(() => {
        expect(getConfigurationPopover(entry)).not.to.exist;
        expect(focusSpy).to.have.been.called;
      });

      focusSpy.restore();
    }));


    it('should open the actions menu (not the chooser) when activating it via keyboard', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      } ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      // select an instance so the selected card (with its actions menu) renders
      await act(() => {
        fireEvent.click(placeholder);
      });

      await waitFor(() => {
        expect(getConfigurationRow(container)).to.exist;
      });

      await act(() => {
        fireEvent.keyDown(getConfigurationRow(container), {
          key: ' '
        });
      });

      const card = await waitFor(() => {
        const node = getConfigurationSelected(entry);

        expect(node).to.exist;

        return node;
      });

      const menuButton = getConfigurationMenuButton(card);

      // when
      // the actions menu button (nested inside the card) is activated via keyboard
      await act(() => {
        fireEvent.keyDown(menuButton, { key: 'Enter' });
      });

      // then
      // the chooser popover is not opened by the nested activation
      expect(getConfigurationPopover(entry)).not.to.exist;

      // and the actions menu opens (native button activation)
      await act(() => {
        fireEvent.click(menuButton);
      });

      expect(getConfigurationContextMenu(entry)).to.exist;
      expect(getConfigurationPopover(entry)).not.to.exist;
    }));


    it('should expose the actions menu as a keyboard-operable menu', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      } ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      // select an instance so the selected card (with its actions menu) renders
      await act(() => {
        fireEvent.click(placeholder);
      });

      await waitFor(() => {
        expect(getConfigurationRow(container)).to.exist;
      });

      await act(() => {
        fireEvent.keyDown(getConfigurationRow(container), {
          key: ' '
        });
      });

      const menuButton = await waitFor(() => {
        const node = getConfigurationMenuButton(entry);

        expect(node).to.exist;

        return node;
      });

      // grant update permission so the menu has more than one item (Edit + Remove)
      await act(() => {
        configurationInstances.setState({
          permissions: {
            update: true
          }
        });
      });

      // the trigger advertises a menu popup
      expect(menuButton.getAttribute('aria-haspopup')).to.equal('menu');

      // when
      // the menu is opened via the arrow keys
      await act(() => {
        fireEvent.keyDown(menuButton, { key: 'ArrowDown' });
      });

      const menu = await waitFor(() => {
        const node = getConfigurationContextMenu(entry);

        expect(node).to.exist;

        return node;
      });

      // then
      // it has menu semantics
      expect(menu.getAttribute('role')).to.equal('menu');

      const menuItems = getConfigurationContextMenuItems(entry);

      menuItems.forEach(item => {
        expect(item.getAttribute('role')).to.equal('menuitem');
      });

      // and the first item is the active (tabbable) item
      expect(menuItems[0].getAttribute('tabindex')).to.equal('0');
      expect(menuItems[1].getAttribute('tabindex')).to.equal('-1');

      // when
      // navigating down with the keyboard
      await act(() => {
        fireEvent.keyDown(menu, { key: 'ArrowDown' });
      });

      // then
      // the active (tabbable) item moves to the next one (roving focus)
      await waitFor(() => {
        expect(menuItems[1].getAttribute('tabindex')).to.equal('0');
      });
      expect(menuItems[0].getAttribute('tabindex')).to.equal('-1');

      // when
      // pressing Escape (spy on focus, since headless browsers do not reliably
      // move document.activeElement)
      const focusSpy = spy(menuButton, 'focus');

      await act(() => {
        fireEvent.keyDown(menu, { key: 'Escape' });
      });

      // then
      // the menu closes and focus returns to the trigger button
      await waitFor(() => {
        expect(getConfigurationContextMenu(entry)).not.to.exist;
      });

      expect(focusSpy).to.have.been.called;

      focusSpy.restore();
    }));


    it('should open the actions menu with the last item active on ArrowUp', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      } ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      // select an instance so the selected card (with its actions menu) renders
      await act(() => {
        fireEvent.click(placeholder);
      });

      await waitFor(() => {
        expect(getConfigurationRow(container)).to.exist;
      });

      await act(() => {
        fireEvent.keyDown(getConfigurationRow(container), {
          key: ' '
        });
      });

      const menuButton = await waitFor(() => {
        const node = getConfigurationMenuButton(entry);

        expect(node).to.exist;

        return node;
      });

      // grant update permission so the menu has more than one item (Edit + Remove)
      await act(() => {
        configurationInstances.setState({
          permissions: {
            update: true
          }
        });
      });

      // when
      // the menu is opened via ArrowUp
      await act(() => {
        fireEvent.keyDown(menuButton, { key: 'ArrowUp' });
      });

      await waitFor(() => {
        expect(getConfigurationContextMenu(entry)).to.exist;
      });

      // then
      // the last item is the active (tabbable) one
      const menuItems = getConfigurationContextMenuItems(entry);

      expect(menuItems.length).to.be.above(1);
      expect(menuItems[menuItems.length - 1].getAttribute('tabindex')).to.equal('0');
      expect(menuItems[0].getAttribute('tabindex')).to.equal('-1');
    }));


    it('should store metadata on zeebe:Input', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData'),
            businessObject = getBusinessObject(element);
      const template = {
        id: 'configuration-input',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:input',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      } ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-input-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      await act(() => {
        fireEvent.click(placeholder);
      });

      await waitFor(() => {
        expect(getConfigurationRow(container)).to.exist;
      });

      clickConfigurationOption(container, 'Slack Production');

      // then
      const ioMapping = findExtension(businessObject, 'zeebe:IoMapping'),
            inputParameter = findInputParameter(ioMapping, { name: 'configuration' });

      expect(inputParameter).to.jsonEqual({
        $type: 'zeebe:Input',
        source: '=camunda.vars.env.slackProduction',
        target: 'configuration',
        modelerConfigurationTemplate: 'io.camunda:slack-connection:1',
        modelerConfigurationName: 'Slack Production'
      });

    }));


    it('should hide creation and show only the remove action for an offline configuration', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      template.configurationTemplates = [ {
        id: 'io.camunda:slack-connection:1',
        kind: 'CREDENTIAL',
        name: 'Slack Connection',
        version: 2,
        properties: [],
        icon: {
          contents: 'data:image/svg+xml;base64,offline-icon'
        }
      } ];

      configurationInstances.setSelectableInstances([ {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      } ]);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      await act(() => {
        fireEvent.click(placeholder);
      });
      clickConfigurationOption(entry, 'Slack Production');

      await act(() => {
        configurationInstances.setState({
          selectableInstances: [],
          available: false,
          unavailableMessage: 'No cluster selected'
        });
      });

      await waitFor(() => {
        expect(getConfigurationSelected(entry)).to.exist;
        expect(domQuery('.bio-properties-panel-configuration-chooser-card--offline', entry)).to.exist;
        expect(domQuery('.bio-properties-panel-configuration-chooser-logo', entry).getAttribute('src')).to.equal('data:image/svg+xml;base64,offline-icon');

        // card keeps the stable identity (variable name), not the transient message
        expect(domQuery('.bio-properties-panel-configuration-chooser-subtitle', entry).textContent).to.equal('slackProduction');

        // the cluster status is surfaced as an informational notice below the card
        const status = getConfigurationStatus(entry);

        expect(domClasses(entry).contains('has-warning')).to.be.false;
        expect(domQuery('.bio-properties-panel-info', status)).to.exist;
        expect(status.textContent).to.equal('No cluster selected');

        expect(getConfigurationMissing(entry)).not.to.exist;
      });

      fireEvent.click(getConfigurationSelected(entry));

      expect(getConfigurationPopover(entry)).not.to.exist;
      expect(getConfigurationCreate(entry)).not.to.exist;

      // when
      openConfigurationMenu(entry);

      // then
      expect(getConfigurationMenuItem(entry, 'Unset')).to.exist;
    }));


    it('should show a static loading state for a selected configuration', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setState({
        selectableInstances: [ {
          name: 'slackProduction',
          metadata: {
            kind: 'CREDENTIAL',
            displayName: 'Slack Production',
            configurationTemplate: 'io.camunda:slack-connection:1',
            configurationTemplateVersion: 2
          }
        } ],
        available: true
      });
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container);

      await act(() => {
        fireEvent.click(getConfigurationPlaceholder(entry));
      });
      clickConfigurationOption(entry, 'Slack Production');

      // when
      await act(() => {
        configurationInstances.setState({
          selectableInstances: [],
          loading: true
        });
      });

      // then
      // loading reuses the plain identity card (no distinct loading skin and no
      // screen-reader-only busy signal) showing the cached identity — it is
      // indistinguishable from the resolved card
      const loading = domQuery('.bio-properties-panel-configuration-chooser-card', entry);

      expect(loading).to.exist;
      expect(loading.textContent).to.contain('Slack Production');
      expect(loading.textContent).to.contain('slackProduction');
      expect(loading.getAttribute('aria-busy')).not.to.exist;
      expect(loading.getAttribute('role')).not.to.exist;
      expect(domQuery('.bio-properties-panel-configuration-chooser-card--loading', entry)).not.to.exist;
    }));


    it('should show the host-provided unavailable message for an unselected configuration', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setState({
        selectableInstances: [ {
          name: 'slackProduction',
          metadata: {
            kind: 'CREDENTIAL',
            displayName: 'Slack Production',
            configurationTemplate: 'io.camunda:slack-connection:1',
            configurationTemplateVersion: 2
          }
        } ],
        available: true,
        error: false
      });
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      await act(() => {
        fireEvent.click(placeholder);
      });

      expect(getConfigurationPopover(entry)).to.exist;

      // when
      await act(() => {
        configurationInstances.setState({
          available: false,
          unavailableMessage: 'No cluster selected'
        });
      });

      // then
      const status = getConfigurationStatus(entry);

      expect(placeholder.disabled).to.be.true;
      expect(placeholder.getAttribute('aria-describedby')).to.equal('custom-entry-configuration-property-0-status');
      expect(domQuery('.bio-properties-panel-info', status)).to.exist;
      expect(status.textContent).to.equal('No cluster selected');
      expect(getConfigurationPopover(entry)).not.to.exist;
    }));


    it('should fall back to a default unavailable message when the host omits one', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      // when
      await act(() => {
        configurationInstances.setState({
          available: false,
          unavailableMessage: null
        });
      });

      // then
      const status = getConfigurationStatus(entry);

      expect(placeholder.disabled).to.be.true;
      expect(placeholder.getAttribute('aria-describedby')).to.equal('custom-entry-configuration-property-0-status');
      expect(domQuery('.bio-properties-panel-info', status)).to.exist;
      expect(domQuery('.bio-properties-panel-diagnostic-icon', status)).to.exist;
      expect(status.textContent).to.equal('No cluster connected');
    }));


    it('should show an error message for an unselected configuration when loading fails', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setState({
        available: true,
        error: true
      });
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry),
            status = getConfigurationStatus(entry);

      // then
      expect(placeholder.disabled).to.be.true;
      expect(placeholder.getAttribute('aria-describedby')).to.equal('custom-entry-configuration-property-0-status');
      expect(domClasses(entry).contains('has-warning')).to.be.true;
      expect(domQuery('.bio-properties-panel-warning', status)).to.exist;
      expect(status.textContent).to.equal('Could not load configurations');

      // when
      await act(() => {
        configurationInstances.setState({
          error: false
        });
      });

      // then
      expect(placeholder.disabled).to.be.false;
      expect(domClasses(entry).contains('has-warning')).to.be.false;
      expect(getConfigurationStatus(entry)).not.to.exist;
    }));


    it('should distinguish a missing configuration from a load error', inject(async function(elementTemplates, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ {
          id: 'configuration',
          label: 'Configuration',
          type: 'Configuration',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2,
          binding: {
            type: 'zeebe:property',
            name: 'configuration'
          }
        } ]
      };

      configurationInstances.setState({
        selectableInstances: [ {
          name: 'slackProduction',
          metadata: {
            kind: 'CREDENTIAL',
            displayName: 'Slack Production',
            configurationTemplate: 'io.camunda:slack-connection:1',
            configurationTemplateVersion: 2
          }
        } ],
        available: true
      });
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container);

      await act(() => {
        fireEvent.click(getConfigurationPlaceholder(entry));
      });
      clickConfigurationOption(entry, 'Slack Production');

      // when - successful empty response
      await act(() => {
        configurationInstances.setState({
          selectableInstances: [],
          error: false
        });
      });

      // then
      expect(entry.textContent).to.contain('Not found on cluster');
      expect(entry.textContent).not.to.contain('Could not load configurations');

      openConfigurationMenu(entry);

      expect(getConfigurationContextMenu(entry)).to.exist;

      // when - failed response
      await act(() => {
        configurationInstances.setState({
          error: true,
          permissions: {
            create: false,
            update: false
          }
        });
      });

      // then
      const error = domQuery('.bio-properties-panel-configuration-chooser-card--error', entry);

      expect(error).to.exist;

      // the card keeps the configuration identity
      expect(error.textContent).to.contain('Slack Production');

      // the load error is surfaced as a standard error field below the card
      const errorStatus = getConfigurationStatus(entry);

      expect(errorStatus).to.exist;
      expect(domQuery('.bio-properties-panel-warning', errorStatus)).to.exist;
      expect(errorStatus.textContent).to.contain('Could not load configurations');

      expect(entry.textContent).not.to.contain('Not found on cluster');
      expect(getConfigurationContextMenu(entry)).not.to.exist;

      fireEvent.click(error);

      expect(getConfigurationPopover(entry)).not.to.exist;

      openConfigurationMenu(entry);

      expect(getConfigurationMenuItem(entry, 'Unset')).to.exist;
    }));


    it('should fire configuration.create', inject(async function(elementTemplates, eventBus, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const property = {
        id: 'configuration',
        label: 'Configuration',
        type: 'Configuration',
        configurationTemplate: 'io.camunda:slack-connection:1',
        configurationTemplateVersion: 2,
        binding: {
          type: 'zeebe:property',
          name: 'configuration'
        }
      };
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ property ]
      };
      const createSpy = spy();

      configurationInstances.setState({
        available: true
      });
      eventBus.on('configuration.create', createSpy);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container),
            placeholder = getConfigurationPlaceholder(entry);

      // when
      await act(() => {
        fireEvent.click(placeholder);
      });

      expect(getConfigurationCreate(entry)).not.to.exist;

      await act(() => {
        configurationInstances.setState({
          permissions: {
            create: true
          }
        });
      });

      await waitFor(() => {
        expect(getConfigurationCreate(entry)).to.exist;
      });

      fireEvent.click(getConfigurationCreate(entry));

      // then
      expect(createSpy).to.have.been.calledOnce;
      const [ event ] = createSpy.firstCall.args;

      expect(event.element).to.equal(element);
      expect(event.property).to.equal(property);
      expect(event.configurationTemplate).to.equal('io.camunda:slack-connection:1');
      expect(event.configurationTemplateVersion).to.equal(2);
      expect(getConfigurationPopover(entry)).to.not.exist;
    }));


    it('should select a compatible configuration.created instance', inject(async function(elementTemplates, eventBus, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData'),
            businessObject = getBusinessObject(element);
      const property = {
        id: 'configuration',
        label: 'Configuration',
        type: 'Configuration',
        configurationTemplate: 'io.camunda:slack-connection:1',
        configurationTemplateVersion: 2,
        binding: {
          type: 'zeebe:property',
          name: 'configuration'
        }
      };
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ property ]
      };
      const instance = {
        name: 'newSlack',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'New Slack',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      };

      configurationInstances.setState({
        available: true
      });
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      // when - incompatible completion for this chooser
      await act(() => {
        eventBus.fire('configuration.created', {
          element,
          property,
          instance: {
            ...instance,
            metadata: {
              ...instance.metadata,
              configurationTemplateVersion: 1
            }
          }
        });
      });

      // then
      let zeebeProperties = findExtension(businessObject, 'zeebe:Properties');

      expect(findZeebeProperty(zeebeProperties, { name: 'configuration' }).value).not.to.equal('=camunda.vars.env.newSlack');

      // when - compatible completion for another chooser
      await act(() => {
        eventBus.fire('configuration.created', {
          element,
          property: {
            ...property,
            id: 'otherConfiguration'
          },
          instance
        });
      });

      // then
      zeebeProperties = findExtension(businessObject, 'zeebe:Properties');

      expect(findZeebeProperty(zeebeProperties, { name: 'configuration' }).value).not.to.equal('=camunda.vars.env.newSlack');

      // when - compatible completion for this chooser, reconstructed by the host
      await act(() => {
        eventBus.fire('configuration.created', {
          element: {
            id: element.id
          },
          property: { ...property },
          instance
        });
      });

      // then
      zeebeProperties = findExtension(businessObject, 'zeebe:Properties');
      const zeebeProperty = findZeebeProperty(zeebeProperties, { name: 'configuration' });

      expect(zeebeProperty).to.jsonEqual({
        $type: 'zeebe:Property',
        name: 'configuration',
        value: '=camunda.vars.env.newSlack',
        modelerConfigurationTemplate: 'io.camunda:slack-connection:1',
        modelerConfigurationName: 'New Slack'
      });
    }));


    it('should fire configuration.edit when update is permitted', inject(async function(elementTemplates, eventBus, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const property = {
        id: 'configuration',
        label: 'Configuration',
        type: 'Configuration',
        configurationTemplate: 'io.camunda:slack-connection:1',
        configurationTemplateVersion: 2,
        binding: {
          type: 'zeebe:property',
          name: 'configuration'
        }
      };
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ property ]
      };
      const instance = {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      };
      const editSpy = spy();

      configurationInstances.setState({
        selectableInstances: [ instance ],
        available: true
      });
      eventBus.on('configuration.edit', editSpy);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container);

      await act(() => {
        fireEvent.click(getConfigurationPlaceholder(entry));
      });
      clickConfigurationOption(entry, 'Slack Production');
      openConfigurationMenu(entry);

      expect(getConfigurationMenuItem(entry, 'Unset')).to.exist;

      await act(() => {
        configurationInstances.setState({
          permissions: {
            update: true
          }
        });
      });

      const edit = getConfigurationMenuItem(entry, 'Edit');

      // when
      fireEvent.click(edit);

      // then
      expect(editSpy).to.have.been.calledOnce;
      const [ event ] = editSpy.firstCall.args;

      expect(event.element).to.equal(element);
      expect(event.property).to.equal(property);
      expect(event.instance).to.equal(instance);
      expect(event.configurationTemplate).to.equal('io.camunda:slack-connection:1');
      expect(event.configurationTemplateVersion).to.equal(2);
    }));


    it('should fire configuration.upgrade for a resolved below-floor instance', inject(async function(elementTemplates, eventBus, configurationInstances) {

      // given
      const element = await expectSelected('RestTask_noData');
      const property = {
        id: 'configuration',
        label: 'Configuration',
        type: 'Configuration',
        configurationTemplate: 'io.camunda:slack-connection:1',
        configurationTemplateVersion: 2,
        binding: {
          type: 'zeebe:property',
          name: 'configuration'
        }
      };
      const template = {
        id: 'configuration-property',
        appliesTo: [ 'bpmn:ServiceTask' ],
        elementType: {
          value: 'bpmn:ServiceTask'
        },
        properties: [ property ]
      };
      const compatibleInstance = {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      };
      const outdatedInstance = {
        name: 'slackProduction',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Production',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 1
        }
      };
      const selectableInstance = {
        name: 'slackDevelopment',
        metadata: {
          kind: 'CREDENTIAL',
          displayName: 'Slack Development',
          configurationTemplate: 'io.camunda:slack-connection:1',
          configurationTemplateVersion: 2
        }
      };
      const upgradeSpy = spy();

      configurationInstances.setState({
        selectableInstances: [ compatibleInstance ],
        available: true,
        permissions: {
          update: true
        }
      });
      eventBus.on('configuration.upgrade', upgradeSpy);
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry('custom-entry-configuration-property-0', container);

      await act(() => {
        fireEvent.click(getConfigurationPlaceholder(entry));
      });
      clickConfigurationOption(entry, 'Slack Production');

      await act(() => {

        configurationInstances.setState({

          // The compatible search result and the directly resolved bound
          // instance are separate host inputs.
          selectableInstances: [ selectableInstance ],
          referencedInstances: [ outdatedInstance ]
        });
      });

      const missing = getConfigurationMissing(entry);

      expect(missing).to.exist;
      expect(getConfigurationStatus(entry).textContent).to.contain('Version 1 · Requires version 2+');

      fireEvent.click(getConfigurationTrigger(missing));

      const rows = getConfigurationRows(entry);

      expect(rows).to.have.length(1);
      expect(rows[0].textContent).to.contain('Slack Development');
      expect(rows[0].textContent).not.to.contain('Slack Production');

      openConfigurationMenu(entry);

      const upgrade = getConfigurationMenuItem(entry, 'Upgrade');

      // when
      fireEvent.click(upgrade);

      // then
      expect(upgradeSpy).to.have.been.calledOnce;
      const [ event ] = upgradeSpy.firstCall.args;

      expect(event.element).to.equal(element);
      expect(event.property).to.equal(property);
      expect(event.instance).to.equal(outdatedInstance);
      expect(event.configurationTemplate).to.equal('io.camunda:slack-connection:1');
      expect(event.configurationTemplateVersion).to.equal(2);
    }));

  });


  describe('configuration diagnostics', function() {

    const template = {
      id: 'example.com.configuration-property',
      appliesTo: [ 'bpmn:ServiceTask' ],
      elementType: {
        value: 'bpmn:ServiceTask'
      },
      properties: [ {
        id: 'configuration',
        label: 'Configuration',
        type: 'Configuration',
        configurationTemplate: 'example.com.connection:1',
        configurationTemplateVersion: 1,
        binding: {
          type: 'zeebe:property',
          name: 'configuration'
        }
      } ]
    };

    const ENTRY_ID = 'custom-entry-example.com.configuration-property-0';

    const instance = {
      name: 'productionConnection',
      metadata: {
        kind: 'CREDENTIAL',
        displayName: 'Production connection',
        configurationTemplate: 'example.com.connection:1',
        configurationTemplateVersion: 1
      }
    };

    async function selectConfiguration(elementTemplates, configurationInstances) {
      const element = await expectSelected('RestTask_noData');

      configurationInstances.setState({
        selectableInstances: [ instance ],
        referencedInstances: [ instance ],
        available: true
      });
      elementTemplates.set([ ...templates, template ]);

      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });

      const entry = findEntry(ENTRY_ID, container);

      await act(() => {
        fireEvent.click(getConfigurationPlaceholder(entry));
      });
      clickConfigurationOption(entry, 'Production connection');

      await waitFor(() => {
        expect(getConfigurationSelected(entry)).to.exist;
      });

      return entry;
    }

    function setDiagnostics(eventBus, diagnostics) {
      return act(() => {
        eventBus.fire('propertiesPanel.setDiagnostics', {
          diagnostics: diagnostics ? { [ ENTRY_ID ]: diagnostics } : {}
        });
      });
    }


    it('should show nothing without diagnostics', inject(async function(elementTemplates, configurationInstances) {

      // when
      const entry = await selectConfiguration(elementTemplates, configurationInstances);

      // then
      expectNoDiagnostic(entry);
      expect(getConfigurationStatus(entry)).not.to.exist;
    }));


    it('should show warning', inject(async function(elementTemplates, configurationInstances, eventBus) {

      // given
      const entry = await selectConfiguration(elementTemplates, configurationInstances);

      // when
      await setDiagnostics(eventBus, [
        { severity: 'warning', message: 'The service rate-limits this token.' }
      ]);

      // then
      const diagnostic = getConfigurationDiagnostic(entry);
      const warning = domQuery('.bio-properties-panel-warning', diagnostic);

      expect(warning).to.exist;
      expect(warning.textContent).to.equal('The service rate-limits this token.');

      expect(getConfigurationSelected(entry)).to.exist;
      expect(getConfigurationTrigger(entry).getAttribute('aria-describedby')).to.equal(diagnostic.id);
      expect(entry.classList.contains('has-warning')).to.be.true;
      expect(entry.classList.contains('has-error')).to.be.false;
    }));


    it('should show error', inject(async function(elementTemplates, configurationInstances, eventBus) {

      // given
      const entry = await selectConfiguration(elementTemplates, configurationInstances);

      // when
      await setDiagnostics(eventBus, [
        { severity: 'error', message: 'The service rejected the token. Edit the credential to fix it.' }
      ]);

      // then
      expectError(entry, 'The service rejected the token. Edit the credential to fix it.');

      expect(getConfigurationSelected(entry)).to.exist;
      expect(getConfigurationTrigger(entry).getAttribute('aria-describedby')).to.equal(getConfigurationDiagnostic(entry).id);
      expect(entry.classList.contains('has-error')).to.be.true;
      expect(entry.classList.contains('has-warning')).to.be.false;
    }));


    it('should show most severe diagnostic', inject(async function(elementTemplates, configurationInstances, eventBus) {

      // given
      const entry = await selectConfiguration(elementTemplates, configurationInstances);

      // when
      await setDiagnostics(eventBus, [
        { severity: 'info', message: 'Checked a minute ago.' },
        { severity: 'error', message: 'The service rejected the token' },
        { severity: 'warning', message: 'The service rate-limits this token.' }
      ]);

      // then
      expect(getConfigurationDiagnostic(entry).textContent).to.equal('The service rejected the token');
      expect(entry.classList.contains('has-error')).to.be.true;
    }));


    it('should keep live region mounted before diagnostic arrives', inject(async function(elementTemplates, configurationInstances, eventBus) {

      // given
      const entry = await selectConfiguration(elementTemplates, configurationInstances);

      const liveRegion = getConfigurationDiagnostic(entry);

      expect(liveRegion.getAttribute('role')).to.equal('status');
      expect(liveRegion.textContent).to.equal('');

      // when
      await setDiagnostics(eventBus, [
        { severity: 'error', message: 'The service rejected the token' }
      ]);

      // then
      expect(getConfigurationDiagnostic(entry)).to.equal(liveRegion);
      expect(liveRegion.textContent).to.equal('The service rejected the token');
    }));


    it('should remove diagnostic once cleared', inject(async function(elementTemplates, configurationInstances, eventBus) {

      // given
      const entry = await selectConfiguration(elementTemplates, configurationInstances);

      await setDiagnostics(eventBus, [
        { severity: 'error', message: 'The service rejected the token' }
      ]);

      // when
      await setDiagnostics(eventBus, null);

      // then
      expectNoDiagnostic(entry);
    }));


    it('should show diagnostic below status note', inject(async function(elementTemplates, configurationInstances, eventBus) {

      // given
      const entry = await selectConfiguration(elementTemplates, configurationInstances);

      await setDiagnostics(eventBus, [
        { severity: 'error', message: 'The service rejected the token' }
      ]);

      // when
      await act(() => {
        configurationInstances.setState({
          selectableInstances: [],
          referencedInstances: []
        });
      });

      // then
      expect(getConfigurationMissing(entry)).to.exist;
      expect(getConfigurationStatus(entry).textContent).to.equal('Not found on cluster');
      expect(getConfigurationDiagnostic(entry).textContent).to.equal('The service rejected the token');
      expect(entry.classList.contains('has-error')).to.be.true;
      expect(entry.classList.contains('has-warning')).to.be.false;
    }));

  });


  describe('bpmn:Message#property', function() {

    it('should display', async function() {

      // when
      await expectSelected('MessageEvent');

      // then
      const entry = findEntry('custom-entry-messageEventTemplate-0', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('name');
    });


    it('should NOT display (type=hidden)', async function() {

      // when
      await expectSelected('MessageEvent_hidden');

      // then
      const entry = findEntry('custom-entry-messageEventTemplate_hidden-0', container);

      expect(entry).to.not.exist;
    });


    it('should change, setting bpmn:Message#property (plain)', async function() {

      // given
      const event = await expectSelected('MessageEvent'),
            businessObject = getBusinessObject(event);

      // when
      const entry = findEntry('custom-entry-messageEventTemplate-0', container),
            input = findInput('text', entry);

      changeInput(input, 'meaningfulMessageName');

      // then
      const message = findMessage(businessObject);

      expect(message).to.exist;
      expect(message).to.have.property('name', 'meaningfulMessageName');
    });


    it('should change, creating bpmn:Message if non-existing', async function() {

      // given
      const event = await expectSelected('MessageEvent_noData'),
            businessObject = getBusinessObject(event);

      // when
      const entry = findEntry('custom-entry-messageEventTemplate-0', container),
            input = findInput('text', entry);

      changeInput(input, 'meaningfulMessageName');

      // then
      const message = findMessage(businessObject);

      // then
      expect(message).to.exist;
      expect(message).to.have.property('name', 'meaningfulMessageName');
    });


    it('should NOT remove bpmn:Message when changed to empty value', inject(async function() {

      // given
      const event = await expectSelected('MessageEvent'),
            businessObject = getBusinessObject(event);

      // when
      const entry = findEntry('custom-entry-messageEventTemplate-0', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      const message = findMessage(businessObject);

      expect(message).to.exist;
      expect(message).to.have.property('name', '');
    }));

  });


  describe('bpmn:Message#zeebe:subscription#property', function() {

    it('should display', async function() {

      // when
      await expectSelected('MessageEvent');

      // then
      const entry = findEntry('custom-entry-messageEventTemplate-1', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('correlationKey');
    });


    it('should NOT display (type=hidden)', async function() {

      // when
      await expectSelected('MessageEvent_hidden');

      // then
      const entry = findEntry('custom-entry-messageEventTemplate_hidden-1', container);

      expect(entry).to.not.exist;
    });


    it('should change, setting zeebe:subscription#property (plain)', async function() {

      // given
      const event = await expectSelected('MessageEvent'),
            businessObject = getBusinessObject(event);

      // when
      const entry = findEntry('custom-entry-messageEventTemplate-1', container),
            input = findInput('text', entry);

      changeInput(input, 'meaningfulCorrelationKey');

      // then
      const message = findMessage(businessObject);
      const subscription = findZeebeSubscription(message);

      expect(subscription).to.exist;
      expect(subscription).to.have.property('correlationKey', 'meaningfulCorrelationKey');
    });


    it('should change, creating bpmn:Message if non-existing', async function() {

      // given
      const event = await expectSelected('MessageEvent_noData'),
            businessObject = getBusinessObject(event);

      // when
      const entry = findEntry('custom-entry-messageEventTemplate-1', container),
            input = findInput('text', entry);

      changeInput(input, 'meaningfulCorrelationKey');

      // then
      const message = findMessage(businessObject);
      const subscription = findZeebeSubscription(message);

      // then
      expect(subscription).to.exist;
      expect(subscription).to.have.property('correlationKey', 'meaningfulCorrelationKey');
    });


    it('should NOT remove zeebe:subscription when changed to empty value', inject(async function() {

      // given
      const event = await expectSelected('MessageEvent'),
            businessObject = getBusinessObject(event);

      // when
      const entry = findEntry('custom-entry-messageEventTemplate-1', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      const message = findMessage(businessObject);
      const subscription = findZeebeSubscription(message);

      expect(subscription).to.exist;
      expect(subscription).to.have.property('correlationKey', '');
    }));


    describe('correlation key', function() {

      beforeEach(bootstrapPropertiesPanel(messageCorrelationDiagramXML, {
        container,
        elementTemplates: [ messageCorrelationTemplate ],
        moddleExtensions: {
          zeebe: zeebeModdlePackage
        },
        modules: [
          coreModule,
          elementTemplatesModule,
          modelingModule,
          BpmnPropertiesPanel,
          ZeebeBehaviorsModule
        ]
      }));


      it('should show correlation key - MessageStartSubprocess', inject(async function(elementRegistry, elementTemplates, selection) {

        // when
        const element = elementTemplates.applyTemplate(elementRegistry.get('MessageStartSubprocess'), messageCorrelationTemplate);
        await act(() => selection.select(element));

        // then
        const correlationKeyEntry = domQuery('[data-entry-id="custom-entry-message-correlation-key-rendering-1"]', container);
        expect(correlationKeyEntry).to.exist;
      }));


      it('should NOT show correlation key', inject(async function(elementRegistry, elementTemplates, selection) {

        // when
        const element = elementTemplates.applyTemplate(elementRegistry.get('MessageStart'), messageCorrelationTemplate);
        await act(() => selection.select(element));

        // then
        const correlationKeyEntry = domQuery('[data-entry-id="custom-entry-message-correlation-key-rendering-1"]', container);
        expect(correlationKeyEntry).not.to.exist;
      }));

    });

  });


  describe('bpmn:Signal#property', function() {

    it('should display', async function() {

      // when
      await expectSelected('SignalEvent');

      // then
      const entry = findEntry('custom-entry-signalEventTemplate-0', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('name');
    });


    it('should NOT display (type=hidden)', async function() {

      // when
      await expectSelected('SignalEvent_hidden');

      // then
      const entry = findEntry('custom-entry-signalEventTemplate_hidden-0', container);

      expect(entry).to.not.exist;
    });


    it('should change, setting bpmn:Signal#property (plain)', async function() {

      // given
      const event = await expectSelected('SignalEvent'),
            businessObject = getBusinessObject(event);

      // when
      const entry = findEntry('custom-entry-signalEventTemplate-0', container),
            input = findInput('text', entry);

      changeInput(input, 'meaningfulSignalName');

      // then
      const signal = findSignal(businessObject);

      expect(signal).to.exist;
      expect(signal).to.have.property('name', 'meaningfulSignalName');
    });


    it('should change, creating bpmn:Signal if non-existing', async function() {

      // given
      const event = await expectSelected('SignalEvent_noData'),
            businessObject = getBusinessObject(event);

      // when
      const entry = findEntry('custom-entry-signalEventTemplate-0', container),
            input = findInput('text', entry);

      changeInput(input, 'meaningfulSignalName');

      // then
      const signal = findSignal(businessObject);

      // then
      expect(signal).to.exist;
      expect(signal).to.have.property('name', 'meaningfulSignalName');
    });


    it('should NOT remove bpmn:Signal when changed to empty value', inject(async function() {

      // given
      const event = await expectSelected('SignalEvent'),
            businessObject = getBusinessObject(event);

      // when
      const entry = findEntry('custom-entry-signalEventTemplate-0', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      const signal = findSignal(businessObject);

      expect(signal).to.exist;
      expect(signal).to.have.property('name', '');
    }));

  });


  describe('zeebe:calledElement', function() {

    it('should display', async function() {

      // when
      await expectSelected('CalledElement');

      // then
      const entry = findEntry('custom-entry-calledElement-0', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('paymentProcess');
    });


    it('should change, setting zeebe:calledElement', async function() {

      // given
      const element = await expectSelected('CalledElement'),
            businessObject = getBusinessObject(element);

      // when
      const entry = findEntry('custom-entry-calledElement-0', container),
            input = findInput('text', entry);

      changeInput(input, 'anotherProcessId');

      // then
      const calledElement = findExtension(businessObject, 'zeebe:CalledElement');

      expect(calledElement).to.exist;
      expect(calledElement).to.have.property('processId', 'anotherProcessId');
    });


    it('should change, creating zeebe:calledElement if non-existing', async function() {

      // given
      const element = await expectSelected('CalledElement_empty'),
            businessObject = getBusinessObject(element);

      // when
      const entry = findEntry('custom-entry-calledElement-0', container),
            input = findInput('text', entry);

      changeInput(input, 'Called Element');

      // then
      const calledElement = findExtension(businessObject, 'zeebe:CalledElement');

      expect(calledElement).to.exist;
      expect(calledElement).to.have.property('processId', 'paymentProcess');
    });


    it('should NOT remove zeebe:calledElement when changed to empty value', inject(async function() {

      // given
      const event = await expectSelected('CalledElement'),
            businessObject = getBusinessObject(event);

      // when
      const entry = findEntry('custom-entry-calledElement-0', container),
            input = findInput('text', entry);

      changeInput(input, '');

      // then
      const calledElement = findExtension(businessObject, 'zeebe:CalledElement');

      expect(calledElement).to.exist;
      expect(calledElement).to.have.property('processId', '');
    }));


    it('should toggle calledElement propagateAllParentVariables', async function() {

      // given
      const element = await expectSelected('CalledElement_propagate'),
            businessObject = getBusinessObject(element);

      const entry = findEntry('custom-entry-calledElement-propagate-1', container),
            input = findInput('checkbox', entry);

      // when - toggle to true
      fireEvent.click(input);

      // then
      const calledElement = findExtension(businessObject, 'zeebe:CalledElement');

      expect(calledElement).to.exist;
      expect(calledElement).to.have.property('propagateAllParentVariables', true);

      // when - toggle back to false
      fireEvent.click(input);

      // then
      expect(calledElement).to.have.property('propagateAllParentVariables', false);
    });


    it('should toggle calledElement propagateAllChildVariables', async function() {

      // given
      const element = await expectSelected('CalledElement_propagate'),
            businessObject = getBusinessObject(element);

      const entry = findEntry('custom-entry-calledElement-propagate-2', container),
            input = findInput('checkbox', entry);

      // when - toggle to true
      fireEvent.click(input);

      // then
      const calledElement = findExtension(businessObject, 'zeebe:CalledElement');

      expect(calledElement).to.exist;
      expect(calledElement).to.have.property('propagateAllChildVariables', true);

      // when - toggle back to false
      fireEvent.click(input);

      // then
      expect(calledElement).to.have.property('propagateAllChildVariables', false);
    });

  });


  describe('zeebe:CalledDecision', function() {

    it('should display', async function() {

      // when
      await expectSelected('BusinessRuleTask_called_decision');

      // then
      const entry = findEntry('custom-entry-calledDecision-1', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('aResultVariableName');
    });


    it('should change, setting `resultVariable`', async function() {

      // given
      const element = await expectSelected('BusinessRuleTask_called_decision'),
            businessObject = getBusinessObject(element);

      // when
      const entry = findEntry('custom-entry-calledDecision-1', container),
            input = findInput('text', entry);

      changeInput(input, 'aNewResultVariableName');

      // then
      const calledDecision = findExtension(businessObject, 'zeebe:CalledDecision');
      expect(calledDecision).to.exist;
      expect(calledDecision).to.have.property('resultVariable', 'aNewResultVariableName');
    });


    it('should change, creating zeebe:CalledDecision if non-existing', inject(async function(elementTemplates, elementRegistry) {

      // given
      const element = await expectSelected('BusinessRuleTask_empty'),
            businessObject = getBusinessObject(element);
      const template = templates.find(t => t.id === 'calledDecision');
      const task = elementRegistry.get('BusinessRuleTask_empty');


      // when
      await act(() => {
        elementTemplates.applyTemplate(task, template);
      });

      const entry = findEntry('custom-entry-calledDecision-1', container),
            input = findInput('text', entry);

      // then
      const calledDecision = findExtension(businessObject, 'zeebe:CalledDecision');

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('aResultVariableName');
      expect(calledDecision).to.exist;
      expect(calledDecision).to.have.property('resultVariable', 'aResultVariableName');
      expect(calledDecision).to.have.property('decisionId', 'aReusableRule');
    }));

  });


  describe('zeebe:formDefinition', function() {

    it('should display', async function() {

      // when
      await expectSelected('CamundaUserTask');

      // then
      const entry = findEntry('custom-entry-form-definition-template-1', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('aFormId');
    });


    it('should change, setting `formId`', async function() {

      // given
      const element = await expectSelected('CamundaUserTask'),
            businessObject = getBusinessObject(element);

      // when
      const entry = findEntry('custom-entry-form-definition-template-1', container),
            input = findInput('text', entry);

      changeInput(input, 'aNewFormId');

      // then
      const formDefinition = findExtension(businessObject, 'zeebe:FormDefinition');
      expect(formDefinition).to.exist;
      expect(formDefinition).to.have.property('formId', 'aNewFormId');
    });


    it('should change, creating zeebe:FormDefinition if non-existing', inject(async function(elementTemplates, elementRegistry) {

      // given
      const template = templates.find(t => t.id === 'form-definition-template');
      let task = elementRegistry.get('Task_1');

      // when
      await act(() => {
        elementTemplates.applyTemplate(task, template);
      });

      const entry = findEntry('custom-entry-form-definition-template-1', container),
            input = findInput('text', entry);

      task = elementRegistry.get('Task_1');
      const formDefinition = findExtension(getBusinessObject(task), 'zeebe:FormDefinition');

      // then

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('aFormId');
      expect(formDefinition).to.exist;
      expect(formDefinition).to.have.property('formId', 'aFormId');
    }));

  });


  describe('zeebe:script', function() {

    it('should display', async function() {

      // when
      await expectSelected('ScriptTask_script');

      // then
      const entry = findEntry('custom-entry-script-task-script-1', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('aResultVariable');
    });


    it('should change, setting `resultVariable`', async function() {

      // given
      const element = await expectSelected('ScriptTask_script'),
            businessObject = getBusinessObject(element);

      // when
      const entry = findEntry('custom-entry-script-task-script-1', container),
            input = findInput('text', entry);

      changeInput(input, 'aNewResultVariable');

      // then
      const script = findExtension(businessObject, 'zeebe:Script');
      expect(script).to.exist;
      expect(script).to.have.property('resultVariable', 'aNewResultVariable');
    });


    it('should change, creating zeebe:script if non-existing', inject(async function(elementTemplates, elementRegistry) {

      // given
      const element = await expectSelected('ScriptTask_taskDefinition'),
            businessObject = getBusinessObject(element);
      const template = templates.find(t => t.id === 'script-task-script');

      // when
      await act(() => {
        elementTemplates.applyTemplate(element, template);
      });


      const entry = findEntry('custom-entry-script-task-script-1', container),
            input = findInput('text', entry);


      // then
      const script = findExtension(businessObject, 'zeebe:Script');

      expect(input.value).to.equal('aResultVariable');
      expect(script).to.exist;
      expect(script).to.have.property('resultVariable', 'aResultVariable');
      expect(script).to.have.property('expression', '= 1 + 1');
    }));

  });


  describe('zeebe:assignmentDefinition', function() {

    it('should display', async function() {

      // when
      await expectSelected('UserTask_assignment');

      // then
      let entry = findEntry('custom-entry-com.camunda.example.AssignmentDefinition-1', container),
          input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('anAssignee');

      entry = findEntry('custom-entry-com.camunda.example.AssignmentDefinition-2', container);
      input = findTextarea(entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('aCandidateGroup, anotherCandidateGroup');

      entry = findEntry('custom-entry-com.camunda.example.AssignmentDefinition-3', container);
      input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('aCandidateUser');
    });


    it('should change, setting properties`', async function() {

      // given
      const element = await expectSelected('UserTask_assignment'),
            businessObject = getBusinessObject(element);

      // when
      let entry = findEntry('custom-entry-com.camunda.example.AssignmentDefinition-1', container),
          input = findInput('text', entry);

      changeInput(input, 'aNewAssignee');

      entry = findEntry('custom-entry-com.camunda.example.AssignmentDefinition-2', container);
      input = findTextarea(entry);

      changeInput(input, 'aNewCandidateGroup');

      entry = findEntry('custom-entry-com.camunda.example.AssignmentDefinition-3', container);
      input = findInput('text', entry);

      changeInput(input, 'aNewCandidateUser');

      // then
      const assignmentDefinition = findExtension(businessObject, 'zeebe:AssignmentDefinition');
      expect(assignmentDefinition).to.have.property('assignee', 'aNewAssignee');
      expect(assignmentDefinition).to.have.property('candidateGroups', 'aNewCandidateGroup');
      expect(assignmentDefinition).to.have.property('candidateUsers', 'aNewCandidateUser');
    });


    it('should change, creating zeebe:assignmentDefinition if non-existing', inject(async function(elementTemplates, elementRegistry) {

      // given
      const template = templates.find(t => t.id === 'com.camunda.example.AssignmentDefinition');
      let task = elementRegistry.get('Task_1');

      // when
      await act(() => {
        elementTemplates.applyTemplate(task, template);
      });

      // then
      task = elementRegistry.get('Task_1');
      const assignmentDefinition = findExtension(getBusinessObject(task), 'zeebe:AssignmentDefinition');

      const entry = findEntry('custom-entry-com.camunda.example.AssignmentDefinition-1', container),
            input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('anAssignee');
      expect(assignmentDefinition).to.have.property('assignee', 'anAssignee');
      expect(assignmentDefinition).to.have.property('candidateGroups', 'aCandidateGroup, anotherCandidateGroup');
      expect(assignmentDefinition).to.have.property('candidateUsers', 'aCandidateUser');
    }));

  });


  describe('zeebe:priorityDefinition', function() {

    it('should display', async function() {

      // when
      await expectSelected('UserTask_priority');

      // then
      const entry = findEntry('custom-entry-com.camunda.example.PriorityDefinition-1', container),
            input = findInput('number', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('10');
    });


    it('should change, setting priority value', async function() {

      // given
      const element = await expectSelected('UserTask_priority'),
            businessObject = getBusinessObject(element);

      // when
      const entry = findEntry('custom-entry-com.camunda.example.PriorityDefinition-1', container),
            input = findInput('number', entry);

      changeInput(input, '20');

      // then
      expect(input.value).to.equal('20');

      const priorityDefinition = findExtension(businessObject, 'zeebe:PriorityDefinition');
      expect(priorityDefinition).to.exist;
      expect(priorityDefinition).to.have.property('priority', 20);
    });


    it('should change, creating zeebe:priorityDefinition if non-existing', inject(async function(elementTemplates, elementRegistry) {

      // given
      const template = templates.find(t => t.id === 'com.camunda.example.PriorityDefinition');
      let task = elementRegistry.get('Task_1');

      // when
      await act(() => {
        elementTemplates.applyTemplate(task, template);
      });

      // then
      task = elementRegistry.get('Task_1');
      const priorityDefinition = findExtension(getBusinessObject(task), 'zeebe:PriorityDefinition');

      const entry = findEntry('custom-entry-com.camunda.example.PriorityDefinition-1', container),
            input = findInput('number', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('10');
      expect(priorityDefinition).to.have.property('priority', 10);
    }));

  });


  describe('zeebe:jobPriorityDefinition', function() {

    it('should display', async function() {

      // when
      await expectSelected('ServiceTask_jobPriority');

      // then
      const entry = findEntry('custom-entry-com.camunda.example.JobPriorityDefinition-1', container),
            input = findInput('number', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('10');
    });


    it('should change, setting priority value', async function() {

      // given
      const element = await expectSelected('ServiceTask_jobPriority'),
            businessObject = getBusinessObject(element);

      // when
      const entry = findEntry('custom-entry-com.camunda.example.JobPriorityDefinition-1', container),
            input = findInput('number', entry);

      changeInput(input, '20');

      // then
      expect(input.value).to.equal('20');

      const jobPriorityDefinition = findExtension(businessObject, 'zeebe:JobPriorityDefinition');
      expect(jobPriorityDefinition).to.exist;
      expect(jobPriorityDefinition).to.have.property('priority', 20);
    });


    it('should change, setting priority value to 0', async function() {

      // given
      const element = await expectSelected('ServiceTask_jobPriority'),
            businessObject = getBusinessObject(element);

      // when
      const entry = findEntry('custom-entry-com.camunda.example.JobPriorityDefinition-1', container),
            input = findInput('number', entry);

      changeInput(input, '0');

      // then
      const jobPriorityDefinition = findExtension(businessObject, 'zeebe:JobPriorityDefinition');
      expect(jobPriorityDefinition).to.exist;
      expect(jobPriorityDefinition).to.have.property('priority', 0);
    });


    it('should change, creating zeebe:jobPriorityDefinition if non-existing', inject(async function(elementTemplates, elementRegistry) {

      // given
      const template = templates.find(t => t.id === 'com.camunda.example.JobPriorityDefinition');
      let task = elementRegistry.get('Task_1');

      // when
      await act(() => {
        elementTemplates.applyTemplate(task, template);
      });

      // then
      task = elementRegistry.get('Task_1');
      const jobPriorityDefinition = findExtension(getBusinessObject(task), 'zeebe:JobPriorityDefinition');

      const entry = findEntry('custom-entry-com.camunda.example.JobPriorityDefinition-1', container),
            input = findInput('number', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('10');
      expect(jobPriorityDefinition).to.have.property('priority', 10);
    }));


    it('should create zeebe:jobPriorityDefinition for conditioned property', inject(async function(commandStack, elementTemplates, elementRegistry) {

      // given
      const template = templates.find(t => t.id === 'com.camunda.example.ConditionalJobPriorityDefinition');
      let task = elementRegistry.get('Task_1');

      // when
      await act(() => {
        elementTemplates.applyTemplate(task, template);
      });

      // then
      task = elementRegistry.get('Task_1');
      const businessObject = getBusinessObject(task);
      let jobPriorityDefinition = findExtension(businessObject, 'zeebe:JobPriorityDefinition');

      expect(jobPriorityDefinition).not.to.exist;

      // when
      const setPriorityEntry = findEntry('custom-entry-com.camunda.example.ConditionalJobPriorityDefinition-1', container),
            setPriorityInput = findInput('text', setPriorityEntry);

      changeInput(setPriorityInput, 'on');

      await waitFor(() => {
        const priorityEntry = findEntry('custom-entry-com.camunda.example.ConditionalJobPriorityDefinition-2', container);

        expect(priorityEntry).to.exist;
      });

      jobPriorityDefinition = findExtension(businessObject, 'zeebe:JobPriorityDefinition');
      expect(jobPriorityDefinition).to.exist;

      const extensionElements = businessObject.get('extensionElements');

      commandStack.execute('element.updateModdleProperties', {
        element: task,
        moddleElement: extensionElements,
        properties: {
          values: extensionElements.get('values').filter((value) => value !== jobPriorityDefinition)
        }
      });

      jobPriorityDefinition = findExtension(businessObject, 'zeebe:JobPriorityDefinition');
      expect(jobPriorityDefinition).not.to.exist;

      const priorityEntry = findEntry('custom-entry-com.camunda.example.ConditionalJobPriorityDefinition-2', container),
            priorityInput = findInput('number', priorityEntry);

      changeInput(priorityInput, '0');

      // then
      jobPriorityDefinition = findExtension(businessObject, 'zeebe:JobPriorityDefinition');
      expect(jobPriorityDefinition).to.exist;
      expect(jobPriorityDefinition).to.have.property('priority', 0);
    }));

  });


  describe('zeebe:taskSchedule', function() {

    it('should display', async function() {

      // when
      await expectSelected('UserTask_schedule');

      // then
      const dueEntry = findEntry('custom-entry-com.camunda.example.TaskSchedule-1', container),
            dueInput = findEditor(dueEntry);


      const followUpEntry = findEntry('custom-entry-com.camunda.example.TaskSchedule-2', container),
            followUpInput = findInput('text', followUpEntry);

      expect(dueEntry).to.exist;
      expect(dueInput).to.exist;
      expect(dueInput.textContent).to.equal('someDate');

      expect(followUpEntry).to.exist;
      expect(followUpInput).to.exist;
      expect(followUpInput.value).to.equal('2023-02-05T12:00:00Z');
    });


    it('should change, setting followUpDate value', async function() {

      // given
      const element = await expectSelected('UserTask_schedule'),
            businessObject = getBusinessObject(element);

      // when
      const followUpEntry = findEntry('custom-entry-com.camunda.example.TaskSchedule-2', container),
            followUpInput = findInput('text', followUpEntry);

      changeInput(followUpInput, '2023-03-10T15:00:00Z');

      // then
      expect(followUpInput.value).to.equal('2023-03-10T15:00:00Z');

      const taskSchedule = findExtension(businessObject, 'zeebe:TaskSchedule');
      expect(taskSchedule).to.exist;
      expect(taskSchedule).to.have.property('followUpDate', '2023-03-10T15:00:00Z');
    });


    it('should change, creating zeebe:taskSchedule if non-existing', inject(async function(elementTemplates, elementRegistry) {

      // given
      const template = templates.find(t => t.id === 'com.camunda.example.TaskSchedule');
      let task = elementRegistry.get('Task_1');

      // when
      await act(() => {
        elementTemplates.applyTemplate(task, template);
      });

      // then
      task = elementRegistry.get('Task_1');
      const taskSchedule = findExtension(getBusinessObject(task), 'zeebe:TaskSchedule');

      const dueEntry = findEntry('custom-entry-com.camunda.example.TaskSchedule-1', container),
            dueInput = findEditor(dueEntry);

      const followUpEntry = findEntry('custom-entry-com.camunda.example.TaskSchedule-2', container),
            followUpInput = findInput('text', followUpEntry);

      expect(dueEntry).to.exist;
      expect(dueInput).to.exist;
      expect(dueInput.textContent).to.equal('someDate');

      expect(followUpEntry).to.exist;
      expect(followUpInput).to.exist;
      expect(followUpInput.value).to.equal('2023-02-05T12:00:00Z');

      expect(taskSchedule).to.have.property('dueDate', '=someDate');
      expect(taskSchedule).to.have.property('followUpDate', '2023-02-05T12:00:00Z');
    }));

  });


  describe('bpmn:timerEventDefinition#property', function() {

    beforeEach(bootstrapPropertiesPanel(timerDiagramXML, {
      container,
      debounceInput: false,
      modules: [
        BpmnPropertiesPanel,
        coreModule,
        elementTemplatesModule,
        modelingModule
      ],
      moddleExtensions: {
        zeebe: zeebeModdlePackage
      },
      elementTemplates: timerElementTemplates
    }));


    it('should apply timer template and change timer date value', inject(async function(elementTemplates, elementRegistry) {

      // given
      const event = await expectSelected('TimerStartEvent');
      const template = timerElementTemplates.find(t => t.id === 'timer-start-date');
      expect(template).to.exist;

      await act(() => {
        elementTemplates.applyTemplate(event, template);
      });

      const updatedEvent = elementRegistry.get('TimerStartEvent');
      const bo = getBusinessObject(updatedEvent);
      expect(bo.get('zeebe:modelerTemplate')).to.equal('timer-start-date');

      const entry = findEntry('custom-entry-timer-start-date-0', container);
      expect(entry).to.exist;

      const editor = findEditor(entry);
      expect(editor).to.exist;
      expect(editor.textContent).to.equal('now() + duration("PT1H")');

      // when
      await setEditorValue(editor, 'now() + duration("PT2H")');

      // then
      const timerEventDefinition = bo.get('eventDefinitions')[0];
      const timeDate = timerEventDefinition.get('timeDate');
      expect(timeDate).to.exist;
      expect(timeDate.get('body')).to.equal('=now() + duration("PT2H")');
    }));


    it('should apply timer template to boundary event and change value', inject(async function(elementTemplates, elementRegistry) {

      // given
      const event = await expectSelected('TimerBoundaryEvent');
      const template = timerElementTemplates.find(t => t.id === 'timer-boundary-cycle');

      await act(() => {
        elementTemplates.applyTemplate(event, template);
      });

      const updatedEvent = elementRegistry.get('TimerBoundaryEvent');
      const bo = getBusinessObject(updatedEvent);
      expect(bo.get('zeebe:modelerTemplate')).to.equal('timer-boundary-cycle');
      expect(bo.get('cancelActivity')).to.equal(false);

      const entry = findEntry('custom-entry-timer-boundary-cycle-0', container);
      const input = findInput('text', entry);
      expect(input.value).to.equal('R3/PT1H');

      // when
      changeInput(input, 'R5/PT30M');

      // then - moddle element should be updated
      const timerEventDefinition = bo.get('eventDefinitions')[0];
      const timeCycle = timerEventDefinition.get('timeCycle');
      expect(timeCycle.get('body')).to.equal('R5/PT30M');
    }));


    it('should apply timer duration template to event subprocess start', inject(async function(elementTemplates, elementRegistry) {

      // given
      const event = await expectSelected('EventSubProcessTimerStart');
      const template = timerElementTemplates.find(t => t.id === 'timer-subprocess-duration');

      // when
      await act(() => {
        elementTemplates.applyTemplate(event, template);
      });

      // then
      const updatedEvent = elementRegistry.get('EventSubProcessTimerStart');
      const bo = getBusinessObject(updatedEvent);
      expect(bo.get('zeebe:modelerTemplate')).to.equal('timer-subprocess-duration');

      // find and change the timer input
      const entry = findEntry('custom-entry-timer-subprocess-duration-0', container);
      const input = findInput('text', entry);
      expect(input.value).to.equal('PT10M');

      changeInput(input, 'PT1H');

      // then - moddle element should be updated
      const timerEventDefinition = bo.get('eventDefinitions')[0];
      const timeDuration = timerEventDefinition.get('timeDuration');
      expect(timeDuration.get('body')).to.equal('PT1H');
    }));


    it('should change, creating timeDate if non-existing', inject(async function(elementTemplates, elementRegistry) {

      // given
      const event = await expectSelected('IntermediateCatchEvent_Blank');
      const template = timerElementTemplates.find(t => t.id === 'timer-catch-date');

      // when
      await act(() => {
        elementTemplates.applyTemplate(event, template);
      });

      // then
      const updatedEvent = elementRegistry.get('IntermediateCatchEvent_Blank');
      const bo = getBusinessObject(updatedEvent);
      const timerEventDefinition = bo.get('eventDefinitions')[0];

      const entry = findEntry('custom-entry-timer-catch-date-0', container);
      const input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('2025-12-25T10:00:00Z');

      const timeDate = timerEventDefinition.get('timeDate');
      expect(timeDate).to.exist;
      expect(timeDate.get('body')).to.equal('2025-12-25T10:00:00Z');
    }));


    it('should change, creating timeCycle if non-existing', inject(async function(elementTemplates, elementRegistry) {

      // given
      const event = await expectSelected('StartEvent_Blank');
      const template = timerElementTemplates.find(t => t.id === 'timer-start-cycle');

      // when
      await act(() => {
        elementTemplates.applyTemplate(event, template);
      });

      // then
      const updatedEvent = elementRegistry.get('StartEvent_Blank');
      const bo = getBusinessObject(updatedEvent);
      const timerEventDefinition = bo.get('eventDefinitions')[0];

      const entry = findEntry('custom-entry-timer-start-cycle-0', container);
      const input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('R/PT5M');

      const timeCycle = timerEventDefinition.get('timeCycle');
      expect(timeCycle).to.exist;
      expect(timeCycle.get('body')).to.equal('R/PT5M');
    }));


    it('should change, creating timeDuration if non-existing', inject(async function(elementTemplates, elementRegistry) {

      // given
      const event = await expectSelected('IntermediateCatchEvent_Blank');
      const template = timerElementTemplates.find(t => t.id === 'timer-catch-duration');

      // when
      await act(() => {
        elementTemplates.applyTemplate(event, template);
      });

      // then
      const updatedEvent = elementRegistry.get('IntermediateCatchEvent_Blank');
      const bo = getBusinessObject(updatedEvent);
      const timerEventDefinition = bo.get('eventDefinitions')[0];

      const entry = findEntry('custom-entry-timer-catch-duration-0', container);
      const input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('PT30M');

      const timeDuration = timerEventDefinition.get('timeDuration');
      expect(timeDuration).to.exist;
      expect(timeDuration.get('body')).to.equal('PT30M');
    }));


    it('should change, creating timeDate if non-existing and other template is applied', inject(async function(elementTemplates, elementRegistry) {

      // given
      const event = await expectSelected('Templated_Signal_Event');
      const template = timerElementTemplates.find(t => t.id === 'timer-catch-date');

      // when
      await act(() => {
        elementTemplates.applyTemplate(event, template);
      });

      // then
      const updatedEvent = elementRegistry.get('Templated_Signal_Event');
      const updatedBo = getBusinessObject(updatedEvent);

      // verify timer template is now applied
      expect(updatedBo.get('zeebe:modelerTemplate')).to.equal('timer-catch-date');

      // verify event definition changed from signal to timer
      const timerEventDefinition = updatedBo.get('eventDefinitions')[0];
      expect(timerEventDefinition.$type).to.equal('bpmn:TimerEventDefinition');

      const entry = findEntry('custom-entry-timer-catch-date-0', container);
      const input = findInput('text', entry);

      expect(entry).to.exist;
      expect(input).to.exist;
      expect(input.value).to.equal('2025-12-25T10:00:00Z');

      const timeDate = timerEventDefinition.get('timeDate');
      expect(timeDate).to.exist;
      expect(timeDate.get('body')).to.equal('2025-12-25T10:00:00Z');
    }));

  });


  describe('types', function() {

    describe('Dropdown', function() {

      beforeEach(bootstrapPropertiesPanel(diagramXML, {
        container,
        debounceInput: false,
        elementTemplates: templates,
        moddleExtensions: {
          zeebe: zeebeModdlePackage
        },
        modules: [
          BpmnPropertiesPanel,
          coreModule,
          elementTemplatesModule,
          modelingModule
        ]
      }));


      it('should display options', async function() {

        // when
        await expectSelected('DropdownTask');

        // then
        const entry = findEntry('custom-entry-my.example.dropdown-0', container),
              options = domQueryAll('select option', entry);

        expect(Array.from(options).map(({ selected, value }) => {
          return {
            selected,
            value
          };
        })).to.eql([
          { value: 'low', selected: true },
          { value: 'medium', selected: false },
          { value: 'high', selected: false }
        ]);
      });


      it('should display options - optional', async function() {

        // when
        await expectSelected('OptionalDropdownTask');

        // then
        const entry = findEntry('custom-entry-my.example.dropdown-2-0', container),
              options = domQueryAll('select option', entry);

        expect(Array.from(options).map(({ selected, value }) => {
          return {
            selected,
            value
          };
        })).to.eql([
          { value: '', selected: false },
          { value: 'low', selected: true },
          { value: 'medium', selected: false },
          { value: 'high', selected: false }
        ]);
      });


      it('should display options (no visual selection)', async function() {

        // when
        await expectSelected('DropdownNoSelection');

        // then
        const entry = findEntry('custom-entry-my.example.dropdown-1-0', container),
              options = domQueryAll('select option', entry);

        expect(Array.from(options).map(({ selected, value }) => {
          return {
            selected,
            value
          };
        })).to.eql([
          { value: 'low', selected: false },
          { value: 'medium', selected: false },
          { value: 'high', selected: false }
        ]);
      });


      it('should change, updating binding', async function() {

        // given
        const task = await expectSelected('DropdownTask'),
              businessObject = getBusinessObject(task);

        const entry = findEntry('custom-entry-my.example.dropdown-0', container),
              select = findSelect(entry);

        // when
        changeInput(select, 'medium');

        // then
        expect(businessObject.get('name')).to.equal('medium');
      });

    });


    describe('Text', function() {

      beforeEach(bootstrapPropertiesPanel(textLanguageDiagramXML, {
        container,
        debounceInput: false,
        elementTemplates: textLanguageElementTemplates,
        moddleExtensions: {
          zeebe: zeebeModdlePackage
        },
        modules: [
          BpmnPropertiesPanel,
          coreModule,
          elementTemplatesModule,
          modelingModule
        ]
      }));


      it('should display <language> annotated with monospace font', async function() {

        // when
        await expectSelected('textTask');

        // then
        const entry = findEntry('custom-entry-my.example.custom-language-text-0', container);
        const input = findTextarea(entry);

        expect(input.className).to.include('bio-properties-panel-input-monospace');
      });


      withPropertiesPanel('>=1.3.0')('should be auto-resizable', async function() {

        // when
        await expectSelected('textTask');

        // then
        const entry = findEntry('custom-entry-my.example.custom-language-text-0', container);
        const input = findTextarea(entry);

        expect(input.className).to.include('auto-resize');
      });


      describe('language=json', function() {

        it('should display JSON editor for language=json', async function() {

          // when
          await expectSelected('jsonTask');

          // then
          const entry = findEntry('custom-entry-my.example.custom-language-json-0', container);

          expect(entry).to.exist;
          expect(entry.querySelector('.bio-properties-panel-json-editor')).to.exist;
        });


        it('should validate JSON editor against template constraints (e.g. notEmpty)', async function() {

          // when
          await expectSelected('jsonTask');

          // then
          await waitFor(() => {
            const entry = findEntry('custom-entry-my.example.custom-language-json-0', container);
            expectError(entry, 'JSON payload must not be empty.');
          });
        });


        it('should prefer feel over language=json', async function() {

          // when
          await expectSelected('feelWithJsonTask');

          // then
          const entry = findEntry('custom-entry-my.example.custom-language-feel-json-0', container);

          const feelIcon = domQuery('.bio-properties-panel-feel-icon', entry);

          expect(feelIcon).to.exist;
          expect(entry.querySelector('.bio-properties-panel-json-editor')).not.to.exist;
        });

      });

    });

  });


  describe('description', function() {

    beforeEach(bootstrapPropertiesPanel(descriptionDiagramXML, {
      container,
      debounceInput: false,
      elementTemplates: descriptionElementTemplates,
      moddleExtensions: {
        zeebe: zeebeModdlePackage
      },
      modules: [
        BpmnPropertiesPanel,
        coreModule,
        elementTemplatesModule,
        modelingModule
      ]
    }));


    it('should display description for string property', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.description-0', container);

      expect(entry.textContent).to.contain('STRING_DESCRIPTION');
    });


    it('should display description for textarea property', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.description-1', container);

      expect(entry.textContent).to.contain('TEXT_DESCRIPTION');
    });


    it('should display description for boolean property', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.description-2', container);

      expect(entry.textContent).to.contain('BOOLEAN_DESCRIPTION');
    });


    it('should display description for dropdown property', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.description-3', container);

      expect(entry.textContent).to.contain('DROPDOWN_DESCRIPTION');
    });


    it('should display HTML descriptions', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.description-4', container);
      const description = domQuery('.bio-properties-panel-description', entry);

      expect(description).to.exist;
      expect(description.innerHTML).to.eql(
        '<div class="markup">' +
          '<div xmlns="http://www.w3.org/1999/xhtml">' +
            'By the way, you can use ' +
            '<a href="https://freemarker.apache.org/" target="_blank" rel="noopener">freemarker templates</a> ' +
            'here' +
          '</div>' +
        '</div>'
      );
    });


    it('should NOT display empty descriptions', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.description-5', container);
      const description = domQuery('.bio-properties-panel-description', entry);

      expect(description).to.not.exist;
    });

  });


  describe('tooltip', function() {

    async function openTooltip(element) {

      const tooltipContainer = domClosest(element, '.bio-properties-panel-label, .bio-properties-panel-group', true);

      await act(() => {
        fireEvent.mouseEnter(element);
      });

      await waitFor(
        () => expect(domQuery('.bio-properties-panel-tooltip', tooltipContainer)).to.exist
      );
    }

    afterEach(function() {
      cleanup();
    });

    beforeEach(bootstrapPropertiesPanel(tooltipDiagramXML, {
      container,
      debounceInput: false,
      elementTemplates: tooltipElementTemplates,
      moddleExtensions: {
        zeebe: zeebeModdlePackage
      },
      modules: [
        BpmnPropertiesPanel,
        coreModule,
        elementTemplatesModule,
        modelingModule
      ]
    }));


    it('should display tooltip for string property', async function() {

      // given
      await expectSelected('Task');

      const entry = findEntry('custom-entry-com.zeebe.example.tooltip-group-0', container);
      const tooltipWrapper = domQuery('.bio-properties-panel-tooltip-wrapper', entry);

      // when
      await openTooltip(tooltipWrapper);
      const tooltip = domQuery('.bio-properties-panel-tooltip', entry);

      // then
      expect(tooltip).to.exist;
      expect(tooltip.textContent).to.contain('STRING_TOOLTIP');
    });


    it('should display tooltip for textarea property', async function() {

      // when
      await expectSelected('Task');

      const entry = findEntry('custom-entry-com.zeebe.example.tooltip-group-1', container);
      const tooltipWrapper = domQuery('.bio-properties-panel-tooltip-wrapper', entry);

      // then
      await openTooltip(tooltipWrapper);
      const tooltip = domQuery('.bio-properties-panel-tooltip', entry);

      // then
      expect(tooltip).to.exist;
      expect(tooltip.textContent).to.contain('TEXT_TOOLTIP');
    });


    it('should display tooltip for boolean property', async function() {

      // given
      await expectSelected('Task');

      const entry = findEntry('custom-entry-com.zeebe.example.tooltip-group-2', container);
      const tooltipWrapper = domQuery('.bio-properties-panel-tooltip-wrapper', entry);

      // when
      await openTooltip(tooltipWrapper);
      const tooltip = domQuery('.bio-properties-panel-tooltip', entry);

      // then
      expect(tooltip).to.exist;
      expect(tooltip.textContent).to.contain('BOOLEAN_TOOLTIP');
    });


    it('should display tooltip for dropdown property', async function() {

      // given
      await expectSelected('Task');

      const entry = findEntry('custom-entry-com.zeebe.example.tooltip-group-3', container);
      const tooltipWrapper = domQuery('.bio-properties-panel-tooltip-wrapper', entry);

      // when
      await openTooltip(tooltipWrapper);
      const tooltip = domQuery('.bio-properties-panel-tooltip', entry);

      // then
      expect(tooltip).to.exist;
      expect(tooltip.textContent).to.contain('DROPDOWN_TOOLTIP');
    });


    it('should display tooltip for configuration property', async function() {

      // given
      await expectSelected('Task');

      const entry = findEntry('custom-entry-com.zeebe.example.tooltip-group-6', container);
      const tooltipWrapper = domQuery('.bio-properties-panel-tooltip-wrapper', entry);

      // assume not rendered inline
      expect(entry.textContent).to.not.contain('CONFIGURATION_TOOLTIP');

      // when
      await openTooltip(tooltipWrapper);
      const tooltip = domQuery('.bio-properties-panel-tooltip', entry);

      // then
      expect(tooltip).to.exist;
      expect(tooltip.textContent).to.contain('CONFIGURATION_TOOLTIP');
    });


    it('should display tooltip for groups', async function() {

      // given
      await expectSelected('Task');

      const group = domQuery('.bio-properties-panel-group-header-title[title="Custom group"]', container);
      const tooltipWrapper = domQuery('.bio-properties-panel-tooltip-wrapper', group);

      // when
      await openTooltip(tooltipWrapper);
      const tooltip = domQuery('.bio-properties-panel-tooltip');

      // then
      expect(tooltip).to.exist;
      expect(tooltip.textContent).to.contain('GROUP_TOOLTIP');
    });


    it('should display HTML tooltips', async function() {

      // given
      await expectSelected('Task');

      const entry = findEntry('custom-entry-com.zeebe.example.tooltip-group-4', container);
      const tooltipWrapper = domQuery('.bio-properties-panel-tooltip-wrapper', entry);

      // when
      await openTooltip(tooltipWrapper);
      const tooltip = domQuery('.bio-properties-panel-tooltip-content', entry);

      // then
      expect(tooltip).to.exist;
      expect(tooltip.innerHTML).to.eql(
        '<div class="markup">' +
          '<div xmlns="http://www.w3.org/1999/xhtml">' +
            'By the way, you can use ' +
            '<a href="https://freemarker.apache.org/" target="_blank" rel="noopener">freemarker templates</a> ' +
            'here' +
          '</div>' +
        '</div>'
      );
    });


    it('should NOT display empty descriptions', async function() {

      // given
      await expectSelected('Task');

      const entry = findEntry('custom-entry-com.zeebe.example.tooltip-group-5', container);
      const tooltipWrapper = domQuery('.bio-properties-panel-tooltip-wrapper', entry);

      // then
      expect(tooltipWrapper).to.not.exist;
    });

  });


  describe('editable', function() {

    beforeEach(bootstrapPropertiesPanel(editableDiagramXML, {
      container,
      debounceInput: false,
      elementTemplates: editableElementTemplates,
      moddleExtensions: {
        zeebe: zeebeModdlePackage
      },
      modules: [
        BpmnPropertiesPanel,
        coreModule,
        elementTemplatesModule,
        modelingModule
      ]
    }));


    it('should NOT disable input when editable is NOT set', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.editable-4', container),
            input = findInput('text', entry);

      expect(input).not.to.have.property('disabled', true);
    });


    it('should NOT disable input when editable=true', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.editable-5', container),
            input = findInput('text', entry);

      expect(input).not.to.have.property('disabled', true);
    });


    it('should disable string input when editable=false', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.editable-0', container),
            input = findInput('text', entry);

      expect(input).to.have.property('disabled', true);
    });


    it('should disable textarea input when editable=false', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.editable-1', container),
            input = findTextarea(entry);

      expect(input).to.have.property('disabled', true);
    });


    it('should disable boolean input when editable=false', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.editable-2', container),
            input = findInput('checkbox', entry);

      expect(input).to.have.property('disabled', true);
    });


    it('should disable dropdown input when editable=false', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.editable-3', container),
            input = findSelect(entry);

      expect(input).to.have.property('disabled', true);
    });


    it('should disable FEEL input when editable=false', async function() {

      // when
      await expectSelected('Task');

      // then
      const entry = findEntry('custom-entry-com.zeebe.example.editable-6', container),
            editor = findEditor(entry);

      expect(editor).to.exist;
      expect(editor.contentEditable).to.equal('false');
    });

  });


  describe('validation', function() {

    [
      [ 'String', 'input' ],
      [ 'Select', 'select' ],
      [ 'TextArea', 'textarea' ]
    ].forEach(function([ name, selector ]) {

      describe(name, function() {

        it('should validate nonEmpty', async function() {

          // given
          await expectSelected('ValidateTask');

          const entry = findEntry(`custom-entry-com.validated-inputs.Task-${selector}-0`, container),
                input = domQuery(selector, entry);

          // assume
          expectError(entry, `${name} - NotEmpty must not be empty.`);

          // when
          changeInput(input, 'FOO');

          // then
          expectValid(entry);
        });


        it('should validate minLength', async function() {

          // given
          await expectSelected('ValidateTask');

          const entry = findEntry(`custom-entry-com.validated-inputs.Task-${selector}-1`, container),
                input = domQuery(selector, entry);

          // assume
          expectError(entry, `${name} - MinLength must be at least 5 characters.`);

          // when
          changeInput(input, 'FOOOOOOO');

          // then
          expectValid(entry);
        });


        it('should validate maxLength', async function() {

          // given
          await expectSelected('ValidateTask');

          const entry = findEntry(`custom-entry-com.validated-inputs.Task-${selector}-2`, container),
                input = domQuery(selector, entry);

          // assume
          expectValid(entry);

          // when
          changeInput(input, 'FOOOOOOO');

          // then
          expectError(entry, `${name} - MaxLength cannot exceed 5 characters.`);
        });


        it('should validate pattern (String)', async function() {

          // given
          await expectSelected('ValidateTask');

          const entry = findEntry(`custom-entry-com.validated-inputs.Task-${selector}-3`, container),
                input = domQuery(selector, entry);

          // assume
          expectError(entry, `${name} - Pattern (String) must match pattern A+B.`);

          // when
          changeInput(input, 'AAAB');

          // then
          expectValid(entry);
        });


        it('should validate pattern (String + Message)', async function() {

          // given
          await expectSelected('ValidateTask');

          const entry = findEntry(`custom-entry-com.validated-inputs.Task-${selector}-4`, container),
                input = domQuery(selector, entry);

          // assume
          expectError(entry, `${name} - Pattern (String + Message) Must start with https://`);

          // when
          changeInput(input, 'https://');

          // then
          expectValid(entry);
        });


        it('should validate pattern (Integer)', async function() {

          // given
          await expectSelected('ValidateTask');

          const entry = findEntry(`custom-entry-com.validated-inputs.Task-${selector}-5`, container),
                input = domQuery(selector, entry);

          // assume
          expectError(entry, `${name} - Pattern (Integer) Must be positive integer`);

          // when
          changeInput(input, '20');

          // then
          expectValid(entry);
        });

      });

    });


    it('should work with conditional properties', inject(
      async function(elementTemplates, elementRegistry) {

        // given
        await expectSelected('ValidatedConditionalTask');
        const task = elementRegistry.get('ValidatedConditionalTask');
        const template = templates.find(t => t.id === 'com.validated-inputs-conditional.Task');

        // when
        await act(() => {
          elementTemplates.applyTemplate(task, template);
        });

        // then
        const entry = findEntry('custom-entry-com.validated-inputs-conditional.Task-authentication-1', container),
              input = domQuery('input', entry);
        expectError(entry, 'Bearer token must not be empty.');

        // and when
        changeInput(input, '123456');

        // then
        expectValid(entry);
      })
    );

  });


  describe('default-types', function() {

    beforeEach(bootstrapPropertiesPanel(defaultTypesDiagramXML, {
      container,
      debounceInput: false,
      elementTemplates: defaultTypesElementTemplates,
      moddleExtensions: {
        zeebe: zeebeModdlePackage
      },
      modules: [
        BpmnPropertiesPanel,
        coreModule,
        elementTemplatesModule,
        modelingModule
      ]
    }));


    it('should display String as default - property', async function() {

      // given
      await expectSelected('RestTask');

      const entry = findEntry('custom-entry-com.example.default-types-0', container),
            input = findInput('text', entry);

      // then
      expect(input).to.exist;
    });


    it('should display String as default - zeebe:taskDefinition:type', async function() {

      // given
      await expectSelected('RestTask');

      const entry = findEntry('custom-entry-com.example.default-types-1', container),
            input = findInput('text', entry);

      // then
      expect(input).to.exist;
    });


    it('should display String as default - zeebe:taskHeader', async function() {

      // given
      await expectSelected('RestTask');

      const entry = findEntry('custom-entry-com.example.default-types-2', container),
            input = findInput('text', entry);

      // then
      expect(input).to.exist;
    });


    it('should display String as default - zeebe:input', async function() {

      // given
      await expectSelected('RestTask');

      const entry = findEntry('custom-entry-com.example.default-types-3', container),
            input = findInput('text', entry);

      // then
      expect(input).to.exist;
    });


    it('should display String as default - zeebe:output', async function() {

      // given
      await expectSelected('RestTask');

      const entry = findEntry('custom-entry-com.example.default-types-4', container),
            input = findInput('text', entry);

      // then
      expect(input).to.exist;
    });


    it('should display String as default - zeebe:property', async function() {

      // given
      await expectSelected('RestTask');

      const entry = findEntry('custom-entry-com.example.default-types-5', container),
            input = findInput('text', entry);

      // then
      expect(input).to.exist;
    });

  });


  describe('default values', function() {

    beforeEach(bootstrapPropertiesPanel(defaultValuesDiagramXML, {
      container,
      debounceInput: false,
      elementTemplates: defaultValuesElementTemplates,
      moddleExtensions: {
        zeebe: zeebeModdlePackage
      },
      modules: [
        BpmnPropertiesPanel,
        coreModule,
        elementTemplatesModule,
        modelingModule
      ]
    }));

    beforeEach(inject(async function(elementTemplates) {

      // given
      const task = await expectSelected('Task');
      const template = defaultValuesElementTemplates[0];

      await act(() => {
        elementTemplates.applyTemplate(task, template);
      });
    }));


    it('should NOT be marked as edited if property value is same as default value', async function() {

      // when
      const group = getGroupById('group-ElementTemplates__CustomProperties-default-values');

      // then
      await waitFor(() => {
        expect(domQuery('.bio-properties-panel-dot', group)).to.not.exist;
      });

    });


    it('should be marked as edited if property value is changed', function() {

      const entry = findEntry('custom-entry-com.example.default-values-default-values-0', container),
            input = findInput('text', entry),
            group = getGroupById('group-ElementTemplates__CustomProperties-default-values');

      // when
      changeInput(input, 'foo');

      // then
      return waitFor(() => {
        expect(domQuery('.bio-properties-panel-dot', group)).to.exist;
      });
    });


    it('should NOT be marked as edited if there is no default value', function() {

      // when
      const group = getGroupById('group-ElementTemplates__CustomProperties-no-default-values');

      // then
      return waitFor(() => {
        expect(domQuery('.bio-properties-panel-dot', group)).to.not.exist;
      });
    });


    it('should be marked as edited when property is changed to empty property', function() {

      // given
      const entry = findEntry('custom-entry-com.example.default-values-default-values-0', container),
            input = findInput('text', entry);

      // when
      changeInput(input, '');
      const group = getGroupById('group-ElementTemplates__CustomProperties-default-values');

      // then
      return waitFor(() => {
        expect(domQuery('.bio-properties-panel-dot', group)).to.exist;
      });
    });


    it('should NOT be marked as edited when property is changed back to empty (default="")', async function() {

      // given
      const entry = findEntry('custom-entry-com.example.default-values-default-values-2', container),
            input = findInput('text', entry);

      // when
      changeInput(input, 'some value');

      // assume
      const group = getGroupById('group-ElementTemplates__CustomProperties-default-values');
      await waitFor(() => {
        expect(domQuery('.bio-properties-panel-dot', group)).to.exist;
      });

      // and when
      changeInput(input, '');

      // then
      await waitFor(() => {
        expect(domQuery('.bio-properties-panel-dot', group), 'marker should be removed').not.to.exist;
      });
    });

  });


  describe('generated values', function() {

    beforeEach(bootstrapPropertiesPanel(generatedValuesDiagramXML, {
      container,
      debounceInput: false,
      elementTemplates: generatedValuesElementTemplates,
      moddleExtensions: {
        zeebe: zeebeModdlePackage
      },
      modules: [
        BpmnPropertiesPanel,
        coreModule,
        elementTemplatesModule,
        modelingModule
      ]
    }));

    beforeEach(inject(async function(elementTemplates) {

      // given
      const task = await expectSelected('Task');
      const template = generatedValuesElementTemplates[0];

      return act(() => {
        elementTemplates.applyTemplate(task, template);
      });
    }));


    it('should be marked as edited for generated values', function() {

      // when
      const group = getGroupById('ElementTemplates__CustomProperties');

      // then
      return waitFor(() => {
        expect(domQuery('.bio-properties-panel-dot', group)).to.exist;
      });
    });


    it('should be marked as edited for generated values when input is cleared', function() {

      // given
      const entry = findEntry('custom-entry-com.example.generated-values-0', container),
            input = findTextarea(entry);

      // when
      changeInput(input, '');
      const group = getGroupById('ElementTemplates__CustomProperties');

      // then
      return waitFor(() => {
        expect(domQuery('.bio-properties-panel-dot', group)).to.exist;
      });
    });

  });


  describe('grouping', function() {

    beforeEach(bootstrapPropertiesPanel(groupsDiagramXML, {
      container,
      debounceInput: false,
      elementTemplates: groupsElementTemplates,
      moddleExtensions: {
        zeebe: zeebeModdlePackage
      },
      modules: [
        BpmnPropertiesPanel,
        coreModule,
        elementTemplatesModule,
        modelingModule
      ]
    }));


    it('should create defined groups', async function() {

      // given
      await expectSelected('ServiceTask_1');

      // when
      const groups = getGroupIds(container);

      // then
      expect(groups).to.contain('ElementTemplates__CustomProperties-headers');
      expect(groups).to.contain('ElementTemplates__CustomProperties-payload');
      expect(groups).to.contain('ElementTemplates__CustomProperties-mapping');
      expect(groups).to.contain('ElementTemplates__CustomProperties');
    });


    it('should not open custom groups by default', async function() {

      // given
      await expectSelected('ServiceTask_groupsCollapsed');

      // when
      var customGroups = [
        [ getGroupById('ElementTemplates__CustomProperties-collapsed', container), false ],
        [ getGroupById('ElementTemplates__CustomProperties-open', container), true ],
        [ getGroupById('ElementTemplates__CustomProperties-unspecified', container), false ],
        [ getGroupById('ElementTemplates__CustomProperties', container), false ]
      ];

      // then
      customGroups.forEach(function([ group, open ]) {
        expectGroupOpen(group, open);
      });

    });


    it('should display in defined properties order', async function() {

      // given
      await expectSelected('ServiceTask_1');

      // when
      const groups = getGroupIds(container);

      // then
      expect(groups).to.eql([
        'ElementTemplates__Template',
        'ElementTemplates__CustomProperties-headers',
        'ElementTemplates__CustomProperties-payload',
        'ElementTemplates__CustomProperties-mapping',
        'ElementTemplates__CustomProperties',
      ]);
    });


    it('should not create defined group (no entries)', async function() {

      // given
      await expectSelected('ServiceTask_noEntries');

      // when
      const groups = getGroupIds(container);

      // then
      expect(groups).to.not.contain('ElementTemplates__CustomProperties-headers');
    });


    it('should only create default group', async function() {

      // given
      await expectSelected('ServiceTask_noGroups');

      // when
      const groups = getGroupIds(container);

      // then
      expect(groups).to.eql([
        'ElementTemplates__Template',
        'ElementTemplates__CustomProperties'
      ]);
    });


    it('should not open default group', async function() {

      // given
      await expectSelected('ServiceTask_noGroups');

      // when
      var templateGroup = getGroupById('ElementTemplates__Template', container);
      var customPropertiesGroup = getGroupById('ElementTemplates__CustomProperties', container);


      // then
      expectGroupOpen(templateGroup, false);
      expectGroupOpen(customPropertiesGroup, false);
    });


    it('should not create default group', async function() {

      // given
      await expectSelected('ServiceTask_noDefault');

      // when
      const groups = getGroupIds(container);

      // then
      expect(groups).to.not.contain('ElementTemplates__CustomProperties');
    });


    it('should position into defined groups', async function() {

      // given
      await expectSelected('ServiceTask_1');

      // when
      const entry1 = findEntry('custom-entry-example.com.grouping-headers-0', container);
      const entry2 = findEntry('custom-entry-example.com.grouping-payload-0', container);
      const entry3 = findEntry('custom-entry-example.com.grouping-mapping-0', container);

      // then
      expect(getGroup(entry1)).to.equal('ElementTemplates__CustomProperties-headers');
      expect(getGroup(entry2)).to.equal('ElementTemplates__CustomProperties-payload');
      expect(getGroup(entry3)).to.equal('ElementTemplates__CustomProperties-mapping');
    });


    it('should position into default group (empty group id)', async function() {

      // given
      await expectSelected('ServiceTask_1');

      // when
      const entry = findEntry('custom-entry-example.com.grouping-0', container);

      // then
      expect(getGroup(entry)).to.equal('ElementTemplates__CustomProperties');
    });


    it('should position into default group (non existing group)', async function() {

      // given
      await expectSelected('ServiceTask_nonExisting');

      // when
      const entry = findEntry('custom-entry-example.com.grouping-nonExisting-0', container);

      // then
      expect(getGroup(entry)).to.equal('ElementTemplates__CustomProperties');
    });


    it('should position into defined group (<__proto__> group id)', async function() {

      // given
      await expectSelected('ServiceTask_proto');

      // when
      const entry = findEntry('custom-entry-example.com.grouping-proto-__proto__-0', container);

      // then
      expect(getGroup(entry)).to.equal('ElementTemplates__CustomProperties-__proto__');
    });


    it('should resolve entry id (<__proto__> group id)', inject(async function(elementTemplates) {

      // given
      await expectSelected('ServiceTask_proto');

      const template = elementTemplates.get('example.com.grouping-proto');

      // when
      const entryId = getPropertyEntryId(template, template.properties[ 0 ]);

      // then
      expect(entryId).to.equal('custom-entry-example.com.grouping-proto-__proto__-0');
      expect(findEntry(entryId, container)).to.exist;
    }));


    it('should position into default group (<constructor> group id)', async function() {

      // given
      await expectSelected('ServiceTask_proto');

      // when
      const entry = findEntry('custom-entry-example.com.grouping-proto-0', container);

      // then
      expect(getGroup(entry)).to.equal('ElementTemplates__CustomProperties');
    });

  });


  describe('feel', function() {

    beforeEach(bootstrapPropertiesPanel(feelDiagramXML, {
      container,
      debounceInput: false,
      elementTemplates: feelElementTemplates,
      moddleExtensions: {
        zeebe: zeebeModdlePackage
      },
      modules: [
        BpmnPropertiesPanel,
        coreModule,
        elementTemplatesModule,
        modelingModule
      ]
    }));


    describe('TextField', function() {

      it('should not display icon by default', async function() {

        // when
        await expectSelected('stringTask');

        // then
        const entry = findEntry('custom-entry-my.custom.FeelTask.String-2', container);

        const feelIcon = domQuery('.bio-properties-panel-feel-icon', entry);

        expect(feelIcon).not.to.exist;
      });


      it('should display icons', async function() {

        // when
        await expectSelected('stringTask');

        // then
        const requiredEntry = findEntry('custom-entry-my.custom.FeelTask.String-0', container);
        const optionalEntry = findEntry('custom-entry-my.custom.FeelTask.String-1', container);

        const requiredIcon = domQuery('.bio-properties-panel-feel-icon', requiredEntry);
        const optionalIcon = domQuery('.bio-properties-panel-feel-icon', optionalEntry);

        expect(requiredIcon).to.exist;
        expect(optionalIcon).to.exist;
      });


      describe('validation', function() {

        it('should validate minLength', async function() {

          // given
          await expectSelected('validationTask');

          const entry = findEntry('custom-entry-my.custom.FeelTask.Validation-0', container),
                input = domQuery('input', entry);

          // assume
          expectError(entry, 'A FEEL expression with validation (min length) must be at least 5 characters.');

          // when
          changeInput(input, '=FOO');

          // then
          expectValid(entry);
        });


        it('should not validate maxLength', async function() {

          // given
          await expectSelected('validationTask');

          const entry = findEntry('custom-entry-my.custom.FeelTask.Validation-1', container),
                input = domQuery('input', entry);

          // when
          changeInput(input, 'FOOBAR');

          // assume
          expectError(entry, 'A FEEL expression with validation (max length) cannot exceed 5 characters.');

          // when
          changeInput(input, '=FOOBAR');

          // then
          expectValid(entry);
        });


        it('should not validate pattern', async function() {

          // given
          await expectSelected('validationTask');

          const entry = findEntry('custom-entry-my.custom.FeelTask.Validation-2', container),
                input = domQuery('input', entry);

          // when
          changeInput(input, 'FOO');

          // assume
          expectError(entry, 'A FEEL expression with validation (pattern) must match pattern BAR.');

          // when
          changeInput(input, '=FOO');

          // then
          expectValid(entry);
        });

      });

    });


    describe('TextArea', function() {

      it('should not display icon by default', async function() {

        // when
        await expectSelected('textTask');

        // then
        const entry = findEntry('custom-entry-my.custom.FeelTask.Text-2', container);

        const feelIcon = domQuery('.bio-properties-panel-feel-icon', entry);

        expect(feelIcon).not.to.exist;
      });


      it('should display icons on TextArea', async function() {

        // when
        await expectSelected('textTask');

        // then
        const requiredEntry = findEntry('custom-entry-my.custom.FeelTask.Text-0', container);
        const optionalEntry = findEntry('custom-entry-my.custom.FeelTask.Text-1', container);

        const requiredIcon = domQuery('.bio-properties-panel-feel-icon', requiredEntry);
        const optionalIcon = domQuery('.bio-properties-panel-feel-icon', optionalEntry);

        expect(requiredIcon).to.exist;
        expect(optionalIcon).to.exist;
      });

    });

  });


  describe('placeholder', function() {

    beforeEach(bootstrapPropertiesPanel(placeholderDiagramXML, {
      container,
      debounceInput: false,
      elementTemplates: placeholderElementTemplates,
      moddleExtensions: {
        zeebe: zeebeModdlePackage
      },
      modules: [
        BpmnPropertiesPanel,
        coreModule,
        elementTemplatesModule,
        modelingModule
      ]
    }));


    it('should display placeholder (String)', async function() {

      // given
      await expectSelected('Task_1');

      // when
      const entry = findEntry('custom-entry-placeholder-0', container),
            input = findInput('text', entry);

      // then
      expect(input.placeholder).to.eql('Placeholder');
    });


    it('should display placeholder (Text)', async function() {

      // given
      await expectSelected('Task_1');

      // when
      const entry = findEntry('custom-entry-placeholder-1', container),
            input = findTextarea(entry);

      // then
      expect(input.placeholder).to.eql('Placeholder');
    });


    it('should display placeholder (FEEL, String)', async function() {

      // given
      await expectSelected('Task_1');

      // when
      const entry = findEntry('custom-entry-placeholder-2', container),
            input = domQuery('.bio-properties-panel-input', entry);

      // then
      expect(input.textContent).to.eql('Placeholder');
    });


    it('should display placeholder (FEEL, Text)', async function() {

      // given
      await expectSelected('Task_1');

      // when
      const entry = findEntry('custom-entry-placeholder-3', container),
            input = domQuery('.bio-properties-panel-input', entry);

      // then
      expect(input.textContent).to.eql('Placeholder');
    });

  });

});


// helpers //////////

function clickConfigurationMenuItem(entry, label) {
  openConfigurationMenu(entry);

  fireEvent.click(getConfigurationMenuItem(entry, label));
}

function clickConfigurationOption(entry, name) {
  fireEvent.click(getConfigurationOption(entry, name));
}

function getConfigurationOption(entry, name) {
  return within(entry).getAllByText(name).find(option => {
    return option.closest('li[role="option"]');
  }).closest('li[role="option"]');
}

function getConfigurationMenuItem(entry, label) {
  return within(entry).getByText(label, { selector: 'button' });
}

function openConfigurationMenu(entry) {
  fireEvent.click(within(entry).getByTitle('More actions'));
}


function getConfigurationPlaceholder(entry) {
  const placeholder = domQuery('.bio-properties-panel-configuration-chooser-card--placeholder', entry);

  expect(placeholder, 'configuration chooser placeholder').to.exist;

  return placeholder;
}

function getConfigurationPopover(entry) {
  return domQuery('.bio-properties-panel-configuration-chooser-popover', entry);
}

function getConfigurationRow(entry) {
  return domQuery('.bio-properties-panel-configuration-chooser-popover-row', entry);
}

function getConfigurationRows(entry) {
  return domQueryAll('.bio-properties-panel-configuration-chooser-popover-row', entry);
}

function getConfigurationCreate(entry) {
  return domQuery('.bio-properties-panel-configuration-chooser-create', entry);
}

function getConfigurationSelected(entry) {
  return domQuery('.bio-properties-panel-configuration-chooser-card--selected', entry);
}

function getConfigurationMissing(entry) {
  return domQuery('.bio-properties-panel-configuration-chooser-card--missing', entry);
}

function getConfigurationStatus(entry) {
  return domQuery('[id$="-status"]', entry);
}

function getConfigurationDiagnostic(entry) {
  return domQuery('[id$="-diagnostic"]', entry);
}

function expectNoDiagnostic(entry) {
  const diagnostic = getConfigurationDiagnostic(entry);

  expect(diagnostic).to.exist;
  expect(diagnostic.textContent).to.equal('');
  expect(getConfigurationTrigger(entry).hasAttribute('aria-describedby')).to.be.false;
  expect(entry.classList.contains('has-warning')).to.be.false;
  expect(entry.classList.contains('has-error')).to.be.false;
}

function getConfigurationContextMenu(entry) {
  return domQuery('.bio-properties-panel-configuration-chooser-context-menu', entry);
}


function getConfigurationTrigger(entry) {
  const trigger = domQuery('.bio-properties-panel-configuration-chooser-trigger', entry);

  expect(trigger, 'configuration chooser trigger').to.exist;

  return trigger;
}

function getConfigurationMenuButton(entry) {
  const button = domQuery('.bio-properties-panel-configuration-chooser-menu', entry);

  expect(button, 'configuration chooser actions menu button').to.exist;

  return button;
}

function getConfigurationContextMenuItems(entry) {
  return domQueryAll('.bio-properties-panel-configuration-chooser-context-menu-item', entry);
}

function expectSelected(id) {
  return getBpmnJS().invoke(async function(elementRegistry, selection) {
    const element = elementRegistry.get(id);

    await act(() => {
      selection.select(element);
    });

    return element;
  });
}

function expectError(entry, message) {
  expect(entry).to.not.be.null;

  const errorMessage = domQuery('.bio-properties-panel-error', entry);

  const error = errorMessage && errorMessage.textContent;

  expect(error).to.equal(message);
}

function expectGroupOpen(group, open) {
  expect(group).to.not.be.null;

  const entries = domQuery('.bio-properties-panel-group-entries', group);

  expect(domClasses(entries).contains('open')).to.eql(open);
}

function expectValid(entry) {
  expectError(entry, null);
}

function getGroupIds(container) {
  expect(container).to.not.be.null;

  const groups = domQueryAll('[data-group-id]', container);

  const groupIds = map(groups, group => withoutPrefix(group.dataset.groupId));

  return groupIds;
}

function getGroup(entry) {
  const parent = entry.closest('[data-group-id]');

  return parent && withoutPrefix(parent.dataset.groupId);
}

function getGroupById(id, container) {
  expect(container).to.not.be.null;

  const group = domQuery(
    `[data-group-id=group-${id}]`,
    container
  );

  return group;
}

function openGroup(group) {
  const header = domQuery('.bio-properties-panel-group-header', group);

  return act(() => {
    header.click();
  });
}

function withoutPrefix(groupId) {
  return groupId.slice(6);
}

function findEntry(id, container) {
  expect(container).to.not.be.null;

  return domQuery(`[data-entry-id='${ id }']`, container);
}

function findInput(type, container) {
  expect(container).to.not.be.null;

  return domQuery(`input[type='${ type }']`, container);
}

function findSelect(container) {
  expect(container).to.not.be.null;

  return domQuery('select', container);
}

function findTextarea(container) {
  expect(container).to.not.be.null;

  return domQuery('textarea', container);
}

function findEditor(entry) {
  return domQuery('[role="textbox"]', entry);
}

function expectEditor(entry, value) {
  const editor = findEditor(entry);

  expect(editor).to.exist;
  expect(editor.textContent).to.eql(value);
}
