# Changelog

All notable changes to [bpmn-js-element-templates](https://github.com/bpmn-io/bpmn-js-element-templates) are documented here. We use [semantic versioning](http://semver.org/) for releases.

## Unreleased

___Note:__ Yet to be released changes appear here._

* `FEAT`: add `analyzeCloudElementTemplateUpdate` to `bpmn-js-element-templates/core` to find the breaking changes of a template update or migration ([#328](https://github.com/bpmn-io/bpmn-js-element-templates/pull/328))

## 2.44.0

* `FEAT`: linting uses custom migration message if available ([#343](https://github.com/bpmn-io/bpmn-js-element-templates/issues/343), [#342](https://github.com/bpmn-io/bpmn-js-element-templates/pull/342))

## 2.43.0

* `FEAT`: display host diagnostics on configuration chooser cards ([#341](https://github.com/bpmn-io/bpmn-js-element-templates/pull/341))
* `DEPS`: require `@bpmn-io/properties-panel@^3.62.0`

## 2.42.0

* `FEAT`: offer _Change_ in every template menu ([#317](https://github.com/bpmn-io/bpmn-js-element-templates/issues/317), [#321](https://github.com/bpmn-io/bpmn-js-element-templates/pull/321))
* `FIX`: preserve dependent user input valid across template changes ([#335](https://github.com/bpmn-io/bpmn-js-element-templates/pull/335))
* `CHORE`: resolve template values before writing them ([#335](https://github.com/bpmn-io/bpmn-js-element-templates/pull/335))
* `DEPS`: update to `bpmnlint@12.2.0`
* `DEPS`: update to `uuid@14.0.3`

## 2.41.0

* `FEAT`: support template `updatePaths` to preserve user input when updating or migrating templates ([#315](https://github.com/bpmn-io/bpmn-js-element-templates/issues/315))
* `FEAT`: add `elementTemplates.getUpdate` and `elementTemplates.getUpdateDetails` to get available updates or migrations of an element, and the attributed changes ([#315](https://github.com/bpmn-io/bpmn-js-element-templates/issues/315))
* `FEAT`: add _Review changes_ action to the properties panel update notice, firing `elementTemplates.reviewChanges` ([#315](https://github.com/bpmn-io/bpmn-js-element-templates/issues/315))
* `FEAT`: allow to get latest template regardless of compatibility via `getLatest(id, { incompatible: true })`
* `FIX`: allow to import the library without DOM, e.g. in a Web Worker
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.27.0`

## 2.40.3

* `FIX`: handle template ids that collide with Object.prototype keys ([#312](https://github.com/bpmn-io/bpmn-js-element-templates/pull/312))

## 2.40.2

* `FIX`: allow to switch optional FEEL number fields to FEEL via `=` key

## 2.40.1

* `FIX`: keep correlation key of message start event in event sub-process when its label moves ([#310](https://github.com/bpmn-io/bpmn-js-element-templates/pull/310))
* `FIX`: validate correlation key constraints of message start event in event sub-process ([#310](https://github.com/bpmn-io/bpmn-js-element-templates/pull/310))

## 2.40.0

* `FEAT`: display unavailable cluster note of the configuration chooser as an informational notice
* `DEPS`: require `@bpmn-io/properties-panel@>= 3.58.0`

## 2.39.0

* `FEAT`: use first choice as default value of non-optional `Dropdown` without `value` ([#307](https://github.com/bpmn-io/bpmn-js-element-templates/pull/307))

## 2.38.0

* `FEAT`: expose element template service utilities ([#305](https://github.com/bpmn-io/bpmn-js-element-templates/pull/305))

## 2.37.1

* `FIX`: only show template section if there is a template to apply or change ([#302](https://github.com/bpmn-io/bpmn-js-element-templates/pull/302))

## 2.37.0

* `FEAT`: source colors and corner radii from `@bpmn-io/theme` tokens ([#301](https://github.com/bpmn-io/bpmn-js-element-templates/pull/301))
* `DEPS`: update to `@bpmn-io/properties-panel@3.55.0`

## 2.36.4

* `FIX`: do not sentence-case configuration name ([#303](https://github.com/bpmn-io/bpmn-js-element-templates/pull/303))

## 2.36.3

* `FIX`: compare `zeebe:calledElement` against old template value ([#296](https://github.com/bpmn-io/bpmn-js-element-templates/issues/296))

## 2.36.2

* `FIX`: wire `$parent` on task header and property setters ([#299](https://github.com/bpmn-io/bpmn-js-element-templates/pull/299))

## 2.36.1

* `FIX`: keep explicitly configured properties on template (re-)application ([#297](https://github.com/bpmn-io/bpmn-js-element-templates/pull/297))

## 2.36.0

* `FEAT`: offer `Change` template action ([#294](https://github.com/bpmn-io/bpmn-js-element-templates/pull/294))

## 2.35.1

* `FIX`: correct tooltip display for `type=Configuration` entry ([#291](https://github.com/bpmn-io/bpmn-js-element-templates/pull/291))

## 2.35.0

* `FIX`: use WCAG AA compliant accent color for applied template badge ([#290](https://github.com/bpmn-io/bpmn-js-element-templates/pull/290))
* `DEPS`: update to `@bpmn-io/properties-panel@3.53.0` for accent theming tokens

## 2.34.0

* `FIX`: use standard warning color for incompatible template indicator
* `DEPS`: update to `@bpmn-io/properties-panel@3.52.0` for warning / error badge theming tokens
* `DEPS`: update to `bpmnlint@11.13.0`

## 2.33.0

* `FEAT`: surface configuration state via standard warnings / descriptions ([#287](https://github.com/bpmn-io/bpmn-js-element-templates/pull/287))
* `FEAT`: align menu select/hover states to muted gray ([#287](https://github.com/bpmn-io/bpmn-js-element-templates/pull/287))
* `FEAT`: drop configuration card loading state ([#287](https://github.com/bpmn-io/bpmn-js-element-templates/pull/287))
* `FEAT`: unify configuration cluster unavailable messages ([#287](https://github.com/bpmn-io/bpmn-js-element-templates/pull/287))
* `FEAT`: show the identity logo instead of a warning glyph on configuration cards ([#287](https://github.com/bpmn-io/bpmn-js-element-templates/pull/287))
* `DEPS`: update to `@bpmn-io/properties-panel@3.51.1`

## 2.32.0

* `FEAT`: support `zeebe:agentDefinition` binding for `bpmn:ServiceTask` and `bpmn:AdHocSubProcess` element templates ([#286](https://github.com/bpmn-io/bpmn-js-element-templates/pull/286))
* `DEPS`: update to `zeebe-bpmn-moddle@1.18.0`
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.26.0`

## 2.31.1

* `FIX`: remove stray template entry text ([285](https://github.com/bpmn-io/bpmn-js-element-templates/pull/285))

## 2.31.0

* `FEAT`: support `Configuration` binding and configuration templates ([#263](https://github.com/bpmn-io/bpmn-js-element-templates/pull/263))
* `FIX`: align property getter to panel value contract to not defeat changed detection ([#283](https://github.com/bpmn-io/bpmn-js-element-templates/pull/283))

## 2.30.0

* `FEAT`: attach `template` to template errors ([#273](https://github.com/bpmn-io/bpmn-js-element-templates/pull/273))
* `FIX`: do not emit errors for skipped, `engines` incompatible templates ([#273](https://github.com/bpmn-io/bpmn-js-element-templates/pull/273))

## 2.29.0

* `FEAT`: implement `propertiesPanelProvider#getEntryId` ([#266](https://github.com/bpmn-io/bpmn-js-element-templates/pull/266))

## 2.28.0

* `FEAT`: support `businessId` in the `zeebe:calledElement` binding ([#269](https://github.com/bpmn-io/bpmn-js-element-templates/pull/269))
* `FEAT`: support job priority via `zeebe:jobPriorityDefinition` binding
* `FIX`: assign `$parent` property in all cases for I/O mapping ([#265](https://github.com/bpmn-io/bpmn-js-element-templates/pull/265))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.25.0`

## 2.27.0

* `FEAT`: support `isEmpty` condition for `zeebe` element templates ([#259](https://github.com/bpmn-io/bpmn-js-element-templates/pull/259))
* `DEPS`: update to `uuid@14.0.1`
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.23.0`

## 2.26.0

* `FEAT`: support applying templates with presets ([#252](https://github.com/bpmn-io/bpmn-js-element-templates/pull/252))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.22.0`

## 2.25.0

* `FEAT`: add `update` lint rule to find element templates that need updating ([#250](https://github.com/bpmn-io/bpmn-js-element-templates/pull/250))
* `FEAT`: use JSON editor for custom template properties with `language=json` ([#244](https://github.com/bpmn-io/bpmn-js-element-templates/pull/244))
* `CHORE`: use `@bpmn-io/semver-compat` instead of `semver` for engines compatibility ([#248](https://github.com/bpmn-io/bpmn-js-element-templates/pull/248))

## 2.24.0

* `FEAT`: add support of execution listeners templates with headers ([#238](https://github.com/bpmn-io/bpmn-js-element-templates/pull/238))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.21.0`

## 2.23.1

* `FIX`: use a fallback for missing label in validation ([#237](https://github.com/bpmn-io/bpmn-js-element-templates/pull/237))

## 2.23.0

* `FEAT`: add support of templating execution and task listeners ([#230](https://github.com/bpmn-io/bpmn-js-element-templates/pull/230))
* `FIX`: preserve user-defined outputs when apply/update template with `entriesVisible.outputs === true` ([#233](https://github.com/bpmn-io/bpmn-js-element-templates/pull/233))
* `FIX`: restrict usage of template-defined `zeebe:output` bindings with `entriesVisible.outputs === true` ([#233](https://github.com/bpmn-io/bpmn-js-element-templates/pull/233))
* `FIX`: fixed the visibility of template properties based on the `isActive` condition ([#232](https://github.com/bpmn-io/bpmn-js-element-templates/pull/232))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.20.1`

## 2.22.0

* `FEAT`: improve min and max length error messages ([#225](https://github.com/bpmn-io/bpmn-js-element-templates/pull/225))
* `DEPS`: update to `@bpmn-io/extract-process-variables@2.2.1`
* `DEPS`: update to `min-dom@5.3.0`
* `DEPS`: update to `semver@7.7.4`

## 2.21.0

* `FEAT`: allow to specify visible properties panel groups via template `entriesVisible` object ([#224](https://github.com/bpmn-io/bpmn-js-element-templates/pull/224))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.19.0`

## 2.20.1

* `FIX`: do not unlink templates with Variable Events for boundary events ([#222](https://github.com/bpmn-io/bpmn-js-element-templates/pull/222))
* `DEPS`: update to `bpmnlint@11.12.0`
* `DEPS`: update to `@bpmn-io/extract-process-variables@2.1.0`

## 2.20.0

* `FEAT`: support `bpmn:ConditionalEventDefinition` templates ([#217](https://github.com/bpmn-io/bpmn-js-element-templates/issues/217))

## 2.19.0

* `FEAT`: support `boolean` and `number` condition for `feel: static` properties ([#195](https://github.com/bpmn-io/bpmn-js-element-templates/issues/195), [#207](https://github.com/bpmn-io/bpmn-js-element-templates/pull/207))
* `FIX`: correct `boolean` conditions in templates not working properly ([#192](https://github.com/bpmn-io/bpmn-js-element-templates/issues/192), [#207](https://github.com/bpmn-io/bpmn-js-element-templates/pull/207))
* `FIX`: handle version 0 correctly during validation ([#216](https://github.com/bpmn-io/bpmn-js-element-templates/pull/216), [#176](https://github.com/bpmn-io/bpmn-js-element-templates/issues/176))
* `DEPS`: update to `ids@3.0.0`
* `DEPS`: update to `uuid@13.0.0`
* `DEPS`: update to `min-dom@5.2.0`
* `DEPS`: update to `min-dash@5.0.0`
* `DEPS`: update to `bpmnlint@11.10.0`
* `DEPS`: update to `@bpmn-io/extract-process-variables@2.0.0`
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.17.0`

## 2.18.0

* `FEAT`: support timer event templates ([#208](https://github.com/bpmn-io/bpmn-js-element-templates/pull/208))
* `FIX`: remove properties instead of replacing element on template removal ([#206](https://github.com/bpmn-io/bpmn-js-element-templates/pull/206))
* `DEPS`: update `@bpmn-io/element-templates-validator` to `v2.16.0`

## 2.17.0

* `FEAT`: display `id` and `version` for unknown element templates ([#203](https://github.com/bpmn-io/bpmn-js-element-templates/pull/203))

## 2.16.1

* `FIX`: remove unnecessary title attribute ([#205](https://github.com/bpmn-io/bpmn-js-element-templates/pull/205))

## 2.16.0

* `FEAT`: support signal events ([#201](https://github.com/bpmn-io/bpmn-js-element-templates/pull/201))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.14.0`

## 2.15.1

* `FIX`: ensure FEEL expression is enforced for `feel: required` properties ([#202](https://github.com/bpmn-io/bpmn-js-element-templates/pull/202))
* `FIX`: prevent JSDoc comments from being removed ([#200](https://github.com/bpmn-io/bpmn-js-element-templates/pull/200))

## 2.15.0

* `FEAT`: add `elementTemplates#getCompatible` ([#189](https://github.com/bpmn-io/bpmn-js-element-templates/pull/189))

## 2.14.0

* `FEAT`: support `activeElementsCollection` property on `zeebe:adHoc` ([camunda/element-templates-json-schema#198](https://github.com/camunda/element-templates-json-schema/pull/198), [#186](https://github.com/bpmn-io/bpmn-js-element-templates/pull/186))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.13.0`

## 2.13.0

* `FEAT`: create sub-processes as expanded elements ([#185](https://github.com/bpmn-io/bpmn-js-element-templates/pull/185))

## 2.12.0

* `FEAT`: cache templates between linter plugin usages ([#179](https://github.com/bpmn-io/bpmn-js-element-templates/pull/179))

## 2.11.0

* `FEAT`: support `zeebe:adHoc` binding property ([#175](https://github.com/bpmn-io/bpmn-js-element-templates/pull/175))
* `FEAT`: support `zeebe:taskSchedule` binding property ([#173](https://github.com/bpmn-io/bpmn-js-element-templates/pull/173))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.12.0`
* `DEPS`: update to `bpmn-moddle@9.0.3`
* `DEPS`: update to `zeebe-bpmn-moddle@1.11.0`

## 2.10.0

* `FEAT`: support `zeebe:priorityDefinition` binding property ([#171](https://github.com/bpmn-io/bpmn-js-element-templates/pull/171))

## 2.9.1

* `FIX`: use default values for displaying edited marker ([#170](https://github.com/bpmn-io/bpmn-js-element-templates/pull/170))

## 2.9.0

* `FEAT`: support `zeebe:assignmentDefinition` binding property
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.9.0`

## 2.8.0

* `FEAT`: support `bindingType` property ([#165](https://github.com/bpmn-io/bpmn-js-element-templates/pull/165))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.7.0`

## 2.7.0

* `FEAT`: support properties of type `bpmn:Expression` ([#161](https://github.com/bpmn-io/bpmn-js-element-templates/pull/161))
* `FEAT`: support `zeebe:formDefinition` binding property ([#158](https://github.com/bpmn-io/bpmn-js-element-templates/pull/158))
* `FEAT`: support `zeebe:calledDecision` binding property ([#155](https://github.com/bpmn-io/bpmn-js-element-templates/pull/155))
* `FEAT`: support `zeebe:scriptTask` binding property ([#156](https://github.com/bpmn-io/bpmn-js-element-templates/pull/156))
* `FIX`: correctly handle numeric conditions ([#69](https://github.com/bpmn-io/bpmn-js-element-templates/issues/69))
* `FIX`: keep groups closed when template is first applied ([#162](https://github.com/bpmn-io/bpmn-js-element-templates/pull/162))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.6.0`

## 2.6.0

* `FEAT`: support `zeebe:userTask` binding property ([#147](https://github.com/bpmn-io/bpmn-js-element-templates/pull/147))
* `FIX`: correctly reuse `bpmn:Message` properties when changing templates ([#154](https://github.com/bpmn-io/bpmn-js-element-templates/pull/154))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.4.0`

## 2.5.4

* `FIX`: disable default Camunda user task implementation in templates ([#159](https://github.com/bpmn-io/bpmn-js-element-templates/pull/159))

## 2.5.3

* `FIX`: keep documentation and execution listeners when template is removed ([#120](https://github.com/bpmn-io/bpmn-js-element-templates/pull/120))
* `FIX`: do not remove unrelated properties on linkedResource update ([#143](https://github.com/bpmn-io/bpmn-js-element-templates/pull/143))
* `DEPS`: bump to `@bpmn-io/extract-process-variables@1.0.1`
* `CHORE`: separate remove behavior for C7 and C8 ([#120](https://github.com/bpmn-io/bpmn-js-element-templates/pull/120))
* `CHORE`: update modeling dev dependencies

## 2.5.2

_Reverts the breaking changes introduced via [camunda/element-templates-json-schema#156](https://github.com/camunda/element-templates-json-schema/pull/156). Any `feel` value out of the supported enum is allowed, but `static` is used if the property is missing._

* `FIX`: make `feel` default value `static` for inputs and outputs ([#142](https://github.com/bpmn-io/bpmn-js-element-templates/pull/142))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.3.3`

## 2.5.1

* `FIX`: require `feel` to be `optional` or `static` for `Boolean` and `Number` inputs and outputs ([camunda/element-templates-json-schema#156](https://github.com/camunda/element-templates-json-schema/pull/156))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.3.2`

## 2.5.0

* `FEAT`: support binding type `zeebe:linkedResource` ([#137](https://github.com/bpmn-io/bpmn-js-element-templates/issues/137))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.3.0`
* `DEPS`: update to `zeebe-bpmn-moddle@1.8.0`

## 2.4.0

* `FEAT`: support element templates runtime compatibility ([#132](https://github.com/bpmn-io/bpmn-js-element-templates/pull/132))
* `FIX`: move template selector right below documentation group ([#130](https://github.com/bpmn-io/bpmn-js-element-templates/pull/130))
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.2.0`
* `DEPS`: update to `bpmnlint@10.3.1`

## 2.3.0

_No user visible changes._

* `DEPS`: bump to `@bpmn-io/extract-process-variables@1.0.0`

## 2.2.1

* `FIX`: cast default `number` and `boolean` properties to FEEL ([#121](https://github.com/bpmn-io/bpmn-js-element-templates/pull/121))

## 2.2.0

* `FEAT`: do not apply `*length` and `pattern` validation to FEEL expressions ([#115](https://github.com/bpmn-io/bpmn-js-element-templates/pull/115))

## 2.1.0

* `FEAT`: always display execution listeners group for Zeebe ([#96](https://github.com/bpmn-io/bpmn-js-element-templates/pull/96))

## 2.0.0

* `FIX`: safely remove message when changing template ([#111](https://github.com/bpmn-io/bpmn-js-element-templates/pull/111))
* `FIX`: remove existing event definition when applying template ([#111](https://github.com/bpmn-io/bpmn-js-element-templates/pull/111))
* `CHORE`: drop UMD distribution ([#109](https://github.com/bpmn-io/bpmn-js-element-templates/issues/109))

### Breaking Changes

* We [dropped the UMD distribution](https://github.com/bpmn-io/bpmn-js-element-templates/pull/110). Consume this library using ESM.

## 1.16.0

* `FEAT`: support placeholders on String and Text properties ([#92](https://github.com/bpmn-io/bpmn-js-element-templates/issues/92))
* `DEPS`: update to `@bpmn-io/properties-panel@3.20.0`
* `DEPS`: update to `@bpmn-io/element-templates-validator@2.1.0`

## 1.15.3

* `FIX`: correctly apply condition depending on boolean on initial load ([#74](https://github.com/bpmn-io/bpmn-js-element-templates/issues/94))

## 1.15.2

* `FIX`: add missing translate to labels ([#51](https://github.com/bpmn-io/bpmn-js-element-templates/issues/51))
* `FIX`: correct handling of negative boolean conditions ([#84](https://github.com/bpmn-io/bpmn-js-element-templates/issues/84))

## 1.15.1

* `FIX`: keep existing values when applying or upgrading element template ([#86](https://github.com/bpmn-io/bpmn-js-element-templates/pull/86))

## 1.15.0

* `FIX`: handle conflicting templates with shared bindings ([#78](https://github.com/bpmn-io/bpmn-js-element-templates/issues/78))
* `FIX`: prevent infinite loop when applying conditional template ([#78](https://github.com/bpmn-io/bpmn-js-element-templates/issues/78))
* `CHORE`: only update template properties if necessary

## 1.14.2

* `FIX`: make command registration named module to prevent duplicate command registration ([#76](https://github.com/bpmn-io/bpmn-js-element-templates/pull/76))

## 1.14.1

* `FIX`: disallow non-string values for `feel: required` properties ([#70](https://github.com/bpmn-io/bpmn-js-element-templates/issues/70))
* `DEPS`: update to @bpmn-io/element-templates-validator@2.0.1

## 1.14.0

* `FEAT`: always display `documentation` field in Camunda 7 diagrams ([#67](https://github.com/bpmn-io/bpmn-js-element-templates/pull/67))
* `FEAT`: always display `multi-instance` group in Camunda 7 diagrams ([#68](https://github.com/bpmn-io/bpmn-js-element-templates/pull/68))
* `FEAT`: allow `Boolean` and `Number` types in Camunda 8 diagrams ([#39](https://github.com/bpmn-io/bpmn-js-element-templates/issues/39), [#64](https://github.com/bpmn-io/bpmn-js-element-templates/pull/64))

## 1.13.2

* `FIX`: evaluate all chained conditions ([#49](https://github.com/bpmn-io/bpmn-js-element-templates/issues/49))

## 1.13.1

* `FIX`: expose `package.json`

## 1.13.0

* `FEAT`: validate text area and select ([#55](https://github.com/bpmn-io/bpmn-js-element-templates/issues/55))
* `FIX`: explicitly expose `dist` assets ([#57](https://github.com/bpmn-io/bpmn-js-element-templates/issues/57))

## 1.12.1

* `FIX`: correctly export the core module under `/core` ([#53](https://github.com/bpmn-io/bpmn-js-element-templates/pull/53))

## 1.12.0

* `FEAT`: separate and expose core module ([#52](https://github.com/bpmn-io/bpmn-js-element-templates/pull/52))

## 1.11.0

* `FEAT`: show documentation field for templated elements ([#50](https://github.com/bpmn-io/bpmn-js-element-templates/pull/50))

## 1.10.0

* `FEAT`: support `zeebe:calledElement` binding ([#37](https://github.com/bpmn-io/bpmn-js-element-templates/pull/37))

## 1.9.2

* `FIX`: keep custom value on update when the condition was changed ([#32](https://github.com/bpmn-io/bpmn-js-element-templates/issues/32))
* `FIX`: do not persist empty values when no default is set ([#35](https://github.com/bpmn-io/bpmn-js-element-templates/pull/35))
* `FIX`: remove task definitions and messages if no properties are present in the template ([#35](https://github.com/bpmn-io/bpmn-js-element-templates/pull/35))

## 1.9.1

* `FIX`: disallow subscription binding for `bpmn:SendTask`
* `DEPS`: update to `@bpmn-io/element-templates-validator@1.6.1`

## 1.9.0

* `FEAT`: support `isActive` condition ([#19](https://github.com/bpmn-io/bpmn-js-element-templates/issues/19))
* `FEAT`: add conditional correlationKey rendering ([#19](https://github.com/bpmn-io/bpmn-js-element-templates/issues/19))
* `DEPS`: update to `@bpmn-io/element-templates-validator@1.6.0`

## 1.8.0

* `FEAT`: support receive and send task message templating ([#30](https://github.com/bpmn-io/bpmn-js-element-templates/pull/30))
* `DEPS`: update to `@bpmn-io/element-templates-validator@1.5.0`

## 1.7.0

* `FEAT`: support `zeebe:taskDefinition` binding ([#29](https://github.com/bpmn-io/bpmn-js-element-templates/pull/29))

## 1.6.1

* `FIX`: display multi-instance configuration in properties panel

## 1.6.0

* `FEAT`: add `zeebe:subscription` in single command ([#21](https://github.com/bpmn-io/bpmn-js-element-templates/issues/21))
* `FIX`: clean up empty `zeebe:subscription` ([#21](https://github.com/bpmn-io/bpmn-js-element-templates/issues/21))
* `DEPS`: update to `camunda-bpmn-js-behaviors@1.2.1`

## 1.5.0

* `FEAT`: support `camunda:executionListener` with `implementationType` ([#13](https://github.com/bpmn-io/bpmn-js-element-templates/issues/13))
* `FIX`: set `$parent` property when creating non-primitive properties ([#22](https://github.com/bpmn-io/bpmn-js-element-templates/pull/22))
* `DEPS`: update to `@bpmn-io/element-templates-validator@1.2.0`

## 1.4.0

* `FEAT`: visually show deprecated templates ([#11](https://github.com/bpmn-io/bpmn-js-element-templates/issues/11))
* `DEPS`: update to `@bpmn-io/element-templates-validator@1.0.0`

## 1.3.0

* `FEAT`: support tooltips in template properties and groups ([#8](https://github.com/bpmn-io/bpmn-js-element-templates/issues/8))
* `DEPS`: update to `bpmn-js-properties-panel@3.2.1`
* `DEPS`: update to `@bpmn-io/element-templates-validator@0.15.0`
* `DEPS`: update to `@bpmn.io/properties-panel@3.0.0`

## 1.2.2

* `FIX`: allow removing templates from root elements ([#7](https://github.com/bpmn-io/bpmn-js-element-templates/pull/7))
* `FIX`: allow removing default templates ([#7](https://github.com/bpmn-io/bpmn-js-element-templates/pull/7))

## 1.2.1

* `FIX`: don't lint messages ([#6](https://github.com/bpmn-io/bpmn-js-element-templates/pull/6))

## 1.2.0

* `FEAT`: add C8 Element Template Linter ([#3](https://github.com/bpmn-io/bpmn-js-element-templates/pull/3))
* `FEAT`: remove old template properties ([#4](https://github.com/bpmn-io/bpmn-js-element-templates/pull/4))

## 1.1.0

* `FEAT`: add `ElementTemplates#unlinkTemplate` and `ElementTemplates#removeTemplate` API ([bpmn-js-properties-panel#935](https://github.com/bpmn-io/bpmn-js-properties-panel/pull/935))

## 1.0.1

* `FIX`: export `CloudElementTemplatesValidator`

## 1.0.0

* initial release

