import {
  getBusinessObject,
  is
} from 'bpmn-js/lib/util/ModelUtil';

import { getConfigurationName } from '../util/configurationUtil';

/**
 * @typedef {import('bpmn-js/lib/model/Types').Element} Element
 *
 * @typedef { {
 *   element: Element,
 *   name: string,
 *   path: (string|number)[]
 * } } ConfigurationReference
 *
 * @typedef { {
 *   added: string[],
 *   removed: string[]
 * } } ConfigurationReferencesChangedEvent
 */

/**
 * Update the index before others react to model changes,
 * so they read the current references.
 */
const HIGH_PRIORITY = 1500;

/**
 * Indexes the configuration references stored on diagram elements, i.e.
 * `=camunda.vars.env.<name>` values of `zeebe:Input#source` and
 * `zeebe:Property#value`, regardless of element templates.
 *
 * Indexes the diagram on import and re-indexes changed elements only.
 * Fires `configurationReferences.changed` with the names that got
 * referenced (`added`) or are no longer referenced (`removed`), once the
 * references changed, including when only their paths changed.
 *
 * Use `ElementTemplates#getConfigurationReferences` to read the references.
 */
export default class ConfigurationReferences {

  constructor(eventBus, elementRegistry) {
    this._eventBus = eventBus;
    this._elementRegistry = elementRegistry;

    /**
     * References by element, as moddle node, attribute, name and path, with
     * a key that identifies their names and paths, to detect changes,
     * including path-only ones. A path only shifts with a change of its
     * element, which re-indexes the element, so stored paths stay current.
     *
     * @type {Map<Element, { references: Object[], key: string }>}
     */
    this._entries = new Map();

    /**
     * Number of references, by name.
     *
     * @type {Map<string, number>}
     */
    this._counts = new Map();

    eventBus.on('import.done', () => this._reset(elementRegistry.getAll()));

    eventBus.on('diagram.clear', () => this._reset([]));

    eventBus.on('elements.changed', HIGH_PRIORITY, ({ elements }) => this._update(elements));
  }

  /**
   * Get the configuration references of an element, or of the whole diagram.
   *
   * Paths are snapshots of the current state, relative to the element's
   * business object. Read them again after `configurationReferences.changed`.
   *
   * @param {Element} [element]
   *
   * @return {ConfigurationReference[]}
   */
  get(element) {
    const entries = element
      ? [ [ element, this._entries.get(element) ] ]
      : this._entries.entries();

    const references = [];

    for (const [ element, entry ] of entries) {
      if (!entry) {
        continue;
      }

      for (const { name, path } of entry.references) {
        references.push({ element, name, path: [ ...path ] });
      }
    }

    return references;
  }

  _reset(elements) {
    const previousNames = new Set(this._counts.keys());

    this._entries.clear();
    this._counts.clear();

    elements.forEach(element => this._index(element));

    this._fire({
      added: [ ...this._counts.keys() ].filter(name => !previousNames.has(name)),
      removed: [ ...previousNames ].filter(name => !this._counts.has(name))
    });
  }

  _update(elements) {

    // whether names touched were referenced before the update
    const referencedBefore = new Map();

    const count = (references, delta) => {
      references.forEach(({ name }) => {
        const current = this._counts.get(name) || 0;

        if (!referencedBefore.has(name)) {
          referencedBefore.set(name, current > 0);
        }

        if (current + delta) {
          this._counts.set(name, current + delta);
        } else {
          this._counts.delete(name);
        }
      });
    };

    let changed = false;

    for (const element of new Set(elements)) {
      const previous = this._entries.get(element);

      const references = this._elementRegistry.get(element.id) === element
        ? findReferences(element)
        : [];

      const key = toKey(references);

      if ((previous ? previous.key : '') === key) {

        // keep the current nodes, they may have been replaced by equal ones
        if (previous) {
          previous.references = references;
        }

        continue;
      }

      changed = true;

      if (previous) {
        count(previous.references, -1);

        this._entries.delete(element);
      }

      if (references.length) {
        count(references, 1);

        this._entries.set(element, { references, key });
      }
    }

    if (!changed) {
      return;
    }

    const touched = [ ...referencedBefore.entries() ];

    this._fire({
      added: touched.filter(([ name, before ]) => !before && this._counts.has(name)).map(([ name ]) => name),
      removed: touched.filter(([ name, before ]) => before && !this._counts.has(name)).map(([ name ]) => name)
    });
  }

  _index(element) {
    const references = findReferences(element);

    if (!references.length) {
      return;
    }

    this._entries.set(element, { references, key: toKey(references) });

    references.forEach(({ name }) => {
      this._counts.set(name, (this._counts.get(name) || 0) + 1);
    });
  }

  /**
   * @param {ConfigurationReferencesChangedEvent} event
   */
  _fire(event) {
    this._eventBus.fire('configurationReferences.changed', event);
  }
}

ConfigurationReferences.$inject = [
  'eventBus',
  'elementRegistry'
];


// helpers //////////////////

/**
 * Containers of configuration references, by type.
 */
const CONTAINERS = [
  { type: 'zeebe:IoMapping', property: 'inputParameters', attribute: 'source' },
  { type: 'zeebe:Properties', property: 'properties', attribute: 'value' }
];

/**
 * Walk the nodes that may hold configuration references, top-down from the
 * business object, so paths do not depend on `$parent` links.
 *
 * @param {Element} element
 * @param { (node: Object, attribute: string, path: (string|number)[]) => void } fn
 */
function walkNodes(element, fn) {

  // labels share the business object of their target
  if (element.labelTarget) {
    return;
  }

  const extensionElements = getBusinessObject(element)?.get('extensionElements');

  if (!extensionElements) {
    return;
  }

  extensionElements.get('values').forEach((extension, i) => {
    const container = CONTAINERS.find(({ type }) => is(extension, type));

    if (!container) {
      return;
    }

    const { property, attribute } = container;

    extension.get(property).forEach((node, j) => {
      fn(node, attribute, [ 'extensionElements', 'values', i, property, j ]);
    });
  });
}

/**
 * Find the configuration references stored on an element, as the moddle
 * node and attribute holding them, with their current path.
 *
 * @param {Element} element
 *
 * @return { { name: string, node: Object, attribute: string, path: (string|number)[] }[] }
 */
function findReferences(element) {
  const references = [];

  walkNodes(element, (node, attribute, path) => {
    const name = getConfigurationName(node.get(attribute));

    if (name) {
      references.push({ name, node, attribute, path: [ ...path, attribute ] });
    }
  });

  return references;
}

/**
 * Identify references by their names and paths.
 */
function toKey(references) {
  return references.map(({ name, path }) => `${ name }:${ path }`).join('\n');
}
