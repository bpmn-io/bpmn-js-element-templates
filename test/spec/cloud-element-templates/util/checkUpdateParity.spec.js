import { expect } from 'chai';

import coreModule from 'bpmn-js/lib/core';
import modelingModule from 'bpmn-js/lib/features/modeling';

import zeebeModdlePackage from 'zeebe-bpmn-moddle/resources/zeebe.json';

import {
  bootstrapModeler,
  getBpmnJS
} from 'test/TestHelper';

import elementTemplatesCoreModule from 'src/cloud-element-templates/core';

import { checkUpdate } from 'src/cloud-element-templates/util/checkUpdate';

import { getDefaultFixedValue, isUserInput } from 'src/cloud-element-templates/util/carryOverUtil';

import { isPropertyActive } from 'src/cloud-element-templates/util/conditionUtil';

import {
  getPropertyValue,
  setPropertyValue
} from 'src/cloud-element-templates/util/propertyUtil';

const diagramXML = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" id="Definitions_1" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_1" isExecutable="true" />
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1" />
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;

const taskType = { type: 'zeebe:taskDefinition', property: 'type' };

const url = { type: 'zeebe:input', name: 'url' };
const endpoint = { type: 'zeebe:input', name: 'endpoint' };
const method = { type: 'zeebe:taskHeader', key: 'method' };

const authType = { type: 'zeebe:input', name: 'authType' };
const authenticationType = { type: 'zeebe:input', name: 'authentication.type' };

function authDropdown(id, binding, value) {
  return {
    id,
    label: 'Auth type',
    type: 'Dropdown',
    binding,
    ...(value && { value }),
    choices: [
      { name: 'None', value: 'none' },
      { name: 'Basic', value: 'basic' },
      { name: 'Bearer', value: 'bearer' }
    ]
  };
}

function token(condition) {
  return { label: 'Token', type: 'String', binding: { type: 'zeebe:input', name: 'token' }, condition };
}

const credential = {
  id: 'credential',
  label: 'Credential',
  type: 'String',
  optional: true,
  binding: { type: 'zeebe:input', name: 'credential' }
};

const methodDropdown = {
  label: 'Method',
  type: 'Dropdown',
  binding: method,
  choices: [
    { name: 'GET', value: 'GET' },
    { name: 'POST', value: 'POST' },
    { name: 'PUT', value: 'PUT' }
  ]
};

/**
 * Template changes, and the user input they keep, move or drop.
 */
const SCENARIOS = {
  'kept': [
    [ { label: 'URL', type: 'String', binding: url } ],
    [ { label: 'URL', type: 'String', binding: url } ]
  ],
  'dropped': [
    [ { label: 'URL', type: 'String', binding: url } ],
    [ { label: 'Endpoint', type: 'String', binding: endpoint } ]
  ],
  'moved': [
    [ { label: 'URL', type: 'String', binding: url } ],
    [ { label: 'Endpoint', type: 'String', binding: endpoint } ],
    [ { beforeVersion: 2, hints: [ { from: url, to: endpoint } ] } ]
  ],
  'Hidden': [
    [ { label: 'URL', type: 'String', binding: url } ],
    [ { type: 'Hidden', value: 'https://example.com', binding: url } ]
  ],
  'choices changed': [
    [ methodDropdown ],
    [ { ...methodDropdown, choices: [ { name: 'GET', value: 'get' }, { name: 'POST', value: 'POST' } ] } ]
  ],
  'choices mapped': [
    [ methodDropdown ],
    [ { ...methodDropdown, choices: [ { name: 'GET', value: 'get' }, { name: 'POST', value: 'post' } ] } ],
    [ { beforeVersion: 2, hints: [ { from: method, to: method, values: { GET: 'get', '*': 'post' } } ] } ]
  ],
  'choices mapped to invalid choice': [
    [ methodDropdown ],
    [ methodDropdown ],
    [ { beforeVersion: 2, hints: [ { from: method, to: method, values: { PUT: 'PATCH' } } ] } ]
  ],
  'text to choices': [
    [ { label: 'Method', type: 'String', binding: method } ],
    [ methodDropdown ]
  ],
  'task definition alias': [
    [ { label: 'Type', type: 'String', binding: { type: 'zeebe:taskDefinition:type' } } ],
    [ { label: 'Type', type: 'String', binding: taskType } ]
  ],
  'condition narrowed': [
    [ authDropdown('authType', authType), token({ property: 'authType', oneOf: [ 'basic', 'bearer' ] }) ],
    [ authDropdown('authType', authType), token({ property: 'authType', equals: 'bearer' }) ],
    undefined,
    [ { authType: 'none' }, { authType: 'basic' }, { authType: 'bearer' } ]
  ],
  'condition covered by property with same binding': [
    [ credential, { label: 'URL', type: 'String', binding: url } ],
    [
      credential,
      { label: 'URL', type: 'String', binding: url, condition: { property: 'credential', isEmpty: true } },
      { label: 'URL override', type: 'String', binding: url, condition: { property: 'credential', isEmpty: false } }
    ],
    undefined,
    [ { credential: '' }, { credential: 'any' } ]
  ],
  'condition on moved property': [
    [ authDropdown('authType', authType), token({ property: 'authType', oneOf: [ 'basic', 'bearer' ] }) ],
    [ authDropdown('auth', authenticationType, 'bearer'), token({ property: 'auth', equals: 'bearer' }) ],
    [ { beforeVersion: 2, hints: [ { from: authType, to: authenticationType } ] } ],
    [ { authType: 'none' }, { authType: 'basic' }, { authType: 'bearer' } ]
  ]
};


