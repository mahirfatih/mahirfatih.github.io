/* ==========================================================================
   dom.mjs — enough of a browser to run the real js/ files under node.
   The point is to exercise i18n.js, fonts.js and terminal.js as shipped, not a
   copy of their logic: the markup is parsed from the actual HTML, then vm runs
   the actual source against it.
   ========================================================================== */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

function element(tag, attributes) {
    const attrs = Object.assign({}, attributes || {});
    const listeners = Object.create(null);

    const node = {
        tagName: String(tag || 'div').toUpperCase(),
        attributes: attrs,
        dataset: {},
        innerHTML: '',
        textContent: '',
        style: {
            setProperty: function () {},
            removeProperty: function () {}
        },
        classList: {
            add: function () {},
            remove: function () {},
            toggle: function () {},
            contains: function () { return false; }
        },
        setAttribute: function (key, value) { attrs[String(key)] = String(value); },
        getAttribute: function (key) {
            const name = String(key);
            return Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null;
        },
        hasAttribute: function (key) {
            return Object.prototype.hasOwnProperty.call(attrs, String(key));
        },
        removeAttribute: function (key) { delete attrs[String(key)]; },
        addEventListener: function (type, handler) {
            (listeners[type] = listeners[type] || []).push(handler);
        },
        removeEventListener: function () {},
        dispatch: function (type, event) {
            (listeners[type] || []).forEach(function (handler) { handler(event || { type: type }); });
        },
        /* a click a test can make, so button wiring is exercised, not assumed */
        click: function () { node.dispatch('click', { type: 'click' }); },
        appendChild: function (child) { return child; },
        insertBefore: function (child) { return child; },
        querySelector: function () { return null; },
        querySelectorAll: function () { return []; },
        get firstChild() { return null; }
    };

    Object.keys(attrs).forEach(function (key) {
        if (key.indexOf('data-') !== 0) return;
        const camel = key.slice(5).replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); });
        node.dataset[camel] = attrs[key];
    });

    return node;
}

/* Parse the tags of a real page. Attributes are all this stub needs; text is
   checked separately, straight from the source string. */
export function parseMarkup(html) {
    const nodes = [];
    const byId = new Map();
    const pattern = /<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^<>]*?)?)\/?>/g;
    let match;

    while ((match = pattern.exec(html)) !== null) {
        const tag = match[1].toLowerCase();
        const raw = match[2] || '';
        const attributes = {};
        const attribute = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
        let pair;
        while ((pair = attribute.exec(raw)) !== null) {
            const name = pair[1].toLowerCase();
            const value = pair[2] !== undefined ? pair[2]
                : pair[3] !== undefined ? pair[3]
                : pair[4] !== undefined ? pair[4] : '';
            attributes[name] = value;
        }
        const node = element(tag, attributes);
        nodes.push(node);
        if (attributes.id && !byId.has(attributes.id)) byId.set(attributes.id, node);
    }

    return { nodes: nodes, byId: byId };
}

/* Prefix and suffix attribute selectors are how the real scripts find the
   design-prefixed controls ([id$="-theme-btn"]); handle them and a tag filter. */
