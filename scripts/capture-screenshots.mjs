#!/usr/bin/env node
/*
 * capture-screenshots.mjs — full-page screenshots of every design, both themes.
 *
 * Regenerates the local evidence set under 'screenshots/' (gitignored, never
 * committed). It drives the same Chrome the test suite uses, through the same
 * static server, so a screenshot and an e2e run see the same bytes.
 *
 *   node scripts/capture-screenshots.mjs
 *   node scripts/capture-screenshots.mjs --design editorial --theme dark
 *   node scripts/capture-screenshots.mjs --width 390 --height 844 --scale 2
 *
 * Flags:
 *   --out <dir>       output directory (default: screenshots/)
 *   --design <name>   terminal | blueprint | editorial | 404 | all (default: all)
 *   --theme <name>    light | dark | both (default: both)
 *   --lang <code>     tr | en (default: tr)
 *   --width <px>      viewport width (default: 1440)
 *   --height <px>     viewport height (default: 900)
 *   --scale <n>       device scale factor (default: 1)
 *   -h, --help        usage
 *
 * Exit codes: 0 every capture written · 1 a capture failed · 2 usage error
 */

import { mkdir, stat } from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from '../test/lib/browser.mjs';
import { startServer } from '../test/lib/server.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DESIGNS = ['terminal', 'blueprint', 'editorial', '404'];

function usage() {
    console.log([
        'usage: node scripts/capture-screenshots.mjs [options]',
        '',
        '  --out <dir>       output directory (default: screenshots/)',
        '  --design <name>   terminal | blueprint | editorial | 404 | all',
        '  --theme <name>    light | dark | both (default: both)',
        '  --lang <code>     tr | en (default: tr)',
        '  --width <px>      viewport width (default: 1440)',
        '  --height <px>     viewport height (default: 900)',
        '  --scale <n>       device scale factor (default: 1)',
        '  -h, --help        show this help'
    ].join('\n'));
}

function fail(message) {
    console.error('capture-screenshots: ' + message);
    process.exit(2);
}

const options = {
    out: join(ROOT, 'screenshots'),
    design: 'all',
    theme: 'both',
    lang: 'tr',
    width: 1440,
    height: 900,
    scale: 1
};

const argv = process.argv.slice(2);
for (let index = 0; index < argv.length; index++) {
    const flag = argv[index];
    const value = function () {
        const next = argv[++index];
        if (next === undefined) fail(flag + ' needs a value');
        return next;
    };
    if (flag === '-h' || flag === '--help') { usage(); process.exit(0); }
    if (flag === '--out') options.out = isAbsolute(value()) ? value() : resolve(ROOT, value());
    else if (flag === '--design') options.design = value();
    else if (flag === '--theme') options.theme = value();
    else if (flag === '--lang') options.lang = value();
    else if (flag === '--width') options.width = Number(value());
    else if (flag === '--height') options.height = Number(value());
    else if (flag === '--scale') options.scale = Number(value());
    else fail('unknown argument: ' + flag);
}

if (!DESIGNS.concat('all').includes(options.design)) fail('unknown design: ' + options.design);
if (!['light', 'dark', 'both'].includes(options.theme)) fail('unknown theme: ' + options.theme);
if (!['tr', 'en'].includes(options.lang)) fail('unknown language: ' + options.lang);
for (const key of ['width', 'height', 'scale']) {
    if (!Number.isFinite(options[key]) || options[key] <= 0) fail('--' + key + ' must be a positive number');
}

const designs = options.design === 'all' ? DESIGNS : [options.design];
const themes = options.theme === 'both' ? ['light', 'dark'] : [options.theme];

function fileName(design, theme) {
    if (design !== '404') return design + '-' + theme + '.png';
    return theme === 'dark' ? '404-dark.png' : '404.png';
}

async function settle(page) {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => new Promise((done) => {
        requestAnimationFrame(() => requestAnimationFrame(done));
    }));
}

const started = await launch();
if (!started.browser) {
    console.error('capture-screenshots: no browser engine: ' + started.reason);
    process.exit(1);
}
const browser = started.browser;
const server = await startServer(ROOT);
await mkdir(options.out, { recursive: true });

let failed = 0;
for (const theme of themes) {
    for (const design of designs) {
        const page = await browser.newPage({
            viewport: { width: options.width, height: options.height },
            deviceScaleFactor: options.scale,
            colorScheme: theme,
            reducedMotion: 'reduce'
        });
        await page.addInitScript((config) => {
            try {
                localStorage.setItem('lang', config.lang);
                localStorage.setItem('theme', config.theme);
                localStorage.setItem('activeTab', config.design);
            } catch (error) { /* private mode */ }
        }, { lang: options.lang, theme: theme, design: design });

        try {
            await page.goto(server.base + (design === '404' ? '/404.html' : '/#' + design), { waitUntil: 'load' });
            if (design !== '404') {
                await page.waitForFunction((name) => {
                    const panel = document.getElementById('panel-' + name);
                    return panel && panel.querySelectorAll('p').length > 0;
                }, design, { timeout: 8000 });
            }
            await settle(page);
            const file = join(options.out, fileName(design, theme));
            await page.screenshot({ path: file, fullPage: true });
            const size = await stat(file);
            console.log(JSON.stringify({
                file: file.slice(ROOT.length + 1),
                design: design,
                theme: theme,
                lang: options.lang,
                width: options.width,
                height: options.height,
                bytes: size.size
            }));
        } catch (error) {
            failed++;
            console.error('capture-screenshots: ' + design + '/' + theme + ' failed: ' + String(error.message || error));
        }
        await page.close();
    }
}

await browser.close();
server.stop();
process.exit(failed === 0 ? 0 : 1);
