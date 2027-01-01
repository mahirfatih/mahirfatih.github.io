/* ==========================================================================
   cross — curl-style HTTP checks and every real browser on this machine.

   Two things a visitor-facing check needs beyond the e2e Chrome journey:
   a raw HTTP pass (status, content-type, meta, robots/sitemap for every page
   and asset) and the same rendering asserted in every engine and browser that is installed
   (Chrome, Brave, Chromium, Opera, Firefox, WebKit). A browser that is not on disk is reported as a
   warning, not a failure — the suite still proves whatever is available.
   ========================================================================== */

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { startServer } from '../server.mjs';
import { resolvePlaywright } from '../browser.mjs';

export const id = 'cross';

/* When LIVE_SITE is set (e.g. LIVE_SITE=https://mahirfatih.com), the HTTP half
   also runs against the deployed site. Off by default: the repository tests
   must not depend on the network. */
const LIVE = process.env.LIVE_SITE && process.env.LIVE_SITE.length > 0 ? process.env.LIVE_SITE : null;
export const title = 'curl-style HTTP checks and cross-browser rendering';
export const scope = 'http + several browsers';

const PAGES = ['/', '/index.html', '/404.html', '/blueprint.html', '/editorial.html'];
const ASSETS = [
    '/css/base.css', '/css/terminal.css', '/css/blueprint.css', '/css/editorial.css',
    '/css/spa.css', '/css/404.css',
    '/js/boot.js', '/js/i18n.js', '/js/fonts.js', '/js/terminal.js', '/js/blueprint.js',
    '/js/editorial.js', '/js/spa.js', '/js/404.js',
    '/js/redirect-blueprint.js', '/js/redirect-editorial.js',
    '/content/profile.json', '/content/terminal.json', '/content/blueprint.json',
    '/content/editorial.json', '/content/formula.json', '/content/manifesto.json',
    '/content/contact.json', '/content/ui.json',
    '/robots.txt', '/sitemap.xml', '/CNAME', '/.nojekyll'
];

/* Every engine Playwright can drive. Chromium-family browsers are launched
   from the installed app; Firefox and WebKit use Playwright's own builds (the
   system Firefox DEV and Safari cannot be driven over CDP). A missing browser
   is a warning, not a failure — the suite proves whatever is available. */
