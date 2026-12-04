import { expect } from 'chai';

import { checkUpdate } from 'src/cloud-element-templates/util/checkUpdate';


describe('cloud-element-templates/util - checkUpdate', function() {

  const url = { type: 'zeebe:input', name: 'url' };
  const endpoint = { type: 'zeebe:input', name: 'endpoint' };
  const method = { type: 'zeebe:taskHeader', key: 'method' };

  const methodDropdown = {
    label: 'Method',
    type: 'Dropdown',
    binding: method,
    choices: [
      { name: 'GET', value: 'GET' },
      { name: 'POST', value: 'POST' }
    ]
  };

  function template(version, properties, updatePaths) {
    return { id: 'rest', name: 'REST', version, properties, updatePaths };
  }

  function findings(oldTemplate, newTemplate) {
    return checkUpdate(oldTemplate, newTemplate).map(({ oldPath, newPath, ...finding }) => finding);
  }


  it('should accept compatible update', function() {

    // given
    const oldTemplate = template(1, [
      { label: 'URL', type: 'String', binding: url }
    ]);

    const newTemplate = template(2, [
      { label: 'URL', type: 'String', binding: url },
      { label: 'Timeout', type: 'String', binding: { type: 'zeebe:input', name: 'timeout' } }
    ]);

    // then
    expect(checkUpdate(oldTemplate, newTemplate)).to.be.empty;
  });


  it('should point to old and new property', function() {

    // given
    const oldTemplate = template(1, [
      { label: 'Auth', type: 'String', binding: { type: 'zeebe:input', name: 'auth' } },
      { label: 'URL', type: 'String', binding: url }
    ]);

    const newTemplate = template(2, [
      { label: 'URL', type: 'String', binding: url, feel: 'required' }
    ]);

    // when
    const results = checkUpdate(oldTemplate, newTemplate);

    // then
    expect(results.map(({ oldPath, newPath }) => ({ oldPath, ...(newPath && { newPath }) }))).to.eql([
      { oldPath: '/properties/0' },
      { oldPath: '/properties/1', newPath: '/properties/0' }
    ]);
  });


  it('should report dropped binding', function() {

    // given
    const oldTemplate = template(1, [
      { label: 'URL', type: 'String', binding: url }
    ]);

    const newTemplate = template(2, [
      { label: 'Endpoint', type: 'String', binding: endpoint }
    ]);

    // then
    expect(findings(oldTemplate, newTemplate)).to.eql([
      { type: 'drop', reason: 'removed', binding: url, label: 'URL', message: 'URL: not carried over, removed' }
    ]);
  });


  it('should accept binding moved by update path', function() {

    // given
    const oldTemplate = template(1, [
      { label: 'URL', type: 'String', binding: url }
    ]);

    const newTemplate = template(2, [
      { label: 'Endpoint', type: 'String', binding: endpoint }
    ], [
      { beforeVersion: 2, hints: [ { from: url, to: endpoint } ] }
    ]);

    // then
    expect(checkUpdate(oldTemplate, newTemplate)).to.be.empty;
  });


  it('should report binding moved to Hidden property', function() {

    // given
    const oldTemplate = template(1, [
      { label: 'URL', type: 'String', binding: url }
    ]);

    const newTemplate = template(2, [
      { type: 'Hidden', value: 'https://example.com', binding: url }
    ]);

    // then
    expect(findings(oldTemplate, newTemplate)).to.eql([
      { type: 'drop', reason: 'removed', binding: url, label: 'URL', message: 'URL: not carried over, removed' }
    ]);
  });


  describe('choices', function() {

    it('should report dropped choice', function() {

      // given
      const oldTemplate = template(1, [ methodDropdown ]);

      const newTemplate = template(2, [
        {
          ...methodDropdown,
          choices: [
            { name: 'GET', value: 'GET' },
            { name: 'POST', value: 'post' }
          ]
        }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        {
          type: 'drop',
          reason: 'choice-removed',
          binding: method,
          label: 'Method',
          value: 'POST',
          message: 'Method choice <POST>: not carried over, choice removed'
        }
      ]);
    });


    it('should accept changed default choice', function() {

      // given
      const oldTemplate = template(1, [ methodDropdown ]);

      const newTemplate = template(2, [
        {
          ...methodDropdown,
          choices: [
            { name: 'GET', value: 'get' },
            { name: 'POST', value: 'POST' }
          ]
        }
      ]);

      // then
      expect(checkUpdate(oldTemplate, newTemplate)).to.be.empty;
    });


    it('should report moved value that is not a choice', function() {

      // given
      const oldTemplate = template(1, [ methodDropdown ]);

      const newTemplate = template(2, [
        {
          ...methodDropdown,
          choices: [
            { name: 'GET', value: 'GET' },
            { name: 'POST', value: 'post' }
          ]
        }
      ], [
        { beforeVersion: 2, hints: [ { from: method, to: method, values: { POST: 'PUT' } } ] }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        {
          type: 'invalidate',
          reason: 'not-a-choice',
          binding: method,
          label: 'Method',
          value: 'POST',
          message: 'Method choice <POST>: not a valid choice'
        }
      ]);
    });


    it('should accept choice mapped by update path', function() {

      // given
      const oldTemplate = template(1, [ methodDropdown ]);

      const newTemplate = template(2, [
        {
          ...methodDropdown,
          choices: [
            { name: 'GET', value: 'get' },
            { name: 'POST', value: 'post' }
          ]
        }
      ], [
        { beforeVersion: 2, hints: [ { from: method, to: method, values: { GET: 'get', POST: 'post' } } ] }
      ]);

      // then
      expect(checkUpdate(oldTemplate, newTemplate)).to.be.empty;
    });


    it('should report input that only survives as a choice', function() {

      // given
      const oldTemplate = template(1, [
        { label: 'Method', type: 'String', binding: method }
      ]);

      const newTemplate = template(2, [ methodDropdown ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        {
          type: 'drop',
          reason: 'not-a-choice',
          binding: method,
          label: 'Method',
          message: 'Method: not carried over, unless it matches a choice'
        }
      ]);
    });

  });


  describe('constraints', function() {

    it('should report stricter constraints', function() {

      // given
      const oldTemplate = template(1, [
        { label: 'URL', type: 'String', binding: url, constraints: { maxLength: 100 } }
      ]);

      const newTemplate = template(2, [
        { label: 'URL', type: 'String', binding: url, constraints: { notEmpty: true, maxLength: 100 } }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        { type: 'invalidate', reason: 'constraints-changed', binding: url, label: 'URL', message: 'URL: may become invalid, constraints changed' }
      ]);
    });


    it('should report changed pattern', function() {

      // given
      const oldTemplate = template(1, [
        { label: 'URL', type: 'String', binding: url, constraints: { pattern: '^https?://' } }
      ]);

      const newTemplate = template(2, [
        { label: 'URL', type: 'String', binding: url, constraints: { pattern: { value: '^https://', message: 'Must be https' } } }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        { type: 'invalidate', reason: 'pattern-changed', binding: url, label: 'URL', message: 'URL: may become invalid, pattern changed' }
      ]);
    });


    it('should accept looser constraints', function() {

      // given
      const oldTemplate = template(1, [
        { label: 'URL', type: 'String', binding: url, constraints: { notEmpty: true, maxLength: 100 } }
      ]);

      const newTemplate = template(2, [
        { label: 'URL', type: 'String', binding: url, constraints: { maxLength: 200 } }
      ]);

      // then
      expect(checkUpdate(oldTemplate, newTemplate)).to.be.empty;
    });


    it('should report mapped value violating constraints', function() {

      // given
      const oldTemplate = template(1, [ methodDropdown ]);

      const newTemplate = template(2, [
        { label: 'Method', type: 'String', binding: method, constraints: { pattern: '^[a-z]+$' } }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        {
          type: 'invalidate',
          reason: 'constraints-changed',
          binding: method,
          label: 'Method',
          value: 'POST',
          message: 'Method choice <POST>: invalid, constraints changed'
        }
      ]);
    });

  });


  describe('conditions', function() {

    const auth = { id: 'auth', label: 'Auth', type: 'String', binding: { type: 'zeebe:input', name: 'auth' } };

    it('should report new condition once per property', function() {

      // given
      const oldTemplate = template(1, [
        auth,
        methodDropdown
      ]);

      const newTemplate = template(2, [
        auth,
        { ...methodDropdown, condition: { property: 'auth', equals: 'none' } }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: method,
          label: 'Method',
          when: [ { path: '/properties/0', isEmpty: true } ],
          message: 'Method: may not be carried over, condition changed'
        }
      ]);
    });


    it('should report new condition', function() {

      // given
      const oldTemplate = template(1, [
        auth,
        { label: 'URL', type: 'String', binding: url }
      ]);

      const newTemplate = template(2, [
        auth,
        { label: 'URL', type: 'String', binding: url, condition: { property: 'auth', equals: 'none' } }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: url,
          label: 'URL',
          when: [ { path: '/properties/0', isEmpty: true } ],
          message: 'URL: may not be carried over, condition changed'
        }
      ]);
    });


    it('should accept condition covered by property with same binding', function() {

      // given
      const oldTemplate = template(1, [
        auth,
        { label: 'URL', type: 'String', binding: url }
      ]);

      const newTemplate = template(2, [
        auth,
        { label: 'URL', type: 'String', binding: url, condition: { property: 'auth', isEmpty: true } },
        { label: 'URL override', type: 'String', binding: url, condition: { property: 'auth', isEmpty: false } }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.be.empty;
    });


    it('should report case not carried over', function() {

      // given
      const authType = {
        id: 'authType',
        label: 'Auth type',
        type: 'Dropdown',
        binding: { type: 'zeebe:input', name: 'authType' },
        choices: [
          { name: 'None', value: 'none' },
          { name: 'Basic', value: 'basic' },
          { name: 'Bearer', value: 'bearer' }
        ]
      };

      const oldTemplate = template(1, [
        authType,
        { label: 'Token', type: 'String', binding: url, condition: { property: 'authType', oneOf: [ 'basic', 'bearer' ] } }
      ]);

      const newTemplate = template(2, [
        authType,
        { label: 'Token', type: 'String', binding: url, condition: { property: 'authType', equals: 'bearer' } }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: url,
          label: 'Token',
          when: [ { path: '/properties/0', equals: 'basic' } ],
          message: 'Token: may not be carried over, condition changed'
        }
      ]);
    });


    it('should report case not carried over, condition on moved property', function() {

      // given
      const choices = [
        { name: 'None', value: 'none' },
        { name: 'Basic', value: 'basic' },
        { name: 'Bearer', value: 'bearer' }
      ];

      const authType = { type: 'zeebe:input', name: 'authType' };
      const authenticationType = { type: 'zeebe:input', name: 'authentication.type' };

      const oldTemplate = template(1, [
        { id: 'authType', label: 'Auth type', type: 'Dropdown', binding: authType, choices },
        { label: 'Token', type: 'String', binding: url, condition: { property: 'authType', oneOf: [ 'basic', 'bearer' ] } }
      ]);

      const newTemplate = template(2, [
        { id: 'auth', label: 'Auth type', type: 'Dropdown', value: 'bearer', binding: authenticationType, choices },
        { label: 'Token', type: 'String', binding: url, condition: { property: 'auth', equals: 'bearer' } }
      ], [
        { beforeVersion: 2, hints: [ { from: authType, to: authenticationType } ] }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: url,
          label: 'Token',
          when: [ { path: '/properties/0', equals: 'basic' } ],
          message: 'Token: may not be carried over, condition changed'
        }
      ]);
    });


    it('should report other issues with new condition', function() {

      // given
      const oldTemplate = template(1, [
        auth,
        { label: 'Retries', type: 'String', binding: url }
      ]);

      const newTemplate = template(2, [
        auth,
        { label: 'Retries', type: 'Number', binding: url, condition: { property: 'auth', isEmpty: true } }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate).map(({ reason, when }) => ({ reason, when }))).to.eql([
        { reason: 'condition-changed', when: [ { path: '/properties/0', isEmpty: false } ] },
        { reason: 'type-changed', when: undefined }
      ]);
    });


    it('should report new condition without case, if too many cases', function() {

      // given
      const flags = Array.from({ length: 11 }, (_, index) => ({
        id: `flag${ index }`,
        label: `Flag ${ index }`,
        type: 'Boolean',
        binding: { type: 'zeebe:input', name: `flag${ index }` }
      }));

      const oldTemplate = template(1, [
        ...flags,
        { label: 'URL', type: 'String', binding: url }
      ]);

      const newTemplate = template(2, [
        ...flags,
        {
          label: 'URL',
          type: 'String',
          binding: url,
          condition: { allMatch: flags.map(({ id }) => ({ property: id, equals: true })) }
        }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        {
          type: 'drop',
          reason: 'condition-changed',
          binding: url,
          label: 'URL',
          message: 'URL: may not be carried over, condition changed'
        }
      ]);
    });


    it('should accept unchanged condition', function() {

      // given
      const condition = { property: 'auth', equals: 'none' };

      const oldTemplate = template(1, [
        auth,
        { label: 'URL', type: 'String', binding: url, condition }
      ]);

      const newTemplate = template(2, [
        auth,
        { label: 'URL', type: 'String', binding: url, condition }
      ]);

      // then
      expect(checkUpdate(oldTemplate, newTemplate)).to.be.empty;
    });


    it('should accept condition on renamed property', function() {

      // given
      const oldTemplate = template(1, [
        auth,
        { label: 'URL', type: 'String', binding: url, condition: { property: 'auth', equals: 'none' } }
      ]);

      const newTemplate = template(2, [
        { ...auth, id: 'authentication' },
        {
          label: 'URL',
          type: 'String',
          binding: url,
          condition: { property: 'authentication', equals: 'none', type: 'simple' }
        }
      ]);

      // then
      expect(checkUpdate(oldTemplate, newTemplate)).to.be.empty;
    });


    it('should accept condition on new property, met by default', function() {

      // given
      const configuration = {
        id: 'configuration',
        type: 'String',
        binding: { type: 'zeebe:input', name: 'configuration' }
      };

      const oldTemplate = template(1, [
        { label: 'URL', type: 'String', binding: url }
      ]);

      const newTemplate = template(2, [
        configuration,
        { label: 'URL', type: 'String', binding: url, condition: { property: 'configuration', isEmpty: true } }
      ]);

      // then
      expect(checkUpdate(oldTemplate, newTemplate)).to.be.empty;
    });

  });


  describe('interpretation', function() {

    it('should report changed FEEL mode', function() {

      // given
      const oldTemplate = template(1, [
        { label: 'URL', type: 'String', binding: url }
      ]);

      const newTemplate = template(2, [
        { label: 'URL', type: 'String', binding: url, feel: 'required' }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        { type: 'reinterpret', reason: 'feel-changed', binding: url, label: 'URL', message: 'URL: interpreted differently, FEEL mode changed' }
      ]);
    });


    it('should report all issues', function() {

      // given
      const oldTemplate = template(1, [
        { label: 'Retries', type: 'String', binding: url }
      ]);

      const newTemplate = template(2, [
        { label: 'Retries', type: 'Number', binding: url, constraints: { pattern: '^[0-9]+$' } }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate).map(({ reason }) => reason)).to.eql([
        'type-changed',
        'pattern-changed'
      ]);
    });


    it('should report changed kind of value', function() {

      // given
      const oldTemplate = template(1, [
        { label: 'Retries', type: 'String', binding: url }
      ]);

      const newTemplate = template(2, [
        { label: 'Retries', type: 'Number', binding: url }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        { type: 'reinterpret', reason: 'type-changed', binding: url, label: 'Retries', message: 'Retries: interpreted differently, type changed' }
      ]);
    });

  });


  describe('migration', function() {

    it('should accept input moved by migration path', function() {

      // given
      const oldTemplate = {
        id: 'legacy',
        version: 1,
        properties: [ { label: 'URL', type: 'String', binding: url } ]
      };

      const newTemplate = template(1, [
        { label: 'Endpoint', type: 'String', binding: endpoint }
      ], [
        { templateId: 'legacy', hints: [ { from: url, to: endpoint } ] }
      ]);

      // then
      expect(checkUpdate(oldTemplate, newTemplate)).to.be.empty;
    });


    it('should report input without migration path', function() {

      // given
      const oldTemplate = {
        id: 'legacy',
        version: 1,
        properties: [ { label: 'URL', type: 'String', binding: url } ]
      };

      const newTemplate = template(1, [
        { label: 'Endpoint', type: 'String', binding: endpoint }
      ]);

      // then
      expect(findings(oldTemplate, newTemplate)).to.eql([
        { type: 'drop', reason: 'removed', binding: url, label: 'URL', message: 'URL: not carried over, removed' }
      ]);
    });

  });

});
