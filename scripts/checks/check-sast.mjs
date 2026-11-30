#!/usr/bin/env node
/*
 * check-sast.mjs — static application security test for the shipping sources.
 *
 * A fast, build-free scan of what a commit can add without a browser noticing:
 *
 *   1. secret          a key, token or password left as a literal;
 *   2. dynamic-code    eval(), new Function(), document.write(), string timers;
 *   3. blank-target    target="_blank" without rel="noopener";
 *   4. js-url          a javascript: URL in href or src;
 *   5. inline-handler  an on* attribute in HTML (CSP-hostile, hard to audit);
 *   6. third-party     a subresource loaded from another origin — this site
 *                      promises zero third-party requests.
 *
 * Scope: the shipped files only (HTML, js/, css/, content/). The test tree is
 * excluded on purpose: a test may hold a deliberate attack string.
 *
 * A line that is a false positive ends with '// sast:allow: <reason>' (or the
 * HTML comment form); the reason is mandatory.
 *
 *   node scripts/checks/check-sast.mjs [--json]
 *
 * Exit codes: 0 no findings · 1 a check failed · 2 usage or environment error
 */

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SCOPED = /\.(html|js|mjs|css|json)$/;
const EXCLUDED = [/^test\//, /^scripts\/checks\//, /^fonts\/LICENSES\.md$/];
const ALLOW = /sast:allow:\s*\S/;

const SECRET_NAME = /\b(api[_-]?key|client[_-]?secret|secret|token|auth[a-z]*token|password|passwd|credential|private[_-]?key|access[_-]?key|session[_-]?key)\b\s*[:=]\s*(['"])([^'"]{8,})\2/i;
const PLACEHOLDER = /^(your|my|the|example|sample|dummy|placeholder|changeme|change_me|test|fake|redacted|xxx+|todo|none|n\/a|null|unknown|mask)/i;

const TOKEN_SHAPES = [
    [/\bsk-[A-Za-z0-9]{16,}/, 'OpenAI-style key'],
    [/\bghp_[A-Za-z0-9]{20,}/, 'GitHub personal access token'],
    [/\bgithub_pat_[A-Za-z0-9_]{20,}/, 'GitHub fine-grained token'],
    [/\bAKIA[0-9A-Z]{16}\b/, 'AWS access key id'],
    [/\bAIza[0-9A-Za-z_-]{30,}/, 'Google API key'],
    [/\bxox[baprs]-[A-Za-z0-9-]{10,}/, 'Slack token'],
    [/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/, 'embedded private key']
];

const DYNAMIC = [
    [/\beval\s*\(/, 'eval()'],
    [/\bnew\s+Function\s*\(/, 'new Function()'],
    [/\bdocument\.write\s*\(/, 'document.write()'],
    [/\bsetTimeout\s*\(\s*['"]/, 'string argument to setTimeout()']
];

const INLINE_HANDLER = /\son(?:click|change|input|submit|load|error|mouseover|mouseout|keydown|keyup|focus|blur)\s*=/i;
const JS_URL = /(?:href|src)\s*=\s*['"]\s*javascript:/i;
const EXTERNAL_ELEMENT = /<(?:script|img|iframe|source|video|audio)\b[^>]*\bsrc\s*=\s*['"](?:https?:)?\/\//i;
const EXTERNAL_LINK = /<link\b[^>]*\brel\s*=\s*['"](?:stylesheet|icon|preload|prefetch|modulepreload|manifest|apple-touch-icon|mask-icon)\b[^>]*\bhref\s*=\s*['"](?:https?:)?\/\//i;
const EXTERNAL_CSS_URL = /url\(\s*['"]?(?:https?:)?\/\//i;
const BLANK_TARGET = /<a\b[^>]*\btarget\s*=\s*['"]_blank['"][^>]*>/gi;

const flags = { json: process.argv.includes('--json') };
const findings = [];

function trackedFiles() {
    const result = spawnSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' });
    if (result.status !== 0) {
        console.error('check-sast: git ls-files failed: ' + String(result.stderr || '').trim());
        process.exit(2);
    }
    return result.stdout.split('\n').filter(Boolean)
        .filter((file) => SCOPED.test(file))
        .filter((file) => !EXCLUDED.some((pattern) => pattern.test(file)));
}

function report(file, line, rule, message) {
    findings.push({ file, line, rule, message });
}

const files = trackedFiles();
for (const file of files) {
    const text = readFileSync(join(ROOT, file), 'utf8');
    const lines = text.split('\n');
    lines.forEach((raw, index) => {
        const line = index + 1;
        if (ALLOW.test(raw)) return;

        const secret = raw.match(SECRET_NAME);
        if (secret && !PLACEHOLDER.test(secret[3])) {
            report(file, line, 'secret', 'literal assigned to "' + secret[1] + '"');
        }
        for (const [pattern, name] of TOKEN_SHAPES) {
            if (pattern.test(raw)) report(file, line, 'secret', name);
        }
        for (const [pattern, name] of DYNAMIC) {
            if (pattern.test(raw)) report(file, line, 'dynamic-code', name);
        }
        if (/\.html$/.test(file) && INLINE_HANDLER.test(raw)) {
            report(file, line, 'inline-handler', 'inline event handler attribute');
        }
        if (JS_URL.test(raw)) {
            report(file, line, 'js-url', 'javascript: URL');
        }
        if (/\.html$/.test(file) && (EXTERNAL_ELEMENT.test(raw) || EXTERNAL_LINK.test(raw))) {
            report(file, line, 'third-party', 'subresource loaded from another origin');
        }
        if (/\.css$/.test(file) && EXTERNAL_CSS_URL.test(raw)) {
            report(file, line, 'third-party', 'CSS url() loaded from another origin');
        }
        if (/\.html$/.test(file)) {
            for (const anchor of raw.match(BLANK_TARGET) || []) {
                if (!/\brel\s*=\s*['"][^'"]*noopener/i.test(anchor)) {
                    report(file, line, 'blank-target', 'target="_blank" without rel="noopener"');
                }
            }
        }
    });
}

if (flags.json) {
    console.log(JSON.stringify({ check: 'sast', findings, files: files.length }, null, 2));
} else {
    for (const finding of findings) {
        console.log(finding.file + ':' + finding.line + ': ' + finding.rule + ': ' + finding.message);
    }
    console.log(findings.length === 0
        ? 'sast: clean (' + files.length + ' files)'
        : 'sast: ' + findings.length + ' finding(s)');
}
process.exit(findings.length === 0 ? 0 : 1);
