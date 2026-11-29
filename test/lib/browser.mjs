/* ==========================================================================
   browser.mjs — the real engine, when there is one.
   Playwright is installed globally (npm i -g playwright) and drives the Chrome
   that is already on the machine via channel:'chrome', so no browser download
   is needed and the tests run in the same engine visitors use. The bundled
   chromium is used when it happens to be installed.
   ========================================================================== */

import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function candidateRoots() {
    const roots = [];
    if (process.env.PLAYWRIGHT_ROOT) roots.push(process.env.PLAYWRIGHT_ROOT);
    roots.push(join(process.cwd(), 'node_modules'));
    roots.push(join(import.meta.dirname, '..', '..', 'node_modules'));
    try {
        const globalRoot = execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim();
        if (globalRoot) roots.push(globalRoot);
    } catch (error) { /* npm not available: the fixed paths below still apply */ }
    roots.push('/opt/homebrew/lib/node_modules');
    roots.push('/usr/local/lib/node_modules');
    return roots.filter(Boolean);
}

export function resolvePlaywright() {
    const tried = [];
    for (const root of candidateRoots()) {
        tried.push(root);
        try {
            const require = createRequire(join(root, 'noop.js'));
            const playwright = require('playwright');
            if (playwright && playwright.chromium) {
                return { module: playwright, root: root, tried: tried };
            }
        } catch (error) { /* keep looking */ }
    }
    return { module: null, root: null, tried: tried };
}

const CHANNELS = [
    { channel: 'chrome', label: 'Google Chrome (channel)' },
    { channel: null, label: 'bundled chromium' }
];

export async function launch() {
    const found = resolvePlaywright();
    if (!found.module) {
        return { browser: null, reason: 'playwright not found; tried ' + found.tried.join(', ') };
    }

    const attempts = [];
    for (const option of CHANNELS) {
        try {
            const browser = await found.module.chromium.launch(
                option.channel ? { channel: option.channel } : {}
            );
            return {
                browser: browser,
                engine: option.label + ' · ' + browser.version(),
                playwrightRoot: found.root
            };
        } catch (error) {
            attempts.push(option.label + ': ' + String(error.message).split('\n')[0]);
        }
    }
    return { browser: null, reason: attempts.join(' | ') };
}

/* The same font list the page ships, read from source so the test cannot drift. */
export function fontIds() {
    const source = readFileSync(join(import.meta.dirname, '..', '..', 'js', 'fonts.js'), 'utf8');
    const ids = [];
    const pattern = /\{ id: '([a-z0-9]+)'/g;
    let match;
    while ((match = pattern.exec(source)) !== null) ids.push(match[1]);
    return ids;
}

export function chromeBinary() {
    const candidates = [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Chromium.app/Contents/MacOS/Chromium'
    ];
    return candidates.find(function (path) { return existsSync(path); }) || null;
}