/**
 * Changes templates through the core, and verifies that `checkUpdate`
 * reports exactly the user input the core drops.
 */
describe('cloud-element-templates/util - checkUpdate (core parity)', function() {

  beforeEach(bootstrapModeler(diagramXML, {
    modules: [
      coreModule,
      elementTemplatesCoreModule,
      modelingModule
    ],
    moddleExtensions: {
      zeebe: zeebeModdlePackage
    }
  }));


  Object.entries(SCENARIOS).forEach(([ name, [ oldProperties, newProperties, updatePaths, cases = [ {} ] ] ]) => {

    it(name, function() {

      // given
      const oldTemplate = template(1, oldProperties);
      const newTemplate = template(2, newProperties, updatePaths);

      getBpmnJS().invoke(function(elementTemplates) {
        elementTemplates.set([ oldTemplate, newTemplate ]);
      });

      const findings = checkUpdate(oldTemplate, newTemplate);

      const driverIds = Object.keys(cases[0]);

      for (const property of oldTemplate.properties) {
        if (property.type === 'Hidden' || driverIds.includes(property.id)) {
          continue;
        }

        const values = property.choices
          ? property.choices.map(choice => choice.value)
          : [ 'user input' ];

        for (const value of values) {

          // when
          const dropped = cases.filter(given => {
            return isActive(oldTemplate, property, given) &&
              !isKept(oldTemplate, newTemplate, property, value, given);
          });

          // then
          const finding = findings.find(finding => {
            return finding.type === 'drop' &&
              finding.binding === property.binding &&
              (finding.value === undefined || finding.value === value);
          });

          const message = `${ property.label } <${ value }>`;

          if (finding) {
            expect(dropped, `${ message } is reported as dropped, but kept`).not.to.be.empty;

            if (finding.when) {
              const given = getCase(oldTemplate, finding.when);

              expect(
                dropped.some(other => JSON.stringify(other) === JSON.stringify(given)),
                `${ message } is kept in the reported case ${ JSON.stringify(given) }`
              ).to.be.true;
            }
          } else if (isUserInput(value, property)) {
            expect(dropped, `${ message } is dropped, but not reported`).to.be.empty;
          }
        }
      }
    });

  });

});


// helpers //////////

function template(version, properties, updatePaths) {
  return {
    id: 'example',
    name: 'Example',
    version,
    appliesTo: [ 'bpmn:Task' ],
    elementType: { value: 'bpmn:ServiceTask' },
    properties: [
      ...properties,
      ...(properties.some(property => property.binding.type.startsWith('zeebe:taskDefinition'))
        ? []
        : [ { type: 'Hidden', value: 'example', binding: taskType } ])
    ],
    updatePaths
  };
}

/**
 * Whether a property applies in the given case.
 */
function isActive(template, property, given) {
  return isPropertyActive(property, template.properties, other => {
    return other.id in given ? given[ other.id ] : getDefaultFixedValue(other);
  });
}

/**
 * Get the case a finding names in `when`, as property values by id.
 */
function getCase(template, when) {
  return Object.fromEntries(when.map(({ path, equals, isEmpty }) => {
    const property = template.properties[ path.split('/').pop() ];

    return [ property.id, isEmpty ? '' : equals !== undefined ? equals : 'any' ];
  }));
}

/**
 * Change an element with the given values from the old to the new template,
 * and check whether the value, or the value it maps to, is kept.
 */
function isKept(oldTemplate, newTemplate, property, value, given = {}) {
  return getBpmnJS().invoke(function(bpmnFactory, canvas, commandStack, elementFactory, elementTemplates, modeling) {
    const shape = modeling.createShape(
      elementFactory.createShape({ type: 'bpmn:Task' }),
      { x: 100, y: 100 },
      canvas.getRootElement()
    );

    let element = elementTemplates.applyTemplate(shape, oldTemplate);

    for (const [ id, givenValue ] of Object.entries(given)) {
      const driver = oldTemplate.properties.find(other => other.id === id);

      setPropertyValue(bpmnFactory, commandStack, element, driver, givenValue);
    }

    setPropertyValue(bpmnFactory, commandStack, element, property, value);

    element = elementTemplates.applyTemplate(element, newTemplate);

    const expected = [ value, ...getMappedValues(newTemplate, value) ];

    return newTemplate.properties.some(newProperty => {
      return newProperty.type !== 'Hidden' &&
        expected.includes(getPropertyValue(element, newProperty));
    });
  });
}

function getMappedValues(template, value) {
  return (template.updatePaths || []).flatMap(({ hints = [] }) => {
    return hints.map(({ values = {} }) => values[ value ] || values[ '*' ]).filter(Boolean);
  });
}
