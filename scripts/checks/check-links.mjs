#!/usr/bin/env node
/*
 * check-links.mjs — static documentation-drift check for the two READMEs.
 *
 * No browser, no network. Two checks over README.md and README.tr.md:
 *
 *   1. link-target   every relative link resolves to a tracked file;
 *   2. link-anchor   every #fragment resolves to a heading slug (markdown),
 *                    an id= or a data-spa-tab= (HTML).
 *
 * External URLs, mailto: and tel: are out of scope. Fenced code blocks are
 * skipped so a documented example is not read as a link.
 *
 *   node scripts/checks/check-links.mjs [--json]
 *
 * Exit codes: 0 no findings · 1 a link is broken · 2 usage or environment error
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DOCUMENTS = ['README.md', 'README.tr.md'];
const SKIP = /^(?:https?:|mailto:|tel:|data:|\/\/)/i;

const flags = { json: process.argv.includes('--json') };
const findings = [];

const FOLD = { 'ı': 'i', 'İ': 'i', 'ş': 's', 'Ş': 's', 'ğ': 'g', 'Ğ': 'g', 'ü': 'u', 'Ü': 'u', 'ö': 'o', 'Ö': 'o', 'ç': 'c', 'Ç': 'c', 'â': 'a', 'î': 'i', 'û': 'u' };

function slug(text) {
    return text.trim().toLowerCase()
        .replace(/<[^>]+>/g, '')
        .replace(/[ıİşŞğĞüÜöÖçÇâîû]/g, (letter) => FOLD[letter] || letter)
        .replace(/[^a-z0-9\s_-]/g, '')
        .trim()
        .replace(/\s+/g, '-');
}

function markdownTargets(markdown) {
    const targets = new Set();
    for (const match of markdown.matchAll(/<a\s+id\s*=\s*"([^"]+)"/g)) targets.add(match[1]);
    const seen = new Map();
    let fenced = false;
    for (const line of markdown.split('\n')) {
        if (/^\s*```/.test(line)) { fenced = !fenced; continue; }
        if (fenced) continue;
        const heading = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
        if (!heading) continue;
        const base = slug(heading[1]);
        const count = seen.get(base) || 0;
        seen.set(base, count + 1);
        targets.add(count === 0 ? base : base + '-' + count);
    }
    return targets;
}

function htmlTargets(html) {
    const targets = new Set();
    for (const match of html.matchAll(/\bid\s*=\s*"([^"]+)"/g)) targets.add(match[1]);
    for (const match of html.matchAll(/\bdata-spa-tab\s*=\s*"([^"]+)"/g)) targets.add(match[1]);
    return targets;
}

function anchorsFor(file) {
    const full = join(ROOT, file);
    if (!existsSync(full)) return null;
    const text = readFileSync(full, 'utf8');
    if (/\.md$/.test(file)) return markdownTargets(text);
    if (/\.html$/.test(file)) return htmlTargets(text);
    return new Set();
}

for (const document of DOCUMENTS) {
    const full = join(ROOT, document);
    if (!existsSync(full)) {
        findings.push({ file: document, line: 0, rule: 'link-target', message: 'document is missing' });
        continue;
    }
    const lines = readFileSync(full, 'utf8').split('\n');
    let fenced = false;
    lines.forEach((line, index) => {
        if (/^\s*```/.test(line)) { fenced = !fenced; return; }
        if (fenced) return;
        for (const match of line.matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
            const raw = match[1];
            if (SKIP.test(raw)) continue;
            const hash = raw.indexOf('#');
            const path = (hash === -1 ? raw : raw.slice(0, hash)).replace(/^\.\//, '');
            const fragment = hash === -1 ? '' : decodeURIComponent(raw.slice(hash + 1));
            const target = path === '' ? document : path;
            const resolved = join(dirname(document), target);
            if (!existsSync(join(ROOT, resolved))) {
                findings.push({ file: document, line: index + 1, rule: 'link-target', message: raw + ' does not exist' });
                continue;
            }
            if (fragment) {
                const anchors = anchorsFor(resolved);
                if (anchors && !anchors.has(fragment)) {
                    findings.push({ file: document, line: index + 1, rule: 'link-anchor', message: raw + ' has no #' + fragment });
                }
            }
        }
    });
}

if (flags.json) {
    console.log(JSON.stringify({ check: 'links', findings, documents: DOCUMENTS.length }, null, 2));
} else {
    for (const finding of findings) {
        console.log(finding.file + ':' + finding.line + ': ' + finding.rule + ': ' + finding.message);
    }
    console.log(findings.length === 0
        ? 'links: clean (' + DOCUMENTS.length + ' documents)'
        : 'links: ' + findings.length + ' finding(s)');
}
process.exit(findings.length === 0 ? 0 : 1);
