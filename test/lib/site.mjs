/* ==========================================================================
   site.mjs — the site's shape, read the same way the browser reads it.
   Every helper mirrors a rule the pages rely on: root-absolute asset paths,
   data-sections as the content manifest, data-i18n as the text contract.
   ========================================================================== */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const PAGES = ['index.html', 'blueprint.html', 'editorial.html', '404.html'];

/* The three designs now live as panels in one SPA; the old standalone pages
   are redirect stubs. Only index.html declares a data-sections list. */
export const CONTENT_PAGES = ['index.html'];
export const VIEWS = ['terminal', 'blueprint', 'editorial'];

export function read(root, relative) {
    return readFileSync(join(root, relative), 'utf8');
}

export function readJson(root, relative) {
    return JSON.parse(read(root, relative));
}

export function contentFiles(root) {
    return readdirSync(join(root, 'content'))
        .filter(function (file) { return file.slice(-5) === '.json'; })
        .sort();
}

export function cssFiles(root) {
    return readdirSync(join(root, 'css'))
        .filter(function (file) { return file.slice(-4) === '.css'; })
        .sort();
}

export function jsFiles(root) {
    return readdirSync(join(root, 'js'))
        .filter(function (file) { return file.slice(-3) === '.js'; })
        .sort();
}

/* href/src values that resolve on this origin and must exist as files. */
export function localAssets(html) {
    const found = new Set();
    const pattern = /\b(?:href|src)\s*=\s*"([^"]+)"/g;
    let match;
    while ((match = pattern.exec(html)) !== null) {
        const value = match[1].trim();
        if (value.charAt(0) !== '/' || value.charAt(1) === '/') continue;
        const clean = value.split('#')[0].split('?')[0];
        if (!clean) continue;
        found.add(clean);
    }
    return found;
}

/* url(/fonts/...) inside CSS. */
export function cssAssets(css) {
    const found = new Set();
    const pattern = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g;
    let match;
    while ((match = pattern.exec(css)) !== null) {
        const value = match[1].trim();
        if (value.charAt(0) === '/') found.add(value);
    }
    return found;
}

/* data-i18n, data-i18n-html and data-i18n-aria, in document order. */
export function i18nKeys(html) {
    const keys = [];
    const pattern = /data-i18n(-html|-aria)?="([^"]+)"/g;
    let match;
    while ((match = pattern.exec(html)) !== null) {
        keys.push({ kind: match[1] ? match[1].slice(1) : 'text', key: match[2] });
    }
    return keys;
}

export function dataSections(html) {
    const match = html.match(/data-sections="([^"]*)"/);
    if (!match) return null;
    return match[1].split(',').map(function (name) { return name.trim(); }).filter(Boolean);
}

/* One design panel out of the SPA markup, so per-design checks stay precise. */
export function panel(html, view) {
    var marker = 'id="panel-' + view + '"';
    var start = html.indexOf(marker);
    if (start === -1) return '';
    var next = html.indexOf('<div role="tabpanel"', start + marker.length);
    if (next === -1) next = html.indexOf('<script', start);
    return html.slice(start, next === -1 ? html.length : next);
}

/* Strict, no-fallback resolution: the string must exist in the asked language.
   i18n.js falls back to the other language, which would hide a missing TR or
   EN value — this is the check that notices. */
export function resolveStrict(data, key, lang) {
    const parts = key.split('.');
    const section = data[parts[0]];
    if (!section) return undefined;
    // the asked language first, then the language-neutral base (a value that
    // is the same in both languages lives there once and serves both)
    for (const branch of [section[lang], section.base]) {
        let node = branch;
        for (let i = 1; i < parts.length && node != null; i++) node = node[parts[i]];
        if (node !== undefined && node !== null) return node;
    }
    return undefined;
}

/* Every string leaf of a content section, with its path. */
export function stringLeaves(node, prefix, out) {
    const leaves = out || [];
    if (typeof node === 'string') {
        leaves.push({ path: prefix, value: node });
        return leaves;
    }
    if (Array.isArray(node)) {
        node.forEach(function (item, index) { stringLeaves(item, prefix + '.' + index, leaves); });
        return leaves;
    }
    if (node && typeof node === 'object') {
        Object.keys(node).forEach(function (key) { stringLeaves(node[key], prefix + '.' + key, leaves); });
    }
    return leaves;
}

/* Every key path in a section tree (arrays addressed by index). */
export function keyPaths(node, prefix, out) {
    const paths = out || [];
    if (Array.isArray(node)) {
        node.forEach(function (item, index) { keyPaths(item, prefix + '.' + index, paths); });
        return paths;
    }
    if (node && typeof node === 'object') {
        Object.keys(node).forEach(function (key) {
            keyPaths(node[key], prefix ? prefix + '.' + key : key, paths);
        });
        return paths;
    }
    paths.push(prefix);
    return paths;
}

export function stripTags(html) {
    return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

/* Tracked-file counts, so a README claim can be checked instead of trusted. */
export function lineCount(text) {
    return text === '' ? 0 : text.replace(/\n$/, '').split('\n').length;
}