function matchesAttribute(node, selector) {
    const attribute = selector.match(/^\[([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:([~^$*|]?=)(["']?)([^"'\]]*)\3)?\]$/);
    if (!attribute) return null;
    const name = attribute[1];
    if (!node.hasAttribute(name)) return false;
    if (attribute[2] === undefined) return true;
    const value = String(node.getAttribute(name));
    const expected = attribute[4];
    if (attribute[2] === '=') return value === expected;
    if (attribute[2] === '$=') return value.slice(-expected.length) === expected;
    if (attribute[2] === '^=') return value.slice(0, expected.length) === expected;
    if (attribute[2] === '*=') return value.indexOf(expected) !== -1;
    return false;
}

function matches(node, selector) {
    const trimmed = String(selector).trim();
    const scoped = trimmed.match(/^([a-zA-Z][a-zA-Z0-9-]*)(.*)$/);
    if (scoped && scoped[2]) {
        if (node.tagName !== scoped[1].toUpperCase()) return false;
        return matchesAttribute(node, scoped[2]) === true;
    }
    const attribute = matchesAttribute(node, trimmed);
    if (attribute !== null) return attribute;
    const id = trimmed.match(/^#([A-Za-z0-9_-]+)$/);
    if (id) return node.getAttribute('id') === id[1];
    const tag = trimmed.match(/^([a-zA-Z][a-zA-Z0-9-]*)$/);
    if (tag) return node.tagName === tag[1].toUpperCase();
    const classes = trimmed.match(/^\.([A-Za-z0-9_-]+)$/);
    if (classes) {
        const value = node.getAttribute('class');
        return value !== null && (' ' + value + ' ').indexOf(' ' + classes[1] + ' ') !== -1;
    }
    return false;
}

export function createDocument(html, options = {}) {
    const parsed = parseMarkup(html);
    const lang = options.lang || 'tr';
    const extraIds = options.ids || [];
    const nodes = parsed.nodes;

    const documentElement = element('html');
    const htmlMatch = html.match(/<html([^>]*)>/i);
    if (htmlMatch) {
        const pair = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*"([^"]*)")?/g;
        let match;
        while ((match = pair.exec(htmlMatch[1])) !== null) {
            documentElement.setAttribute(match[1].toLowerCase(), match[2] !== undefined ? match[2] : '');
        }
    }
    if (!documentElement.getAttribute('data-lang')) documentElement.setAttribute('data-lang', lang);

    const bodyMatch = html.match(/<body([^>]*)>/i);
    const body = element('body');
    if (bodyMatch) {
        const attrs = {};
        const pair = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*"([^"]*)")?/g;
        let match;
        while ((match = pair.exec(bodyMatch[1])) !== null) {
            attrs[match[1].toLowerCase()] = match[2] !== undefined ? match[2] : '';
        }
        body.attributes = attrs;
        body.getAttribute = function (key) {
            const name = String(key);
            return Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null;
        };
        body.setAttribute = function (key, value) { attrs[String(key)] = String(value); };
    }

    /* nodes the pages create at runtime, so getElementById always has a target */
    const virtual = new Map();
    extraIds.forEach(function (id) {
        if (!parsed.byId.has(id)) {
            const node = element('div', { id: id });
            virtual.set(id, node);
            parsed.byId.set(id, node);
            nodes.push(node);
        }
    });

    const document = {
        documentElement: documentElement,
        body: body,
        readyState: 'complete',
        activeElement: null,
        fonts: {
            load: function () { return Promise.resolve([]); },
            ready: Promise.resolve()
        },
        getElementById: function (id) {
            if (parsed.byId.has(id)) return parsed.byId.get(id);
            if (virtual.has(id)) return virtual.get(id);
            return null;
        },
        querySelectorAll: function (selector) {
            return nodes.filter(function (node) { return matches(node, selector); });
        },
        querySelector: function (selector) {
            const found = document.querySelectorAll(selector);
            return found.length ? found[0] : null;
        },
        createElement: function (tag) { return element(tag); },
        addEventListener: function () {},
        removeEventListener: function () {}
    };

    return { document: document, byId: parsed.byId, nodes: nodes };
}

export async function loadPage(root, options) {
    const page = options.page || 'index.html';
    const html = readFileSync(join(root, page), 'utf8');
    const scripts = options.scripts || [];
    const lang = options.lang || 'tr';
    const built = createDocument(html, { lang: lang, ids: options.ids || [] });
    const store = new Map(Object.entries(options.storage || {}));
    const requests = [];

    const sandbox = {
        console: console,
        document: built.document,
        location: { href: 'http://localhost/' + (page === 'index.html' ? '' : page) },
        navigator: { language: lang },
        innerHeight: 900,
        innerWidth: 1440,
        devicePixelRatio: 1,
        setTimeout: setTimeout,
        clearTimeout: clearTimeout,
        setInterval: setInterval,
        clearInterval: clearInterval,
        queueMicrotask: queueMicrotask,
        requestAnimationFrame: function () { return 0; },
        cancelAnimationFrame: function () {},
        addEventListener: function () {},
        removeEventListener: function () {},
        matchMedia: function (query) {
            return { matches: false, media: query, addEventListener: function () {}, addListener: function () {} };
        },
        localStorage: {
            getItem: function (key) { return store.has(key) ? store.get(key) : null; },
            setItem: function (key, value) { store.set(key, String(value)); },
            removeItem: function (key) { store.delete(key); }
        },
        fetch: async function (url) {
            const name = String(url).replace(/^\/content\//, '').replace(/\.json$/, '');
            requests.push(name);
            const body = JSON.parse(readFileSync(join(root, 'content', name + '.json'), 'utf8'));
            return {
                ok: true,
                status: 200,
                json: async function () { return body; },
                text: async function () { return JSON.stringify(body); }
            };
        }
    };

    /* window === globalThis, the way a browser has it: a script that writes
       window.Site must be visible as the bare global Site to the next script. */
    sandbox.window = sandbox;
    if (options.site) sandbox.Site = options.site;

    const context = vm.createContext(sandbox);
    for (const script of scripts) {
        vm.runInContext(readFileSync(join(root, script), 'utf8'), context, { filename: script });
    }

    return {
        site: sandbox.Site,
        nodes: built.byId,
        document: built.document,
        sandbox: sandbox,
        store: store,
        requests: requests
    };
}

export function tick() {
    return new Promise(function (resolve) { setImmediate(resolve); });
}

/* Run a page's own scripts with no content behind them, for the unit suite:
   the caller supplies the Site object and the data it wants to see rendered. */
export async function runScripts(root, scripts, options = {}) {
    const built = createDocument(options.html || '<html data-lang="tr"><body data-sections=""></body></html>', {
        lang: options.lang || 'tr',
        ids: options.ids || []
    });
    const sandbox = Object.assign({
        console: console,
        document: built.document,
        innerHeight: 900,
        innerWidth: 1440,
        requestAnimationFrame: function () { return 0; },
        cancelAnimationFrame: function () {},
        addEventListener: function () {},
        removeEventListener: function () {},
        matchMedia: function () { return { matches: false, addEventListener: function () {} }; },
        localStorage: {
            getItem: function () { return null; },
            setItem: function () {},
            removeItem: function () {}
        },
        fetch: async function () { throw new Error('no network in unit tests'); }
    }, options.sandbox || {});

    if (typeof options.decorate === 'function') options.decorate(sandbox);
    sandbox.window = sandbox;
    const context = vm.createContext(sandbox);
    for (const script of scripts) {
        vm.runInContext(readFileSync(join(root, script), 'utf8'), context, { filename: script });
    }
    return { sandbox: sandbox, document: built.document, nodes: built.byId };
}
