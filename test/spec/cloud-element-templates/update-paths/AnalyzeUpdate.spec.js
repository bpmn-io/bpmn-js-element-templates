import { expect } from 'chai';

import coreModule from 'bpmn-js/lib/core';
import modelingModule from 'bpmn-js/lib/features/modeling';

import zeebeModdlePackage from 'zeebe-bpmn-moddle/resources/zeebe.json';

import {
  bootstrapModeler,
  getBpmnJS
} from 'test/TestHelper';

import {
  analyzeCloudElementTemplateUpdate,
  CloudElementTemplatesCoreModule
} from 'src/core';

const emptyDiagramXML = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" id="Definitions_1" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_1" isExecutable="true" />
</bpmn:definitions>`;


/**
 * Each scenario updates an element, modeled as a user would, to a new template
 * version. It states what the update keeps and drops (assuming) and verifies
 * the analysis reports exactly that (then).
 *
 * A failing assumption flags a stale scenario, not a bug in the analysis.
 */
describe('cloud-element-templates - analyze update', function() {

  beforeEach(bootstrapModeler(emptyDiagramXML, {
    modules: [
      coreModule,
      CloudElementTemplatesCoreModule,
      modelingModule
    ],
    moddleExtensions: {
      zeebe: zeebeModdlePackage
    }
  }));


  describe('REST connector', function() {

    const url = { type: 'zeebe:input', name: 'url' };
    const endpoint = { type: 'zeebe:input', name: 'endpoint' };
    const method = { type: 'zeebe:input', name: 'method' };
    const body = { type: 'zeebe:input', name: 'body' };
    const timeout = { type: 'zeebe:input', name: 'connectionTimeoutInSeconds' };
    const authenticationType = { type: 'zeebe:input', name: 'authentication.type' };
    const token = { type: 'zeebe:input', name: 'authentication.token' };
    const apiKey = { type: 'zeebe:input', name: 'apiKey' };
    const apiKeyValue = { type: 'zeebe:input', name: 'authentication.value' };

    const urlField = { label: 'URL', type: 'String', binding: url };

    const methodDropdown = {
      id: 'method',
      label: 'Method',
      type: 'Dropdown',
      value: 'GET',
      binding: method,
      choices: [
        { name: 'GET', value: 'GET' },
        { name: 'POST', value: 'POST' },
        { name: 'PATCH', value: 'PATCH' }
      ]
    };

    function authDropdown(choices) {
      return {
        id: 'authType',
        label: 'Authentication',
        type: 'Dropdown',
        value: 'noAuth',
        binding: authenticationType,
        choices
      };
    }

    const authChoices = [
      { name: 'None', value: 'noAuth' },
      { name: 'Basic', value: 'basic' },
      { name: 'Bearer token', value: 'bearer' }
    ];

    function tokenField(condition) {
      return { label: 'Token', type: 'String', binding: token, condition };
    }


    it('should accept compatible update', async function() {

      // given
      const v1 = rest(1, [ urlField, methodDropdown ]);

      const v2 = rest(2, [
        urlField,
        methodDropdown,
        { label: 'Connection timeout', type: 'Number', binding: timeout }
      ]);

      const element = given(v1, { url: 'https://example.com', method: 'POST' });

      // assuming
      await expectUpdate(element, v2, { url: 'https://example.com', method: 'POST' });

      // then
      expect(analyze(v1, v2)).to.be.empty;
    });


    it('should report removed URL', async function() {

      // given
      const v1 = rest(1, [ urlField ]);

      const v2 = rest(2, [
        { label: 'Endpoint', type: 'String', binding: endpoint }
      ]);

      const element = given(v1, { url: 'https://example.com' });

      // assuming
      await expectUpdate(element, v2, {});

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'removed',
          binding: url,
          label: 'URL',
          oldPath: '/properties/0',
          message: 'URL: not carried over, removed'
        }
      ]);
    });


    it('should accept URL moved by update path', async function() {

      // given
      const v1 = rest(1, [ urlField ]);

      const v2 = rest(2, [
        { label: 'Endpoint', type: 'String', binding: endpoint }
      ], [
        { beforeVersion: 2, hints: [ { from: url, to: endpoint } ] }
      ]);

      const element = given(v1, { url: 'https://example.com' });

      // assuming
      await expectUpdate(element, v2, { endpoint: 'https://example.com' });

      // then
      expect(analyze(v1, v2)).to.be.empty;
    });


    it('should report URL fixed by template', async function() {

      // given
      const v1 = rest(1, [ urlField ]);

      const v2 = rest(2, [
        { type: 'Hidden', value: 'https://api.example.com', binding: url }
      ]);

      const element = given(v1, { url: 'https://example.com' });

      // assuming
      await expectUpdate(element, v2, { url: 'https://api.example.com' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'removed',
          binding: url,
          label: 'URL',
          oldPath: '/properties/0',
          newPath: '/properties/0',
          message: 'URL: not carried over, removed'
        }
      ]);
    });


    it('should report removed method', async function() {

      // given
      const v1 = rest(1, [ methodDropdown ]);

      const v2 = rest(2, [
        { ...methodDropdown, choices: methodDropdown.choices.filter(({ value }) => value !== 'PATCH') }
      ]);

      const element = given(v1, { method: 'PATCH' });

      // assuming
      await expectUpdate(element, v2, { method: 'GET' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'choice-removed',
          binding: method,
          label: 'Method',
          value: 'PATCH',
          oldPath: '/properties/0',
          newPath: '/properties/0',
          message: 'Method choice <PATCH>: not carried over, choice removed'
        }
      ]);
    });


    it('should report free-text method turned into choices', async function() {

      // given
      const v1 = rest(1, [
        { label: 'Method', type: 'String', binding: method }
      ]);

      const v2 = rest(2, [ methodDropdown ]);

      const element = given(v1, { method: 'DELETE' });

      // assuming
      await expectUpdate(element, v2, { method: 'GET' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'not-a-choice',
          binding: method,
          label: 'Method',
          oldPath: '/properties/0',
          newPath: '/properties/0',
          message: 'Method: not carried over, unless it matches a choice'
        }
      ]);
    });


    it('should report method no longer allowed by free-text pattern', async function() {

      // given
      const v1 = rest(1, [ methodDropdown ]);

      const v2 = rest(2, [
        { label: 'Method', type: 'String', binding: method, constraints: { pattern: '^(GET|POST)$' } }
      ]);

      const element = given(v1, { method: 'PATCH' });

      // assuming
      await expectUpdate(element, v2, { method: 'PATCH' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'invalidate',
          reason: 'constraints-changed',
          binding: method,
          label: 'Method',
          value: 'PATCH',
          oldPath: '/properties/0',
          newPath: '/properties/0',
          message: 'Method choice <PATCH>: invalid, constraints changed'
        }
      ]);
    });


    it('should accept renamed authentication, mapped by update path', async function() {

      // given
      const v1 = rest(1, [ authDropdown(authChoices) ]);

      const v2 = rest(2, [
        authDropdown([
          { name: 'None', value: 'noAuth' },
          { name: 'Basic', value: 'basic' },
          { name: 'Bearer token', value: 'bearerToken' }
        ])
      ], [
        { beforeVersion: 2, hints: [ { from: authenticationType, to: authenticationType, values: { bearer: 'bearerToken' } } ] }
      ]);

      const element = given(v1, { 'authentication.type': 'bearer' });

      // assuming
      await expectUpdate(element, v2, { 'authentication.type': 'bearerToken' });

      // then
      expect(analyze(v1, v2)).to.be.empty;
    });


    it('should report renamed authentication, mapped to unknown choice', async function() {

      // given
      const v1 = rest(1, [ authDropdown(authChoices) ]);

      const v2 = rest(2, [
        authDropdown([
          { name: 'None', value: 'noAuth' },
          { name: 'Basic', value: 'basic' },
          { name: 'Bearer token', value: 'bearerToken' }
        ])
      ], [
        { beforeVersion: 2, hints: [ { from: authenticationType, to: authenticationType, values: { bearer: 'bearer-token' } } ] }
      ]);

      const element = given(v1, { 'authentication.type': 'bearer' });

      // assuming
      await expectUpdate(element, v2, { 'authentication.type': 'bearer-token' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'invalidate',
          reason: 'not-a-choice',
          binding: authenticationType,
          label: 'Authentication',
          value: 'bearer',
          oldPath: '/properties/0',
          newPath: '/properties/0',
          message: 'Authentication choice <bearer>: not a valid choice'
        }
      ]);
    });


    it('should report token no longer used for basic authentication', async function() {

      // given
      const v1 = rest(1, [
        authDropdown(authChoices),
        tokenField({ property: 'authType', oneOf: [ 'basic', 'bearer' ] })
      ]);

      const v2 = rest(2, [
        authDropdown(authChoices),
        tokenField({ property: 'authType', equals: 'bearer' })
      ]);

      const element = given(v1, { 'authentication.type': 'basic', 'authentication.token': 'secret' });

      // assuming
      await expectUpdate(element, v2, { 'authentication.type': 'basic' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: token,
          label: 'Token',
          oldPath: '/properties/1',
          when: [ { path: '/properties/0', equals: 'basic' } ],
          message: 'Token: may not be carried over, condition changed'
        }
      ]);
    });


    it('should accept authentication moved, with basic mapped to bearer', async function() {

      // given
      const authTypeV1 = { type: 'zeebe:input', name: 'authType' };

      const v1 = rest(1, [
        { ...authDropdown(authChoices), binding: authTypeV1 },
        tokenField({ property: 'authType', oneOf: [ 'basic', 'bearer' ] })
      ]);

      const v2 = rest(2, [
        authDropdown(authChoices),
        tokenField({ property: 'authType', equals: 'bearer' })
      ], [
        { beforeVersion: 2, hints: [ { from: authTypeV1, to: authenticationType, values: { basic: 'bearer' } } ] }
      ]);

      const element = given(v1, { authType: 'basic', 'authentication.token': 'secret' });

      // assuming
      await expectUpdate(element, v2, { 'authentication.type': 'bearer', 'authentication.token': 'secret' });

      // then
      expect(analyze(v1, v2)).to.be.empty;
    });


    it('should report token dropped for basic authentication, once moved', async function() {

      // given
      const authTypeV1 = { type: 'zeebe:input', name: 'authType' };

      const v1 = rest(1, [
        { ...authDropdown(authChoices), binding: authTypeV1 },
        tokenField({ property: 'authType', oneOf: [ 'basic', 'bearer' ] })
      ]);

      const v2 = rest(2, [
        authDropdown(authChoices),
        tokenField({ property: 'authType', equals: 'bearer' })
      ], [
        { beforeVersion: 2, hints: [ { from: authTypeV1, to: authenticationType } ] }
      ]);

      const element = given(v1, { authType: 'basic', 'authentication.token': 'secret' });

      // assuming
      await expectUpdate(element, v2, { 'authentication.type': 'basic' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: token,
          label: 'Token',
          oldPath: '/properties/1',
          when: [ { path: '/properties/0', equals: 'basic' } ],
          message: 'Token: may not be carried over, condition changed'
        }
      ]);
    });


    it('should report headers no longer sent with bearer token', async function() {

      // given
      const headers = { type: 'zeebe:input', name: 'headers' };

      const v1 = rest(1, [
        authDropdown(authChoices),
        { ...tokenField({ property: 'authType', equals: 'bearer' }), id: 'token' },
        { label: 'Headers', type: 'String', feel: 'required', binding: headers }
      ]);

      const v2 = rest(2, [
        authDropdown(authChoices),
        { ...tokenField({ property: 'authType', equals: 'bearer' }), id: 'token' },
        { label: 'Headers', type: 'String', feel: 'required', binding: headers, condition: { property: 'token', isEmpty: true } }
      ]);

      const element = given(v1, {
        'authentication.type': 'bearer',
        'authentication.token': 'secret',
        headers: '={ "X-Trace": "on" }'
      });

      // assuming
      await expectUpdate(element, v2, { 'authentication.type': 'bearer', 'authentication.token': 'secret' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: headers,
          label: 'Headers',
          oldPath: '/properties/2',
          when: [ { path: '/properties/0', equals: 'bearer' }, { path: '/properties/1', isEmpty: false } ],
          message: 'Headers: may not be carried over, condition changed'
        }
      ]);
    });


    it('should report result expression only kept for stored response', async function() {

      // given
      const storeResponse = { type: 'zeebe:input', name: 'storeResponse' };
      const resultExpression = { type: 'zeebe:taskHeader', key: 'resultExpression' };

      const v1 = rest(1, [
        { id: 'storeResponse', label: 'Store response', type: 'Boolean', value: false, binding: storeResponse },
        { label: 'Result expression', type: 'String', feel: 'required', binding: resultExpression }
      ]);

      const v2 = rest(2, [
        { id: 'storeResponse', label: 'Store response', type: 'Boolean', value: false, binding: storeResponse },
        {
          label: 'Result expression',
          type: 'String',
          feel: 'required',
          binding: resultExpression,
          condition: { property: 'storeResponse', equals: true }
        }
      ]);

      const element = given(v1, { storeResponse: '=false' }, { resultExpression: '={ id: response.body.id }' });

      // assuming
      await expectUpdate(element, v2, { storeResponse: '=false' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: resultExpression,
          label: 'Result expression',
          oldPath: '/properties/1',
          when: [ { path: '/properties/0', equals: false } ],
          message: 'Result expression: may not be carried over, condition changed'
        }
      ]);
    });


    it('should report body no longer sent with GET', async function() {

      // given
      const v1 = rest(1, [
        { label: 'Method', type: 'String', binding: method },
        { label: 'Body', type: 'String', binding: body }
      ]);

      const v2 = rest(2, [
        { ...methodDropdown, value: 'POST' },
        { label: 'Body', type: 'String', binding: body, condition: { property: 'method', oneOf: [ 'POST', 'PATCH' ] } }
      ], [
        { beforeVersion: 2, hints: [ { from: method, to: method, values: { get: 'GET', '*': 'POST' } } ] }
      ]);

      const element = given(v1, { method: 'get', body: '={ "id": 1 }' });

      // assuming
      await expectUpdate(element, v2, { method: 'GET' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'overwritten',
          binding: method,
          label: 'Method',
          oldPath: '/properties/0',
          message: 'Method: not carried over, overwritten by update path'
        },
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: body,
          label: 'Body',
          oldPath: '/properties/1',
          when: [ { path: '/properties/0', equals: 'get' } ],
          message: 'Body: may not be carried over, condition changed'
        }
      ]);
    });


    it('should report URL restricted to HTTPS', async function() {

      // given
      const v1 = rest(1, [ urlField ]);

      const v2 = rest(2, [
        { ...urlField, constraints: { pattern: { value: '^https://', message: 'Must use HTTPS' } } }
      ]);

      const element = given(v1, { url: 'http://example.com' });

      // assuming
      await expectUpdate(element, v2, { url: 'http://example.com' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'invalidate',
          reason: 'pattern-changed',
          binding: url,
          label: 'URL',
          oldPath: '/properties/0',
          newPath: '/properties/0',
          message: 'URL: may become invalid, pattern changed'
        }
      ]);
    });


    it('should report URL made required', async function() {

      // given
      const v1 = rest(1, [ urlField ]);

      const v2 = rest(2, [
        { ...urlField, constraints: { notEmpty: true } }
      ]);

      const element = given(v1, {});

      // assuming
      await expectUpdate(element, v2, {});

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'invalidate',
          reason: 'constraints-changed',
          binding: url,
          label: 'URL',
          oldPath: '/properties/0',
          newPath: '/properties/0',
          message: 'URL: may become invalid, constraints changed'
        }
      ]);
    });


    it('should report timeout turned into number', async function() {

      // given
      const v1 = rest(1, [
        { label: 'Connection timeout', type: 'String', binding: timeout }
      ]);

      const v2 = rest(2, [
        { label: 'Connection timeout', type: 'Number', binding: timeout }
      ]);

      const element = given(v1, { connectionTimeoutInSeconds: '20' });

      // assuming
      await expectUpdate(element, v2, { connectionTimeoutInSeconds: '20' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'reinterpret',
          reason: 'type-changed',
          binding: timeout,
          label: 'Connection timeout',
          oldPath: '/properties/0',
          newPath: '/properties/0',
          message: 'Connection timeout: interpreted differently, type changed'
        }
      ]);
    });


    it('should report body turned into FEEL expression', async function() {

      // given
      const v1 = rest(1, [
        { label: 'Body', type: 'String', binding: body }
      ]);

      const v2 = rest(2, [
        { label: 'Body', type: 'String', binding: body, feel: 'required' }
      ]);

      const element = given(v1, { body: 'ping' });

      // assuming
      await expectUpdate(element, v2, { body: 'ping' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'reinterpret',
          reason: 'feel-changed',
          binding: body,
          label: 'Body',
          oldPath: '/properties/0',
          newPath: '/properties/0',
          message: 'Body: interpreted differently, FEEL mode changed'
        }
      ]);
    });


    it('should report timeout reset by update path', async function() {

      // given
      const v1 = rest(1, [
        { label: 'Connection timeout', type: 'String', binding: timeout }
      ]);

      const v2 = rest(2, [
        { label: 'Connection timeout', type: 'String', binding: timeout }
      ], [
        { beforeVersion: 2, hints: [ { from: timeout, to: timeout, values: { '*': '20' } } ] }
      ]);

      const element = given(v1, { connectionTimeoutInSeconds: '60' });

      // assuming
      await expectUpdate(element, v2, { connectionTimeoutInSeconds: '20' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'overwritten',
          binding: timeout,
          label: 'Connection timeout',
          oldPath: '/properties/0',
          message: 'Connection timeout: not carried over, overwritten by update path'
        }
      ]);
    });


    describe('authentication introduced', function() {

      const tokenV1 = { label: 'Token', type: 'String', binding: token };

      const authV2 = { ...authDropdown(authChoices), value: 'bearer' };

      const tokenV2 = tokenField({ property: 'authType', equals: 'bearer' });

      const bearerFromToken = { from: token, to: authenticationType, values: { '*': 'bearer' } };


      it('should report token kept only by new default', async function() {

        // given
        const v1 = rest(1, [ tokenV1 ]);

        const v2 = rest(2, [ authV2, tokenV2 ]);

        const element = given(v1, { 'authentication.token': 'secret' });

        // assuming
        await expectUpdate(element, v2, { 'authentication.type': 'bearer', 'authentication.token': 'secret' });

        // then
        expect(analyze(v1, v2)).to.eql([
          {
            type: 'drop',
            reason: 'kept-by-default',
            binding: token,
            label: 'Token',
            oldPath: '/properties/0',
            newPath: '/properties/0',
            message: 'Token: carried over by a default only, add an update path'
          }
        ]);
      });


      it('should accept token kept by update path, across versions', async function() {

        // given
        const v1 = rest(1, [ tokenV1 ]);

        const v2 = rest(2, [ authV2, tokenV2 ], [
          { beforeVersion: 2, hints: [ bearerFromToken ] }
        ]);

        // bearer renamed, default changed
        const v3 = rest(3, [
          authDropdown([
            { name: 'None', value: 'noAuth' },
            { name: 'Basic', value: 'basic' },
            { name: 'Bearer token', value: 'bearerToken' }
          ]),
          tokenField({ property: 'authType', equals: 'bearerToken' })
        ], [
          ...v2.updatePaths,
          { beforeVersion: 3, hints: [ { from: authenticationType, to: authenticationType, values: { bearer: 'bearerToken' } } ] }
        ]);

        const element = given(v1, { 'authentication.token': 'secret' });

        // assuming
        await expectUpdate(element, v3, { 'authentication.type': 'bearerToken', 'authentication.token': 'secret' });

        // then
        expect(analyze(v1, v2)).to.be.empty;
        expect(analyze(v2, v3)).to.be.empty;
        expect(analyze(v1, v3)).to.be.empty;
      });

    });


    describe('API key turned into authentication', function() {

      const apiKeyAuth = authDropdown([
        { name: 'None', value: 'noAuth' },
        { name: 'API key', value: 'apiKey' }
      ]);


      it('should accept API key moved', async function() {

        // given
        const v1 = rest(1, [
          { label: 'API key', type: 'String', binding: apiKey }
        ]);

        const v2 = rest(2, [
          apiKeyAuth,
          { label: 'API key', type: 'String', binding: apiKeyValue, condition: { property: 'authType', equals: 'apiKey' } }
        ], [
          {
            beforeVersion: 2,
            hints: [
              { from: apiKey, to: authenticationType, values: { '*': 'apiKey' } },
              { from: apiKey, to: apiKeyValue }
            ]
          }
        ]);

        const element = given(v1, { apiKey: 'secret' });

        // assuming
        await expectUpdate(element, v2, { 'authentication.type': 'apiKey', 'authentication.value': 'secret' });

        // then
        expect(analyze(v1, v2)).to.be.empty;
      });


      it('should report API key only selecting authentication', async function() {

        // given
        const v1 = rest(1, [
          { label: 'API key', type: 'String', binding: apiKey }
        ]);

        const v2 = rest(2, [ apiKeyAuth ], [
          { beforeVersion: 2, hints: [ { from: apiKey, to: authenticationType, values: { '*': 'apiKey' } } ] }
        ]);

        const element = given(v1, { apiKey: 'secret' });

        // assuming
        await expectUpdate(element, v2, { 'authentication.type': 'apiKey' });

        // then
        expect(analyze(v1, v2)).to.eql([
          {
            type: 'drop',
            reason: 'removed',
            binding: apiKey,
            label: 'API key',
            oldPath: '/properties/0',
            message: 'API key: not carried over, removed'
          }
        ]);
      });

    });


    it('should accept store response flag turned into choices', async function() {

      // given
      const storeResponse = { type: 'zeebe:input', name: 'storeResponse' };

      const v1 = rest(1, [
        { label: 'Store response', type: 'Boolean', value: false, binding: storeResponse }
      ]);

      const v2 = rest(2, [
        {
          label: 'Response',
          type: 'Dropdown',
          value: 'discard',
          binding: storeResponse,
          choices: [ { name: 'Store', value: 'store' }, { name: 'Discard', value: 'discard' } ]
        }
      ], [
        { beforeVersion: 2, hints: [ { from: storeResponse, to: storeResponse, values: { '=true': 'store', '=false': 'discard' } } ] }
      ]);

      const element = given(v1, { storeResponse: '=true' });

      // assuming
      await expectUpdate(element, v2, { storeResponse: 'store' });

      // then
      expect(analyze(v1, v2)).to.be.empty;
    });


    it('should report store response expression turned into choices', async function() {

      // given
      const storeResponse = { type: 'zeebe:input', name: 'storeResponse' };

      const v1 = rest(1, [
        { label: 'Store response', type: 'Boolean', feel: 'optional', value: false, binding: storeResponse }
      ]);

      const v2 = rest(2, [
        {
          label: 'Response',
          type: 'Dropdown',
          value: 'discard',
          binding: storeResponse,
          choices: [ { name: 'Store', value: 'store' }, { name: 'Discard', value: 'discard' } ]
        }
      ], [
        { beforeVersion: 2, hints: [ { from: storeResponse, to: storeResponse, values: { '=true': 'store', '=false': 'discard' } } ] }
      ]);

      const element = given(v1, { storeResponse: '=keepResponse' });

      // assuming
      await expectUpdate(element, v2, { storeResponse: '=keepResponse' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'invalidate',
          reason: 'not-a-choice',
          binding: storeResponse,
          label: 'Store response',
          oldPath: '/properties/0',
          newPath: '/properties/0',
          message: 'Store response: may not be a valid choice'
        }
      ]);
    });


    describe('migration', function() {

      const legacy = {
        id: 'legacy-http',
        name: 'Legacy HTTP',
        version: 3,
        appliesTo: [ 'bpmn:Task' ],
        elementType: { value: 'bpmn:ServiceTask' },
        properties: [
          urlField,
          { type: 'Hidden', value: 'io.camunda:http-json:1', binding: { type: 'zeebe:taskDefinition', property: 'type' } }
        ]
      };


      it('should accept URL moved by migration path', async function() {

        // given
        const v1 = rest(1, [
          { label: 'Endpoint', type: 'String', binding: endpoint }
        ], [
          { templateId: 'legacy-http', hints: [ { from: url, to: endpoint } ] }
        ]);

        const element = given(legacy, { url: 'https://example.com' });

        // assuming
        await expectUpdate(element, v1, { endpoint: 'https://example.com' });

        // then
        expect(analyze(legacy, v1)).to.be.empty;
      });


      it('should report URL without migration path', async function() {

        // given
        const v1 = rest(1, [
          { label: 'Endpoint', type: 'String', binding: endpoint }
        ]);

        const element = given(legacy, { url: 'https://example.com' });

        // assuming
        await expectUpdate(element, v1, {});

        // then
        expect(analyze(legacy, v1)).to.eql([
          {
            type: 'drop',
            reason: 'removed',
            binding: url,
            label: 'URL',
            oldPath: '/properties/0',
            message: 'URL: not carried over, removed'
          }
        ]);
      });

    });

  });


  describe('AWS Lambda connector', function() {

    const endpointOverride = { type: 'zeebe:input', name: 'configuration.endpoint' };
    const region = { type: 'zeebe:input', name: 'configuration.region' };

    const endpointField = { id: 'endpoint', label: 'Endpoint', type: 'String', optional: true, binding: endpointOverride };


    it('should report region only kept without custom endpoint', async function() {

      // given
      const v1 = lambda(1, [
        endpointField,
        { label: 'Region', type: 'String', binding: region }
      ]);

      const v2 = lambda(2, [
        endpointField,
        {
          label: 'Region',
          type: 'String',
          binding: region,
          constraints: { pattern: '^[a-z]{2}-[a-z]+-[0-9]$' },
          condition: { property: 'endpoint', isEmpty: true }
        }
      ]);

      const element = given(v1, { 'configuration.endpoint': 'http://localhost:4566', 'configuration.region': 'eu-central-1' });

      // assuming
      await expectUpdate(element, v2, { 'configuration.endpoint': 'http://localhost:4566' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: region,
          label: 'Region',
          oldPath: '/properties/1',
          when: [ { path: '/properties/0', isEmpty: false } ],
          message: 'Region: may not be carried over, condition changed'
        },
        {
          type: 'invalidate',
          reason: 'pattern-changed',
          binding: region,
          label: 'Region',
          oldPath: '/properties/1',
          newPath: '/properties/1',
          message: 'Region: may become invalid, pattern changed'
        }
      ]);
    });

  });


  describe('GitHub connector', function() {

    // an operation per group, each on the same binding
    const operationGroup = { type: 'zeebe:input', name: 'operationGroup' };
    const operationType = { type: 'zeebe:input', name: 'operationType' };
    const owner = { type: 'zeebe:input', name: 'owner' };
    const title = { type: 'zeebe:input', name: 'title' };

    const group = {
      id: 'operationGroup',
      label: 'Operation group',
      type: 'Dropdown',
      value: 'issues',
      binding: operationGroup,
      choices: [ { name: 'Issues', value: 'issues' }, { name: 'Collaborators', value: 'collaborators' } ]
    };

    const issueOperation = {
      id: 'issueOperationType',
      label: 'Operation type',
      type: 'Dropdown',
      value: 'createIssue',
      binding: operationType,
      choices: [ { name: 'Create issue', value: 'createIssue' }, { name: 'Get issue', value: 'getIssue' } ],
      condition: { property: 'operationGroup', oneOf: [ 'issues' ] }
    };

    const collaboratorOperation = {
      id: 'listCollaboratorsOperationType',
      label: 'Operation type',
      type: 'Dropdown',
      value: 'listCollaborators',
      binding: operationType,
      choices: [ { name: 'List collaborators', value: 'listCollaborators' } ],
      condition: { property: 'operationGroup', oneOf: [ 'collaborators' ] }
    };

    function issueOwner(operations) {
      return { label: 'Owner', type: 'String', binding: owner, condition: { property: 'issueOperationType', oneOf: operations } };
    }

    const collaboratorOwner = {
      label: 'Owner',
      type: 'String',
      binding: owner,
      condition: { property: 'listCollaboratorsOperationType', oneOf: [ 'listCollaborators' ] }
    };

    const issueTitle = {
      label: 'Title',
      type: 'String',
      binding: title,
      condition: { property: 'issueOperationType', oneOf: [ 'createIssue' ] }
    };


    it('should accept unchanged operations', async function() {

      // given
      const properties = [
        group,
        issueOperation,
        collaboratorOperation,
        issueOwner([ 'createIssue', 'getIssue' ]),
        collaboratorOwner,
        issueTitle
      ];

      const v1 = github(1, properties);
      const v2 = github(2, properties);

      const element = given(v1, {
        operationGroup: 'collaborators',
        operationType: 'listCollaborators',
        owner: 'bpmn-io'
      });

      // assuming
      await expectUpdate(element, v2, {
        operationGroup: 'collaborators',
        operationType: 'listCollaborators',
        owner: 'bpmn-io'
      });

      // then
      expect(analyze(v1, v2)).to.be.empty;
    });


    it('should report owner no longer used by collaborator operations', async function() {

      // given
      const v1 = github(1, [
        group,
        issueOperation,
        collaboratorOperation,
        { label: 'Owner', type: 'String', binding: owner },
        issueTitle
      ]);

      const v2 = github(2, [
        group,
        issueOperation,
        collaboratorOperation,
        issueOwner([ 'createIssue', 'getIssue' ]),
        issueTitle
      ]);

      const element = given(v1, {
        operationGroup: 'collaborators',
        operationType: 'listCollaborators',
        owner: 'bpmn-io'
      });

      // assuming
      await expectUpdate(element, v2, {
        operationGroup: 'collaborators',
        operationType: 'listCollaborators'
      });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: owner,
          label: 'Owner',
          oldPath: '/properties/3',
          when: [ { path: '/properties/0', equals: 'collaborators' }, { path: '/properties/2', equals: 'listCollaborators' } ],
          message: 'Owner: may not be carried over, condition changed'
        }
      ]);
    });


    it('should report operation no longer using owner', async function() {

      // given
      const v1 = github(1, [
        group,
        issueOperation,
        collaboratorOperation,
        issueOwner([ 'createIssue', 'getIssue' ]),
        collaboratorOwner,
        issueTitle
      ]);

      const v2 = github(2, [
        group,
        issueOperation,
        collaboratorOperation,
        issueOwner([ 'getIssue' ]),
        collaboratorOwner,
        issueTitle
      ]);

      const element = given(v1, {
        operationGroup: 'issues',
        operationType: 'createIssue',
        owner: 'bpmn-io',
        title: 'Bug'
      });

      // assuming
      await expectUpdate(element, v2, {
        operationGroup: 'issues',
        operationType: 'createIssue',
        title: 'Bug'
      });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: owner,
          label: 'Owner',
          oldPath: '/properties/3',
          when: [ { path: '/properties/0', equals: 'issues' }, { path: '/properties/1', equals: 'createIssue' } ],
          message: 'Owner: may not be carried over, condition changed'
        }
      ]);
    });

  });

});


// helpers //////////

const taskType = { type: 'zeebe:taskDefinition', property: 'type' };

function rest(version, properties, updatePaths) {
  return connector('io.camunda.connectors.HttpJson', 'REST Outbound Connector', 'io.camunda:http-json:1', version, properties, updatePaths);
}

function lambda(version, properties, updatePaths) {
  return connector('io.camunda.connectors.AWSLAMBDA', 'AWS Lambda Outbound Connector', 'io.camunda:aws-lambda:1', version, properties, updatePaths);
}

function github(version, properties, updatePaths) {
  return connector('io.camunda.connectors.GitHub', 'GitHub Outbound Connector', 'io.camunda:github:1', version, properties, updatePaths);
}

function connector(id, name, type, version, properties, updatePaths) {
  return {
    id,
    name,
    version,
    appliesTo: [ 'bpmn:Task' ],
    elementType: { value: 'bpmn:ServiceTask' },
    properties: [
      ...properties,
      { type: 'Hidden', value: type, binding: taskType }
    ],
    ...(updatePaths && { updatePaths })
  };
}

/**
 * Model a service task created with the given template, with the given inputs
 * and task headers.
 */
function given(template, inputs, headers = {}) {
  const type = template.properties.find(({ binding }) => binding.type === 'zeebe:taskDefinition').value;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:zeebe="http://camunda.org/schema/zeebe/1.0" id="Definitions_1" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_1" isExecutable="true">
    <bpmn:serviceTask id="Task_1" zeebe:modelerTemplate="${ template.id }" zeebe:modelerTemplateVersion="${ template.version }">
      <bpmn:extensionElements>
        <zeebe:taskDefinition type="${ escape(type) }" />
        <zeebe:ioMapping>
          ${ Object.entries(inputs).map(([ target, source ]) => `<zeebe:input source="${ escape(source) }" target="${ target }" />`).join('\n          ') }
        </zeebe:ioMapping>
        <zeebe:taskHeaders>
          ${ Object.entries(headers).map(([ key, value ]) => `<zeebe:header key="${ key }" value="${ escape(value) }" />`).join('\n          ') }
        </zeebe:taskHeaders>
      </bpmn:extensionElements>
    </bpmn:serviceTask>
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1">
      <bpmndi:BPMNShape id="Task_1_di" bpmnElement="Task_1">
        <dc:Bounds x="100" y="100" width="100" height="80" />
      </bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;

  return { template, xml };
}

/**
 * Update the given element to the new template, and expect the inputs and task
 * headers it keeps.
 */
function expectUpdate({ template, xml }, newTemplate, inputs, headers = {}) {
  const bpmnjs = getBpmnJS();

  return bpmnjs.importXML(xml).then(() => {
    return bpmnjs.invoke(function(elementRegistry, elementTemplates) {
      elementTemplates.set([ template, newTemplate ]);

      const element = elementTemplates.applyTemplate(elementRegistry.get('Task_1'), newTemplate);

      expect(getInputs(element), 'stale assumption').to.eql(inputs);
      expect(getHeaders(element), 'stale assumption').to.eql(headers);
    });
  });
}

function analyze(oldTemplate, newTemplate) {
  return analyzeCloudElementTemplateUpdate(oldTemplate, newTemplate).breakingChanges;
}

function getInputs(element) {
  const ioMapping = getExtension(element, 'zeebe:IoMapping');

  const inputs = ioMapping ? ioMapping.get('inputParameters') : [];

  return Object.fromEntries(inputs.filter(input => input.get('source') !== undefined).map(input => {
    return [ input.get('target'), input.get('source') ];
  }));
}

function getHeaders(element) {
  const taskHeaders = getExtension(element, 'zeebe:TaskHeaders');

  const headers = taskHeaders ? taskHeaders.get('values') : [];

  return Object.fromEntries(headers.filter(header => header.get('value') !== undefined).map(header => {
    return [ header.get('key'), header.get('value') ];
  }));
}

function getExtension(element, type) {
  const extensionElements = element.businessObject.get('extensionElements');

  return extensionElements && extensionElements.get('values').find(value => value.$instanceOf(type));
}

function escape(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}
