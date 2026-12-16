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
          reason: 'removed',
          binding: url,
          label: 'URL',
          oldPath: '/properties/0'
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
          reason: 'removed',
          binding: url,
          label: 'URL',
          oldPath: '/properties/0',
          newPath: '/properties/0'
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
          reason: 'choice-removed',
          binding: method,
          label: 'Method',
          value: 'PATCH',
          oldPath: '/properties/0/choices/2/value',
          newPath: '/properties/0/choices'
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
          reason: 'not-a-choice',
          binding: method,
          label: 'Method',
          oldPath: '/properties/0',
          newPath: '/properties/0/choices'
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
          reason: 'invalid-value',
          binding: method,
          label: 'Method',
          value: 'PATCH',
          oldPath: '/properties/0/choices/2/value',
          newPath: '/properties/0/constraints'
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
          reason: 'invalid-choice',
          binding: authenticationType,
          label: 'Authentication',
          value: 'bearer',
          oldPath: '/properties/0/choices/2/value',
          newPath: '/properties/0/choices',
          hintPath: '/updatePaths/0/hints/0'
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
          reason: 'constraints-changed',
          binding: url,
          label: 'URL',
          oldPath: '/properties/0',
          newPath: '/properties/0/constraints'
        }
      ]);
    });


    it('should report changed URL pattern', async function() {

      // given
      const v1 = rest(1, [
        { ...urlField, constraints: { pattern: '^https?://' } }
      ]);

      const v2 = rest(2, [
        { ...urlField, constraints: { pattern: { value: '^https://', message: 'Must use HTTPS' } } }
      ]);

      const element = given(v1, { url: 'http://example.com' });

      // assuming
      await expectUpdate(element, v2, { url: 'http://example.com' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          reason: 'pattern-changed',
          binding: url,
          label: 'URL',
          oldPath: '/properties/0/constraints/pattern',
          newPath: '/properties/0/constraints/pattern'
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
          reason: 'constraints-changed',
          binding: url,
          label: 'URL',
          oldPath: '/properties/0',
          newPath: '/properties/0/constraints'
        }
      ]);
    });


    it('should accept pattern on expression-only headers', async function() {

      // given
      const headers = { type: 'zeebe:input', name: 'headers' };

      const headersField = { label: 'Headers', type: 'String', feel: 'required', binding: headers };

      const v1 = rest(1, [ headersField ]);

      const v2 = rest(2, [
        { ...headersField, constraints: { pattern: { value: '^\\{', message: 'Must be a context' } } }
      ]);

      const element = given(v1, { headers: '={ accept: "application/json" }' });

      // assuming
      await expectUpdate(element, v2, { headers: '={ accept: "application/json" }' });

      // then
      expect(analyze(v1, v2)).to.be.empty;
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
          reason: 'type-changed',
          binding: timeout,
          label: 'Connection timeout',
          oldPath: '/properties/0/type',
          newPath: '/properties/0/type'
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
          reason: 'feel-changed',
          binding: body,
          label: 'Body',
          oldPath: '/properties/0',
          newPath: '/properties/0/feel'
        }
      ]);
    });


    it('should accept body allowing FEEL', async function() {

      // given
      const v1 = rest(1, [
        { label: 'Body', type: 'String', binding: body }
      ]);

      const v2 = rest(2, [
        { label: 'Body', type: 'String', binding: body, feel: 'optional' }
      ]);

      const element = given(v1, { body: 'ping' });

      // assuming
      await expectUpdate(element, v2, { body: 'ping' });

      // then
      expect(analyze(v1, v2)).to.be.empty;
    });


    it('should report timeout mapped to invalid value', async function() {

      // given
      const timeoutField = { label: 'Connection timeout', type: 'String', binding: timeout, constraints: { pattern: '^[0-9]+$' } };

      const v1 = rest(1, [ timeoutField ]);

      const v2 = rest(2, [ timeoutField ], [
        { beforeVersion: 2, hints: [ { from: timeout, to: timeout, values: { '30': 'thirty' } } ] }
      ]);

      const element = given(v1, { connectionTimeoutInSeconds: '30' });

      // assuming
      await expectUpdate(element, v2, { connectionTimeoutInSeconds: 'thirty' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          reason: 'invalid-value',
          binding: timeout,
          label: 'Connection timeout',
          value: '30',
          oldPath: '/properties/0',
          newPath: '/properties/0/constraints',
          hintPath: '/updatePaths/0/hints/0'
        }
      ]);
    });


    it('should report timeout moved to unknown binding', async function() {

      // given
      const v1 = rest(1, [
        { label: 'Connection timeout', type: 'String', binding: timeout }
      ]);

      const v2 = rest(2, [
        { label: 'Connection timeout', type: 'String', binding: { type: 'zeebe:input', name: 'connectionTimeout' } }
      ], [
        { beforeVersion: 2, hints: [ { from: timeout, to: { type: 'zeebe:input', name: 'connectionTimeot' } } ] }
      ]);

      const element = given(v1, { connectionTimeoutInSeconds: '60' });

      // assuming
      await expectUpdate(element, v2, {});

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          reason: 'moved-nowhere',
          binding: timeout,
          label: 'Connection timeout',
          oldPath: '/properties/0',
          hintPath: '/updatePaths/0/hints/0'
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
          reason: 'overwritten',
          binding: timeout,
          label: 'Connection timeout',
          oldPath: '/properties/0',
          hintPath: '/updatePaths/0/hints/0'
        }
      ]);
    });


    it('should report URL overwritten by region', async function() {

      // given
      const region = { type: 'zeebe:input', name: 'region' };

      const v1 = rest(1, [
        urlField,
        { type: 'Hidden', value: 'eu', binding: region }
      ]);

      const v2 = rest(2, [ urlField ], [
        { beforeVersion: 2, hints: [ { from: region, to: url, values: { eu: 'https://eu.api.example.com' } } ] }
      ]);

      const element = given(v1, { url: 'https://example.com', region: 'eu' });

      // assuming
      await expectUpdate(element, v2, { url: 'https://eu.api.example.com' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          reason: 'overwritten',
          binding: url,
          label: 'URL',
          oldPath: '/properties/0',
          newPath: '/properties/0',
          hintPath: '/updatePaths/0/hints/0'
        }
      ]);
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
            reason: 'removed',
            binding: apiKey,
            label: 'API key',
            oldPath: '/properties/0'
          }
        ]);
      });


      it('should report authentication overwritten by token flag', async function() {

        // given
        const useToken = { type: 'zeebe:input', name: 'authentication.useToken' };

        const v1 = rest(1, [
          authDropdown(authChoices.slice(0, 2)),
          { label: 'Use token', type: 'Boolean', value: false, binding: useToken }
        ]);

        const v2 = rest(2, [ authDropdown(authChoices) ], [
          { beforeVersion: 2, hints: [ { from: useToken, to: authenticationType, values: { '=true': 'bearer', '*': 'basic' } } ] }
        ]);

        const element = given(v1, { 'authentication.type': 'basic', 'authentication.useToken': '=true' });

        // assuming
        await expectUpdate(element, v2, { 'authentication.type': 'bearer' });

        // then
        expect(analyze(v1, v2)).to.eql([
          {
            reason: 'overwritten',
            binding: authenticationType,
            label: 'Authentication',
            value: 'basic',
            oldPath: '/properties/0/choices/1/value',
            newPath: '/properties/0',
            hintPath: '/updatePaths/0/hints/0'
          }
        ]);
      });


      it('should report authentication overwritten by API key', async function() {

        // given
        const apiKeyField = { label: 'API key', type: 'String', binding: apiKey };

        const v1 = rest(1, [ authDropdown(authChoices), apiKeyField ]);

        const v2 = rest(2, [
          authDropdown([ ...authChoices, { name: 'API key', value: 'apiKey' } ]),
          apiKeyField
        ], [
          { beforeVersion: 2, hints: [ { from: apiKey, to: authenticationType, values: { '*': 'apiKey' } } ] }
        ]);

        const element = given(v1, { 'authentication.type': 'bearer', apiKey: 'secret' });

        // assuming
        await expectUpdate(element, v2, { 'authentication.type': 'apiKey', apiKey: 'secret' });

        // then
        expect(analyze(v1, v2)).to.eql([
          {
            reason: 'overwritten',
            binding: authenticationType,
            label: 'Authentication',
            value: 'basic',
            oldPath: '/properties/0/choices/1/value',
            newPath: '/properties/0',
            hintPath: '/updatePaths/0/hints/0'
          },
          {
            reason: 'overwritten',
            binding: authenticationType,
            label: 'Authentication',
            value: 'bearer',
            oldPath: '/properties/0/choices/2/value',
            newPath: '/properties/0',
            hintPath: '/updatePaths/0/hints/0'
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


    it('should accept store response flag turned into choices, by fallback mapping', async function() {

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
        { beforeVersion: 2, hints: [ { from: storeResponse, to: storeResponse, values: { '=false': 'discard', '*': 'store' } } ] }
      ]);

      const element = given(v1, { storeResponse: '=true' });

      // assuming
      await expectUpdate(element, v2, { storeResponse: 'store' });

      // then
      expect(analyze(v1, v2)).to.be.empty;
    });


    it('should accept renamed methods, by fallback mapping', async function() {

      // given
      const v1 = rest(1, [ methodDropdown ]);

      const v2 = rest(2, [
        {
          ...methodDropdown,
          value: 'get',
          choices: [
            { name: 'GET', value: 'get' },
            { name: 'POST', value: 'post' },
            { name: 'PATCH', value: 'patch' }
          ]
        }
      ], [
        { beforeVersion: 2, hints: [ { from: method, to: method, values: { GET: 'get', POST: 'post', '*': 'patch' } } ] }
      ]);

      const element = given(v1, { method: 'PATCH' });

      // assuming
      await expectUpdate(element, v2, { method: 'patch' });

      // then
      expect(analyze(v1, v2)).to.be.empty;
    });


    it('should report ignore null values flag turned into choices, without mapping', async function() {

      // given
      const ignoreNullValues = { type: 'zeebe:input', name: 'ignoreNullValues' };

      const v1 = rest(1, [
        { label: 'Ignore null values', type: 'Boolean', value: false, binding: ignoreNullValues }
      ]);

      const v2 = rest(2, [
        {
          label: 'Null values',
          type: 'Dropdown',
          value: 'keep',
          binding: ignoreNullValues,
          choices: [ { name: 'Keep', value: 'keep' }, { name: 'Drop', value: 'drop' } ]
        }
      ]);

      const element = given(v1, { ignoreNullValues: '=true' });

      // assuming
      await expectUpdate(element, v2, { ignoreNullValues: 'keep' });

      // then
      expect(analyze(v1, v2)).to.eql([
        {
          reason: 'not-a-choice',
          binding: ignoreNullValues,
          label: 'Ignore null values',
          value: true,
          oldPath: '/properties/0',
          newPath: '/properties/0/choices'
        }
      ]);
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
          reason: 'invalid-choice',
          binding: storeResponse,
          label: 'Store response',
          oldPath: '/properties/0',
          newPath: '/properties/0/choices'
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
            reason: 'removed',
            binding: url,
            label: 'URL',
            oldPath: '/properties/0'
          }
        ]);
      });

    });

  });

});


// helpers //////////

const taskType = { type: 'zeebe:taskDefinition', property: 'type' };

function rest(version, properties, updatePaths) {
  return connector('io.camunda.connectors.HttpJson', 'REST Outbound Connector', 'io.camunda:http-json:1', version, properties, updatePaths);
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
 * Model a service task created with the given template, with the given inputs.
 */
function given(template, inputs) {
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
 * Update the given element to the new template, and expect the inputs it keeps.
 */
function expectUpdate({ template, xml }, newTemplate, inputs) {
  const bpmnjs = getBpmnJS();

  return bpmnjs.importXML(xml).then(() => {
    return bpmnjs.invoke(function(elementRegistry, elementTemplates) {
      elementTemplates.set([ template, newTemplate ]);

      const element = elementTemplates.applyTemplate(elementRegistry.get('Task_1'), newTemplate);

      expect(getInputs(element), 'stale assumption').to.eql(inputs);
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

function getExtension(element, type) {
  const extensionElements = element.businessObject.get('extensionElements');

  return extensionElements && extensionElements.get('values').find(value => value.$instanceOf(type));
}

function escape(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}
