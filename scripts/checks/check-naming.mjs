#!/usr/bin/env node
/*
 * check-naming.mjs — static file-name convention check.
 *
 * Every tracked script, stylesheet and data file is kebab-case: lowercase words
 * joined by single hyphens. HTML, markdown, images and fonts keep their own
 * conventions and are out of scope.
 *
 *   node scripts/checks/check-naming.mjs [--json]
 *
 * Exit codes: 0 every name follows the convention · 1 a name does not · 2 usage
 */

import { spawnSync } from 'node:child_process';
import { basename, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SCOPED = new Set(['.js', '.mjs', '.css', '.json']);
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EXEMPT = new Set([]);

const flags = { json: process.argv.includes('--json') };
const result = spawnSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' });
if (result.status !== 0) {
    console.error('check-naming: git ls-files failed: ' + String(result.stderr || '').trim());
    process.exit(2);
}

const findings = [];
for (const file of result.stdout.split('\n').filter(Boolean)) {
    if (!SCOPED.has(extname(file))) continue;
    const name = basename(file);
    if (EXEMPT.has(name)) continue;
    const stem = name.slice(0, -extname(file).length);
    if (!KEBAB.test(stem)) findings.push({ file, rule: 'kebab-case', message: '"' + name + '" is not kebab-case' });
}

if (flags.json) {
    console.log(JSON.stringify({ check: 'naming', findings }, null, 2));
} else {
    for (const finding of findings) console.log(finding.file + ': ' + finding.rule + ': ' + finding.message);
    console.log(findings.length === 0 ? 'naming: clean' : 'naming: ' + findings.length + ' finding(s)');
}
process.exit(findings.length === 0 ? 0 : 1);
