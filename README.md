# bpmn-js-element-templates

An [element templates](https://github.com/bpmn-io/element-templates) provider for [bpmn-js](https://github.com/bpmn-io/bpmn-js).

## Usage

Use this module in addition to [bpmn-js](https://github.com/bpmn-io/bpmn-js) and the [bpmn-js-properties-panel](https://github.com/bpmn-io/bpmn-js-properties-panel#usage):

```javascript
import BpmnModeler from 'bpmn-js/lib/Modeler';
import {
  BpmnPropertiesPanelModule,
  BpmnPropertiesProviderModule,
} from 'bpmn-js-properties-panel';

import {
    ElementTemplatesPropertiesProviderModule, // Camunda 7 Element Templates
    // CloudElementTemplatesPropertiesProviderModule // Camunda 8 Element Templates
} from 'bpmn-js-element-templates';

const modeler = new BpmnModeler({
  container: '#canvas',
  propertiesPanel: {
    parent: '#properties'
  },
  additionalModules: [
    BpmnPropertiesPanelModule,
    BpmnPropertiesProviderModule,
    ElementTemplatesPropertiesProviderModule,
    // CloudElementTemplatesPropertiesProviderModule
  ]
});
```

To set an element template from the properties panel, plug-in an [element template chooser](https://github.com/bpmn-io/element-template-chooser). To review the changes of a template update or migration, plug-in an [element template changelog](https://github.com/bpmn-io/element-template-changelog).

### Analyzing updates

Analyze how a template update or migration affects existing elements, for example in template linting or before you publish a new version. Pass the previous version, or, for a migration, the latest version of the migrated template:

```javascript
import { analyzeCloudElementTemplateUpdate } from 'bpmn-js-element-templates/core';

const { breakingChanges } = analyzeCloudElementTemplateUpdate(oldTemplate, newTemplate);

// [
//   {
//     type: 'drop',
//     reason: 'condition-changed',
//     binding: { type: 'zeebe:input', name: 'authentication.type' },
//     label: 'Type',
//     oldPath: '/properties/2',
//     when: [ { path: '/properties/1', isEmpty: false } ],
//     message: 'Type: may not be carried over, condition changed'
//   }
// ]
```

Breaking changes are user input that is discarded (`drop`), may become invalid (`invalidate`), or is read differently (`reinterpret`), along the [update paths](https://github.com/bpmn-io/element-templates/blob/main/docs/LIFE_CYCLE.md#update-paths) of the new template. Changed patterns need manual review. Changes in what a value means are not detected, so none reported does not prove an update safe.

Input kept only by the default of a new property is reported, too (`kept-by-default`): updates across several versions apply their update paths, but not the defaults of the versions in between. Add an update path that sets the property, so checking each version against the previous one covers updates across versions.

## Additional resources

* [About element templates](https://github.com/bpmn-io/element-templates)
* [Issue tracker](https://github.com/bpmn-io/bpmn-js-element-templates/issues)
* [Forum](https://forum.bpmn.io)

## Development

Prepare the project by installing all dependencies:

```sh
npm install
```

Then, depending on your use-case, you may run any of the following commands:

```sh
# build the library and run all tests
npm run all

# spin up a single local modeler instance
npm start

# run the full development setup
npm run dev
```

## License

MIT