const BROWSERS = [
    { name: 'Google Chrome', engine: 'chromium', executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' },
    { name: 'Brave', engine: 'chromium', executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser' },
    { name: 'Chromium', engine: 'chromium', executablePath: '/Applications/Chromium.app/Contents/MacOS/Chromium' },
    { name: 'Opera', engine: 'chromium', executablePath: '/Applications/Opera.app/Contents/MacOS/Opera' },
    { name: 'Firefox', engine: 'firefox', executablePath: null },
    { name: 'WebKit (Safari engine)', engine: 'webkit', executablePath: null }
];

function drain(report) {
    const snapshot = { console: report.console.slice(), errors: report.errors.slice(), failed: report.failed.slice() };
    report.console.length = 0; report.errors.length = 0; report.failed.length = 0;
    return snapshot;
}

function watch(page) {
    const report = { console: [], errors: [], failed: [] };
    page.on('console', function (message) {
        if (message.type() === 'error') report.console.push(message.text());
    });
    page.on('pageerror', function (error) {
        report.errors.push(String(error && error.message ? error.message : error));
    });
    page.on('requestfailed', function (request) {
        const text = request.failure() ? request.failure().errorText : 'failed';
        if (text.indexOf('ERR_ABORTED') !== -1) return;
        report.failed.push(request.url() + ' — ' + text);
    });
    return report;
}

async function httpChecks(t, base, label) {
    for (const path of PAGES) {
        const response = await fetch(base + path);
        const type = response.headers.get('content-type') || '';
        t.equal(response.status, 200, (label || '') + 'curl ' + path + ' answers 200');
        t.includes(type, 'text/html', (label || '') + 'curl ' + path + ' is served as text/html');
        await response.arrayBuffer().catch(function () {});
    }

    for (const path of ASSETS) {
        const response = await fetch(base + path);
        t.equal(response.status, 200, (label || '') + 'curl ' + path + ' answers 200');
        await response.arrayBuffer().catch(function () {});
    }

    for (const name of ['profile', 'terminal', 'blueprint', 'editorial', 'formula', 'manifesto', 'contact', 'ui']) {
        const response = await fetch(base + '/content/' + name + '.json');
        const body = await response.text();
        let parsed = null;
        try { parsed = JSON.parse(body); } catch (error) { parsed = null; }
        t.ok(parsed !== null, (label || '') + 'curl /content/' + name + '.json parses');
        if (parsed) {
            t.ok(parsed.tr !== undefined && parsed.en !== undefined, name + '.json carries tr and en');
        }
    }

    const fonts = readdirSync(join(import.meta.dirname, '..', '..', '..', 'fonts'))
        .filter(function (f) { return f.slice(-6) === '.woff2'; });
    t.equal(fonts.length, 55, 'fonts/ holds the 55 woff2 files');
    for (const font of fonts) {
        const response = await fetch(base + '/fonts/' + font);
        t.equal(response.status, 200, (label || '') + 'curl /fonts/' + font + ' answers 200');
        await response.arrayBuffer().catch(function () {});
    }

    const index = await (await fetch(base + '/')).text();
    t.includes(index, 'property="og:image"', 'index has the og:image meta');
    t.includes(index, 'name="twitter:card"', 'index has the twitter card meta');
    t.includes(index, 'rel="canonical"', 'index has the canonical link');
    t.includes(index, 'application/ld+json', 'index has the JSON-LD block');
    t.includes(index, 'href="/css/base.css"', 'index links the base stylesheet');
    t.includes(index, 'src="/js/boot.js"', 'index loads boot.js');

    const robots = await (await fetch(base + '/robots.txt')).text();
    t.includes(robots, 'Sitemap:', 'robots.txt points at the sitemap');
    const sitemap = await (await fetch(base + '/sitemap.xml')).text();
    t.includes(sitemap, '<urlset', 'sitemap.xml is a urlset');
    t.includes(sitemap, 'https://mahirfatih.com/', 'sitemap.xml points at the live URL');
    const cname = await (await fetch(base + '/CNAME')).text();
    t.equal(cname.trim(), 'mahirfatih.com', 'CNAME names the custom domain');

    const missing = await fetch(base + '/this-page-does-not-exist');
    t.equal(missing.status, 404, (label || '') + 'curl an unknown path answers 404');
    await missing.arrayBuffer().catch(function () {});
}

export async function run(t, context) {
    const server = await startServer(context.root);
    try {
        await httpChecks(t, server.base, '');
        if (LIVE) await httpChecks(t, LIVE, '[live] ');

        const found = resolvePlaywright();
        if (!found.module) {
            t.warn('no Playwright: skipped the cross-browser half — ' + found.tried.join(', '));
            return;
        }
        const playwright = found.module;
        const profile = JSON.parse(await (await fetch(server.base + '/content/profile.json')).text());
        const revDate = profile.meta && profile.meta.rev;
        t.ok(typeof revDate === 'string' && revDate.length > 0, 'profile.meta.rev is present');

        const available = BROWSERS.filter(function (entry) {
            if (entry.executablePath) return existsSync(entry.executablePath);
            return true; // firefox/webkit: Playwright's own builds, launch decides
        });
        if (!available.length) {
            t.warn('no browser binary found; cross-browser half skipped');
            return;
        }

        let exercised = 0;
        for (const entry of available) {
            let browser = null;
            try {
                const engine = playwright[entry.engine];
                if (!engine) throw new Error('unknown engine ' + entry.engine);
                browser = await engine.launch(
                    entry.executablePath
                        ? { executablePath: entry.executablePath, timeout: 15000 }
                        : { timeout: 15000 }
                );
            } catch (error) {
                t.warn('could not launch ' + entry.name + ': ' + String(error.message).split('\n')[0]);
                continue;
            }
            exercised++;
            let page = null;
            try {
                const version = await browser.version();
                t.ok(version.length > 0, entry.name + ' launches (' + version + ')');

                page = await browser.newPage();
                const report = watch(page);
                await page.goto(server.base + '/', { waitUntil: 'load' });
                await page.waitForFunction(function () {
                    var panel = document.getElementById('panel-terminal');
                    return panel && panel.querySelectorAll('p').length > 0;
                }, null, { timeout: 8000 });

                const state = await page.evaluate(function () {
                    var rev = document.getElementById('terminal-manifesto-version');
                    return {
                        paragraphs: document.querySelectorAll('#terminal-manifesto p').length,
                        rev: rev ? rev.textContent : '',
                        tabs: document.querySelectorAll('[data-spa-tab]').length,
                        title: document.title
                    };
                });
                t.ok(state.paragraphs >= 6, entry.name + ': the manifesto renders (' + state.paragraphs + ' paragraphs)');
                t.includes(state.rev, revDate, entry.name + ': the revision date resolves');
                t.equal(state.tabs, 3, entry.name + ': the three design tabs are present');
                t.includes(state.title, 'Mahir Fatih', entry.name + ': the title is set');
                t.deepEqual(report.console, [], entry.name + ': no console errors');
                t.deepEqual(report.errors, [], entry.name + ': no uncaught exceptions');
                t.deepEqual(report.failed, [], entry.name + ': every request succeeded');

                report.console.length = 0; report.errors.length = 0; report.failed.length = 0;
                await page.goto(server.base + '/404.html', { waitUntil: 'load' });
                t.equal(await page.locator('h1').count(), 1, entry.name + ': 404 has one heading');
                let phase = drain(report);
                t.deepEqual(phase.console, [], entry.name + ' (404): no console errors');
                t.deepEqual(phase.errors, [], entry.name + ' (404): no uncaught exceptions');

                await page.goto(server.base + '/blueprint.html', { waitUntil: 'load' });
                t.ok(page.url().indexOf('#blueprint') !== -1, entry.name + ': blueprint.html redirects to the hash');

                await page.goto(server.base + '/editorial.html', { waitUntil: 'load' });
                t.ok(page.url().indexOf('#editorial') !== -1, entry.name + ': editorial.html redirects to the hash');

                /* back on the SPA: language, theme and the three design tabs */
                await page.goto(server.base + '/', { waitUntil: 'load' });
                await page.waitForFunction(function () {
                    var panel = document.getElementById('panel-terminal');
                    return panel && panel.querySelectorAll('p').length > 0;
                }, null, { timeout: 8000 });

                // the active tab may be blueprint/editorial (remembered tab): click the visible control
                await page.locator('[data-lang-btn="en"]:visible').first().click();
                await page.waitForTimeout(200);
                const en = await page.evaluate(function () {
                    var rev = document.getElementById('terminal-manifesto-version');
                    return { rev: rev ? rev.textContent : '', lang: document.documentElement.getAttribute('data-lang') };
                });
                t.equal(en.lang, 'en', entry.name + ': the language switch sets data-lang=en');
                t.includes(en.rev, 'last rev', entry.name + ': the rev label follows the language');

                await page.locator('[data-lang-btn="tr"]:visible').first().click();
                await page.waitForTimeout(200);
                t.equal(await page.evaluate(function () { return document.documentElement.getAttribute('data-lang'); }), 'tr', entry.name + ': the language switch returns to tr');

                const themeBefore = await page.getAttribute('html', 'data-theme');
                await page.locator('button[id$="-theme-btn"]:visible').first().click();
                await page.waitForTimeout(200);
                const themeAfter = await page.getAttribute('html', 'data-theme');
                t.ok(themeBefore !== themeAfter, entry.name + ': the theme button flips the theme');

                await page.locator('[data-spa-tab="blueprint"]').first().click();
                await page.waitForTimeout(200);
                t.equal(await page.evaluate(function () { return document.documentElement.getAttribute('data-tab'); }), 'blueprint', entry.name + ': the blueprint tab activates');
                await page.locator('[data-spa-tab="editorial"]').first().click();
                await page.waitForTimeout(200);
                t.equal(await page.evaluate(function () { return document.documentElement.getAttribute('data-tab'); }), 'editorial', entry.name + ': the editorial tab activates');

                phase = drain(report);
                t.deepEqual(phase.console, [], entry.name + ' (journeys): no console errors');
                t.deepEqual(phase.errors, [], entry.name + ' (journeys): no uncaught exceptions');
                t.deepEqual(phase.failed, [], entry.name + ' (journeys): every request succeeded');

            } finally {
                if (page) await page.close().catch(function () {});
                await browser.close().catch(function () {});
            }
        }
        t.ok(exercised >= 1, 'cross-browser: at least one browser was exercised');
    } finally {
        server.stop();
    }
}
