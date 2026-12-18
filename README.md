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
//     reason: 'choice-removed',
//     binding: { type: 'zeebe:input', name: 'method' },
//     label: 'Method',
//     value: 'PATCH',
//     oldPath: '/properties/2/choices/2/value',
//     newPath: '/properties/2/choices'
//   }
// ]
```

Breaking changes are user input an update or migration affects, along the [update paths](https://github.com/bpmn-io/element-templates/blob/main/docs/LIFE_CYCLE.md#update-paths) of the new template. The `reason` tells what happens to the value, and why:

| What happens to the value | `reason` | Why |
| --- | --- | --- |
| Lost | `removed` | No new property keeps it, e.g. it is now `Hidden` |
| | `choice-removed` | The choice no longer exists |
| | `not-a-choice` | Free input, now a `Dropdown`: kept only if it matches a choice |
| | `overwritten` | An update path replaces it |
| | `moved-nowhere` | An update path moves it to a binding no new property has |
| Kept, but invalid | `invalid-choice` | Not a choice of the new `Dropdown` |
| | `invalid-value` | Fails the new property's validation, e.g. a choice kept as text, or a value an update path maps |
| Kept, may become invalid | `constraints-changed` | Stricter constraints, or a new pattern, may reject input |
| | `pattern-changed` | Another pattern may reject input; whether it accepts less cannot be told, so compare both |
| Kept, but read differently | `type-changed` | Another type, e.g. `String` to `Number` |
| | `feel-changed` | Another FEEL mode, e.g. expressions now read as text; `optional` FEEL keeps any value |

`value` is set if a specific value breaks: a choice, a `Boolean`, or a value an update path maps. `oldPath` and `newPath` point to the most specific node involved, in the old and the new template: the choice, or the `choices`, `constraints`, `type` or `feel` of the property. A pointer to the property itself means the node is not set, so its default applies. `hintPath` points to the update path hint that overwrites, maps or moves the value.

Changed conditions, and changes in what a value means, are not analyzed, so no findings don't prove an update safe.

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
