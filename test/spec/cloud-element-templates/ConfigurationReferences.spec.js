import TestContainer from 'mocha-test-container-support';

import { expect } from 'chai';
import { spy } from 'sinon';

import {
  bootstrapModeler,
  getBpmnJS,
  inject
} from 'test/TestHelper';

import { getBusinessObject } from 'bpmn-js/lib/util/ModelUtil';

import coreModule from 'bpmn-js/lib/core';
import modelingModule from 'bpmn-js/lib/features/modeling';
import elementTemplatesCoreModule from 'src/cloud-element-templates/core';

import zeebeModdlePackage from 'zeebe-bpmn-moddle/resources/zeebe.json';

import { findExtension } from 'src/cloud-element-templates/Helper';
import { createElement } from 'src/utils/ElementUtil';

import diagramXML from './ConfigurationReferences.bpmn';
import templates from './fixtures/configuration-references.json';


describe('provider/cloud-element-templates - ConfigurationReferences', function() {

  let container;

  beforeEach(function() {
    container = TestContainer.get(this);
  });

  beforeEach(bootstrapModeler(diagramXML, {
    container,
    modules: [
      coreModule,
      elementTemplatesCoreModule,
      modelingModule
    ],
    moddleExtensions: {
      zeebe: zeebeModdlePackage
    }
  }));

  let changedSpy;

  beforeEach(inject(function(elementTemplates, eventBus) {
    elementTemplates.set(templates);

    changedSpy = spy();

    eventBus.on('configurationReferences.changed', ({ added, removed }) => changedSpy({ added, removed }));
  }));


  describe('import', function() {

    it('should index references', inject(function(elementTemplates) {

      // then
      expect(getReferences(elementTemplates)).to.have.deep.members([
        [ 'NotifyOperationsTask', 'productionConnection', 'extensionElements.values.1.inputParameters.0.source' ],
        [ 'NotifySalesTask', 'productionConnection', 'extensionElements.values.1.inputParameters.0.source' ],
        [ 'CopyRecordsTask', 'stagingConnection', 'extensionElements.values.0.inputParameters.0.source' ],
        [ 'CopyRecordsTask', 'archiveConnection', 'extensionElements.values.1.properties.0.value' ]
      ]);
    }));


    it('should notify once with all names added', async function() {

      // when
      await getBpmnJS().importXML(diagramXML);

      // then
      expect(changedSpy).to.have.been.calledTwice;

      // diagram.clear
      expectChanged(changedSpy.getCall(0), {
        added: [],
        removed: [ 'productionConnection', 'stagingConnection', 'archiveConnection' ]
      });

      // import.done
      expectChanged(changedSpy.getCall(1), {
        added: [ 'productionConnection', 'stagingConnection', 'archiveConnection' ],
        removed: []
      });
    });

  });


  describe('read', function() {

    it('should return copies of references and paths', inject(function(elementTemplates) {

      // given
      const references = elementTemplates.getConfigurationReferences();
      const expected = getReferences(elementTemplates);

      // when
      references[0].name = 'otherConnection';
      references[0].path.splice(0);
      references.pop();

      // then
      expect(getReferences(elementTemplates)).to.eql(expected);
    }));


    it('should read from the index without walking the model', inject(function(elementRegistry, elementTemplates) {

      // given
      const element = elementRegistry.get('CopyRecordsTask');
      const getSpy = spy(getBusinessObject(element), 'get');

      // when
      elementTemplates.getConfigurationReferences(element);
      elementTemplates.getConfigurationReferences();

      // then
      expect(getSpy).not.to.have.been.called;
    }));

  });


  describe('clear', function() {

    it('should remove all references', inject(function(bpmnjs, elementTemplates) {

      // when
      bpmnjs.clear();

      // then
      expect(elementTemplates.getConfigurationReferences()).to.be.empty;

      expect(changedSpy).to.have.been.calledOnce;
      expectChanged(changedSpy.getCall(0), {
        added: [],
        removed: [ 'productionConnection', 'stagingConnection', 'archiveConnection' ]
      });
    }));

  });


  describe('change', function() {

    it('should expose the new state to event listeners', inject(function(elementRegistry, elementTemplates, modeling, eventBus) {

      // given
      const element = elementRegistry.get('CopyRecordsTask');
      const readSpy = spy(() => {
        expect(getReferences(elementTemplates, element)[0][1]).to.eql('backupConnection');
      });

      eventBus.on('configurationReferences.changed', readSpy);
      eventBus.on('elements.changed', readSpy);

      // when
      modeling.updateModdleProperties(element, getInput(element, 0), {
        source: '=camunda.vars.env.backupConnection'
      });

      // then
      expect(readSpy).to.have.been.calledTwice;
    }));


    it('should only walk changed elements', inject(function(elementRegistry, modeling) {

      // given
      const element = elementRegistry.get('CopyRecordsTask');
      const unchanged = elementRegistry.get('NotifyOperationsTask');
      const getSpy = spy(getBusinessObject(unchanged), 'get');

      // when
      modeling.updateModdleProperties(element, getInput(element, 0), {
        source: '=camunda.vars.env.backupConnection'
      });

      // then
      expect(getSpy).not.to.have.been.called;
    }));


    [
      '=camunda.vars.cluster.backupConnection',
      '=camunda.secrets.env.backupConnection',
      '=camunda.vars.env.',
      'backupConnection'
    ].forEach(source => {

      it('should not index ' + source, inject(function(elementRegistry, elementTemplates, modeling) {

        // given
        const element = elementRegistry.get('CopyRecordsTask');

        // when
        modeling.updateModdleProperties(element, getInput(element, 0), { source });

        // then
        expect(getReferences(elementTemplates, element)).to.eql([
          [ 'CopyRecordsTask', 'archiveConnection', 'extensionElements.values.1.properties.0.value' ]
        ]);
      }));

    });


    it('should ignore template properties and conditions', inject(function(elementTemplates) {

      // given
      const expected = getReferences(elementTemplates);

      // when
      elementTemplates.set([]);

      // then
      expect(getReferences(elementTemplates)).to.eql(expected);
      expect(changedSpy).not.to.have.been.called;
    }));


    it('should add reference', inject(function(elementRegistry, elementTemplates) {

      // given
      const element = elementRegistry.get('NotifySalesTask');

      // when
      elementTemplates.setPropertyValue(element, getProperty(elementTemplates, element, 'connection'), '=camunda.vars.env.salesConnection');

      // then
      expect(getReferences(elementTemplates, element)).to.eql([
        [ 'NotifySalesTask', 'salesConnection', 'extensionElements.values.1.inputParameters.0.source' ]
      ]);

      expect(changedSpy).to.have.been.calledOnce;

      // productionConnection is still used by NotifyOperationsTask
      expectChanged(changedSpy.getCall(0), {
        added: [ 'salesConnection' ],
        removed: []
      });
    }));


    it('should add reference to element without template', inject(function(elementRegistry, elementTemplates, modeling, bpmnFactory) {

      // given
      const element = elementRegistry.get('ReviewTask');

      const businessObject = getBusinessObject(element);

      const extensionElements = createElement('bpmn:ExtensionElements', {}, businessObject, bpmnFactory);
      const zeebeProperties = createElement('zeebe:Properties', {}, extensionElements, bpmnFactory);
      const property = createElement('zeebe:Property', {
        name: 'connection',
        value: '=camunda.vars.env.reviewConnection'
      }, zeebeProperties, bpmnFactory);

      zeebeProperties.get('properties').push(property);
      extensionElements.get('values').push(zeebeProperties);

      // when
      modeling.updateProperties(element, { extensionElements });

      // then
      expect(getReferences(elementTemplates, element)).to.eql([
        [ 'ReviewTask', 'reviewConnection', 'extensionElements.values.0.properties.0.value' ]
      ]);

      expectChanged(changedSpy.getCall(0), {
        added: [ 'reviewConnection' ],
        removed: []
      });
    }));


    it('should add reference without parent links', inject(function(elementRegistry, elementTemplates, modeling, bpmnFactory) {

      // given
      const element = elementRegistry.get('ReviewTask');

      // e.g. created by a host without setting `$parent`
      const extensionElements = bpmnFactory.create('bpmn:ExtensionElements', {
        values: [
          bpmnFactory.create('zeebe:IoMapping', {
            inputParameters: [
              bpmnFactory.create('zeebe:Input', {
                target: 'connection',
                source: '=camunda.vars.env.reviewConnection'
              })
            ]
          })
        ]
      });

      // when
      modeling.updateProperties(element, { extensionElements });

      // then
      expect(getReferences(elementTemplates, element)).to.eql([
        [ 'ReviewTask', 'reviewConnection', 'extensionElements.values.0.inputParameters.0.source' ]
      ]);

      expectChanged(changedSpy.getCall(0), {
        added: [ 'reviewConnection' ],
        removed: []
      });
    }));


    it('should change reference', inject(function(elementRegistry, elementTemplates, modeling) {

      // given
      const element = elementRegistry.get('CopyRecordsTask');

      const input = getInput(element, 0);

      // when
      modeling.updateModdleProperties(element, input, { source: '=camunda.vars.env.backupConnection' });

      // then
      expect(getReferences(elementTemplates, element)).to.eql([
        [ 'CopyRecordsTask', 'backupConnection', 'extensionElements.values.0.inputParameters.0.source' ],
        [ 'CopyRecordsTask', 'archiveConnection', 'extensionElements.values.1.properties.0.value' ]
      ]);

      expect(changedSpy).to.have.been.calledOnce;
      expectChanged(changedSpy.getCall(0), {
        added: [ 'backupConnection' ],
        removed: [ 'stagingConnection' ]
      });
    }));


    it('should remove reference', inject(function(elementRegistry, elementTemplates, modeling) {

      // given
      const element = elementRegistry.get('CopyRecordsTask');

      // when
      // e.g. replaced with a plain value
      modeling.updateModdleProperties(element, getInput(element, 0), { source: 'staging' });

      // then
      expect(getReferences(elementTemplates, element)).to.eql([
        [ 'CopyRecordsTask', 'archiveConnection', 'extensionElements.values.1.properties.0.value' ]
      ]);

      expectChanged(changedSpy.getCall(0), {
        added: [],
        removed: [ 'stagingConnection' ]
      });
    }));


    it('should report name removed with its last use only', inject(function(elementRegistry, elementTemplates, modeling) {

      // given
      const operationsTask = elementRegistry.get('NotifyOperationsTask'),
            salesTask = elementRegistry.get('NotifySalesTask');

      // when
      modeling.updateModdleProperties(operationsTask, getInput(operationsTask, 0), { source: '' });

      // then
      expectChanged(changedSpy.getCall(0), {
        added: [],
        removed: []
      });

      // when
      modeling.updateModdleProperties(salesTask, getInput(salesTask, 0), { source: '' });

      // then
      expectChanged(changedSpy.getCall(1), {
        added: [],
        removed: [ 'productionConnection' ]
      });

      expect(elementTemplates.getConfigurationReferences().map(({ name }) => name)).not.to.include('productionConnection');
    }));


    it('should notify on path-only change', inject(function(elementRegistry, elementTemplates, modeling, bpmnFactory) {

      // given
      const element = elementRegistry.get('NotifyOperationsTask');

      const ioMapping = findExtension(element, 'zeebe:IoMapping');

      const input = createElement('zeebe:Input', { target: 'subject', source: 'Alert' }, ioMapping, bpmnFactory);

      // when
      // insert an input before the reference
      modeling.updateModdleProperties(element, ioMapping, {
        inputParameters: [ input, ...ioMapping.get('inputParameters') ]
      });

      // then
      expect(getReferences(elementTemplates, element)).to.eql([
        [ 'NotifyOperationsTask', 'productionConnection', 'extensionElements.values.1.inputParameters.1.source' ]
      ]);

      expect(changedSpy).to.have.been.calledOnce;
      expectChanged(changedSpy.getCall(0), {
        added: [],
        removed: []
      });
    }));


    it('should follow replaced reference', inject(function(elementRegistry, elementTemplates, modeling, bpmnFactory) {

      // given
      const element = elementRegistry.get('NotifyOperationsTask');

      const ioMapping = findExtension(element, 'zeebe:IoMapping');

      const [ input, ...inputs ] = ioMapping.get('inputParameters');

      const replacement = createElement('zeebe:Input', {
        target: input.get('target'),
        source: input.get('source')
      }, ioMapping, bpmnFactory);

      // when
      // e.g. re-created by a template
      modeling.updateModdleProperties(element, ioMapping, {
        inputParameters: [ replacement, ...inputs ]
      });

      // then
      expect(getReferences(elementTemplates, element)).to.eql([
        [ 'NotifyOperationsTask', 'productionConnection', 'extensionElements.values.1.inputParameters.0.source' ]
      ]);

      expect(changedSpy).not.to.have.been.called;
    }));


    it('should not notify on unrelated change', inject(function(elementRegistry, modeling) {

      // given
      const element = elementRegistry.get('NotifyOperationsTask');

      // when
      modeling.updateLabel(element, 'Alert operations');
      modeling.moveElements([ element ], { x: 0, y: 100 });
      modeling.updateModdleProperties(element, getInput(element, 1), { source: 'on-call' });

      // then
      expect(changedSpy).not.to.have.been.called;
    }));

  });


  describe('delete', function() {

    it('should remove references', inject(function(elementRegistry, elementTemplates, modeling) {

      // given
      const element = elementRegistry.get('CopyRecordsTask');

      // when
      modeling.removeElements([ element ]);

      // then
      expect(elementTemplates.getConfigurationReferences(element)).to.be.empty;
      expect(getReferences(elementTemplates).map(([ id ]) => id)).not.to.include('CopyRecordsTask');

      expectChanged(changedSpy.getCall(0), {
        added: [],
        removed: [ 'stagingConnection', 'archiveConnection' ]
      });
    }));


    it('should notify once per change', inject(function(elementRegistry, modeling) {

      // when
      modeling.removeElements([
        elementRegistry.get('NotifyOperationsTask'),
        elementRegistry.get('CopyRecordsTask')
      ]);

      // then
      expect(changedSpy).to.have.been.calledOnce;
      expectChanged(changedSpy.getCall(0), {
        added: [],
        removed: [ 'stagingConnection', 'archiveConnection' ]
      });
    }));


    it('should undo', inject(function(elementRegistry, elementTemplates, modeling, commandStack) {

      // given
      const element = elementRegistry.get('CopyRecordsTask');

      modeling.removeElements([ element ]);

      // when
      commandStack.undo();

      // then
      expect(getReferences(elementTemplates, element)).to.eql([
        [ 'CopyRecordsTask', 'stagingConnection', 'extensionElements.values.0.inputParameters.0.source' ],
        [ 'CopyRecordsTask', 'archiveConnection', 'extensionElements.values.1.properties.0.value' ]
      ]);

      expect(changedSpy).to.have.been.calledTwice;
      expectChanged(changedSpy.getCall(1), {
        added: [ 'stagingConnection', 'archiveConnection' ],
        removed: []
      });
    }));


    it('should redo', inject(function(elementRegistry, elementTemplates, modeling, commandStack) {

      // given
      const element = elementRegistry.get('CopyRecordsTask');

      modeling.removeElements([ element ]);

      commandStack.undo();

      // when
      commandStack.redo();

      // then
      expect(elementTemplates.getConfigurationReferences(element)).to.be.empty;

      expect(changedSpy).to.have.been.calledThrice;
      expectChanged(changedSpy.getCall(2), {
        added: [],
        removed: [ 'stagingConnection', 'archiveConnection' ]
      });
    }));

  });


  describe('undo / redo', function() {

    it('should restore changed reference', inject(function(elementRegistry, elementTemplates, modeling, commandStack) {

      // given
      const element = elementRegistry.get('CopyRecordsTask');

      modeling.updateModdleProperties(element, getInput(element, 0), { source: '=camunda.vars.env.backupConnection' });

      // when
      commandStack.undo();

      // then
      expect(getReferences(elementTemplates, element)).to.eql([
        [ 'CopyRecordsTask', 'stagingConnection', 'extensionElements.values.0.inputParameters.0.source' ],
        [ 'CopyRecordsTask', 'archiveConnection', 'extensionElements.values.1.properties.0.value' ]
      ]);

      expectChanged(changedSpy.getCall(1), {
        added: [ 'stagingConnection' ],
        removed: [ 'backupConnection' ]
      });

      // when
      commandStack.redo();

      // then
      expect(getReferences(elementTemplates, element)[0][1]).to.eql('backupConnection');

      expectChanged(changedSpy.getCall(2), {
        added: [ 'backupConnection' ],
        removed: [ 'stagingConnection' ]
      });
    }));


    it('should restore shifted path', inject(function(elementRegistry, elementTemplates, modeling, commandStack, bpmnFactory) {

      // given
      const element = elementRegistry.get('NotifyOperationsTask');

      const ioMapping = findExtension(element, 'zeebe:IoMapping');

      const input = createElement('zeebe:Input', { target: 'subject', source: 'Alert' }, ioMapping, bpmnFactory);

      modeling.updateModdleProperties(element, ioMapping, {
        inputParameters: [ input, ...ioMapping.get('inputParameters') ]
      });

      // when
      commandStack.undo();

      // then
      expect(getReferences(elementTemplates, element)).to.eql([
        [ 'NotifyOperationsTask', 'productionConnection', 'extensionElements.values.1.inputParameters.0.source' ]
      ]);

      expect(changedSpy).to.have.been.calledTwice;
      expectChanged(changedSpy.getCall(1), {
        added: [],
        removed: []
      });
    }));

  });

});


// helpers //////////////////

/**
 * @return { [ string, string, string ][] } references as [ element id, name, path ]
 */
function getReferences(elementTemplates, element) {
  return elementTemplates.getConfigurationReferences(element).map(({ element, name, path }) => {
    return [ element.id, name, path.join('.') ];
  });
}

function getProperty(elementTemplates, element, id) {
  return elementTemplates.get(element).properties.find(property => property.id === id);
}

function getInput(element, index) {
  return findExtension(element, 'zeebe:IoMapping').get('inputParameters')[ index ];
}

function expectChanged(call, { added, removed }) {
  expect(call.args[0].added).to.have.members(added);
  expect(call.args[0].removed).to.have.members(removed);
}
