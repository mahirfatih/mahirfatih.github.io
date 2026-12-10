/* ==========================================================================
   e2e — a real browser against the real server.
   Playwright drives the Chrome that is already installed (channel:'chrome'),
   so this runs in the engine visitors use, with no browser download.
   Everything here is a journey a person can repeat by hand.

   The three designs are tabs in one page, so journeys switch with the tablist
   and address views by hash instead of navigating to separate documents.
   ========================================================================== */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, fontIds } from '../browser.mjs';
import { startServer } from '../server.mjs';
import { readJson } from '../site.mjs';

export const id = 'e2e';
export const title = 'real browser journeys, console and network clean';
export const scope = 'end to end';

/* Device viewports and CSS breakpoint edges — documented in test/RESPONSIVE.md.
   Height matters in landscape, where the short-viewport rules kick in. */
const MOBILE_PORTRAIT = [
    ['320x568 · small iPhone / Android', 320, 568],
    ['360x640 · Android', 360, 640],
    ['360x800 · Android tall', 360, 800],
    ['375x667 · iPhone SE / 8', 375, 667],
    ['390x844 · iPhone 12–14', 390, 844],
    ['393x852 · iPhone 15', 393, 852],
    ['412x915 · Pixel', 412, 915],
    ['414x896 · iPhone XR / 11', 414, 896],
    ['430x932 · iPhone Pro Max', 430, 932]
];
const MOBILE_LANDSCAPE = [
    ['568x320 · small phone landscape', 568, 320],
    ['667x375 · iPhone 8 landscape', 667, 375],
    ['844x390 · iPhone 12 landscape', 844, 390],
    ['852x393 · iPhone 15 landscape', 852, 393],
    ['896x414 · iPhone XR landscape', 896, 414],
    ['932x430 · Pro Max landscape', 932, 430]
];
const TABLETS = [
    ['600x960 · small tablet', 600, 960],
    ['768x1024 · iPad portrait', 768, 1024],
    ['820x1180 · iPad Air', 820, 1180],
    ['1024x768 · iPad landscape', 1024, 768],
    ['1180x820 · iPad Air landscape', 1180, 820],
    ['1366x1024 · iPad Pro portrait', 1366, 1024]
];
const DESKTOPS = [
    ['1280x720 · HD', 1280, 720],
    ['1366x768 · laptop', 1366, 768],
    ['1440x900 · MacBook', 1440, 900],
    ['1536x864 · laptop', 1536, 864],
    ['1600x900 · HD+', 1600, 900],
    ['1920x1080 · Full HD', 1920, 1080],
    ['2560x1440 · QHD', 2560, 1440],
    ['3440x1440 · ultrawide', 3440, 1440],
    ['3840x2160 · 4K', 3840, 2160]
];
const BREAKPOINTS = [280, 399, 400, 401, 419, 420, 421, 479, 480, 481, 599, 600, 601,
    619, 620, 621, 759, 760, 761, 819, 820, 821, 899, 900, 901].map(function (w) {
    return [w + 'x900 · breakpoint edge', w, 900];
});
const VIEWPORTS = [].concat(MOBILE_PORTRAIT, MOBILE_LANDSCAPE, TABLETS, DESKTOPS, BREAKPOINTS);

function watch(page) {
    const report = { console: [], errors: [], failed: [], external: [], bad: [] };

    page.on('console', function (message) {
        if (message.type() === 'error') report.console.push(message.text());
    });
    page.on('pageerror', function (error) {
        report.errors.push(String(error && error.message ? error.message : error));
    });
    page.on('requestfailed', function (request) {
        const error = request.failure() ? request.failure().errorText : 'failed';
        /* A font switch or a navigation cancels the in-flight face. That is a
           deliberate abort, not a broken resource. */
        if (error.indexOf('ERR_ABORTED') !== -1) return;
        report.failed.push(request.url() + ' — ' + error);
    });
    page.on('response', function (response) {
        if (response.status() >= 400) report.bad.push(response.status() + ' ' + response.url());
    });
    page.on('request', function (request) {
        const url = request.url();
        if (url.indexOf('data:') === 0 || url.indexOf('blob:') === 0) return;
        const host = new URL(url).hostname;
        if (host !== '127.0.0.1' && host !== 'localhost') report.external.push(url);
    });

    return report;
}

function clean(t, report, label) {
    t.deepEqual(report.console, [], label + ': no console errors');
    t.deepEqual(report.errors, [], label + ': no uncaught exceptions');
    t.deepEqual(report.failed, [], label + ': every request succeeded');
    t.deepEqual(report.bad, [], label + ': no 4xx/5xx response');
    t.deepEqual(report.external, [], label + ': no third-party request');
}

async function waitForManifesto(page, design) {
    const view = design || 'terminal';
    await page.waitForFunction(function (name) {
        var panel = document.getElementById('panel-' + name);
        return panel && panel.querySelectorAll('p').length > 0;
    }, view, { timeout: 5000 });
}

export async function run(t, context) {
    const started = await launch();
    if (!started.browser) {
        t.skip('no browser engine: ' + started.reason);
        return;
    }
    const browser = started.browser;
    const server = await startServer(context.root);
    const formula = readJson(context.root, 'content/formula.json');
    const fonts = fontIds();

    try {
        /* ================= terminal, first visit ================= */
        {
            const page = await browser.newPage();
            const report = watch(page);
            await page.goto(server.base + '/', { waitUntil: 'load' });
            await waitForManifesto(page, 'terminal');

            const paragraphs = await page.locator('#terminal-manifesto p').count();
            t.ok(paragraphs >= 6, 'terminal: the manifesto renders ' + paragraphs + ' paragraphs');
            t.ok(await page.locator('#panel-terminal .formula-block').count() === 1,
                'terminal: the formula block appears once');
            t.equal((await page.locator('#panel-terminal .formula-block .formula').first().innerText()).trim(),
                formula.tr.simple, 'terminal: the formula text matches content/formula.json');
            t.equal((await page.locator('#panel-terminal .formula-block .tag-closed').first().innerText()).trim(),
                formula.tr.tagClosed, 'terminal: the closed tag matches content/formula.json');
            t.equal(await page.locator('#panel-terminal .formula-legend span').count(), 2,
                'terminal: the legend stays at two rows');
            t.ok(await page.locator('#terminal-system-logs div').count() >= 8, 'terminal: the boot log is printed');

            /* the global skip link is the first thing Tab reaches */
            await page.keyboard.press('Tab');
            const focused = await page.evaluate(function () {
                const el = document.activeElement;
                return { className: el ? el.className : '', href: el ? el.getAttribute('href') : '' };
            });
            t.includes(focused.className, 'skip-link', 'terminal: Tab reaches the skip link first');
            t.equal(focused.href, '#terminal-main', 'terminal: the skip link targets the active content');

            const details = page.locator('#panel-terminal details.formula-details').first();
            t.equal(await details.getAttribute('open'), null, 'terminal: the details start closed');
            await details.locator('summary').click();
            t.ok(await details.getAttribute('open') !== null, 'terminal: the details open on click');
            t.equal((await page.locator('#panel-terminal .formula-explain').first().innerText()).trim(),
                formula.tr.explain, 'terminal: the explanation matches content/formula.json');

            clean(t, report, 'terminal');
            await page.close();
        }

        /* ================= language switch ================= */
        {
            const page = await browser.newPage();
            const report = watch(page);
            await page.goto(server.base + '/', { waitUntil: 'load' });
            await waitForManifesto(page, 'terminal');

            const before = await page.locator('#terminal-manifesto').innerText();
            await page.locator('#panel-terminal [data-lang-btn="en"]').click();
            await page.waitForFunction(function () {
                return document.documentElement.getAttribute('data-lang') === 'en';
            });

            const after = await page.locator('#terminal-manifesto').innerText();
            t.ok(before !== after, 'terminal: the manifesto changes with the language');
            t.includes(after, formula.en.tagClosed, 'terminal: the formula switches to English');
            t.equal(await page.getAttribute('#panel-terminal [data-lang-btn="en"]', 'aria-pressed'), 'true',
                'terminal: the EN button is pressed');
            t.equal(await page.evaluate(function () { return localStorage.getItem('lang'); }), 'en',
                'terminal: the language is stored');

            await page.reload({ waitUntil: 'load' });
            await waitForManifesto(page, 'terminal');
            t.equal(await page.evaluate(function () { return document.documentElement.lang; }), 'en',
                'terminal: the language survives a reload');
            t.includes(await page.locator('#terminal-manifesto').innerText(), formula.en.tagClosed,
                'terminal: the English formula survives a reload');

            clean(t, report, 'terminal language');
            await page.close();
        }

        /* ================= theme and font ================= */
        {
            const page = await browser.newPage();
            const report = watch(page);
            await page.goto(server.base + '/', { waitUntil: 'load' });
            await waitForManifesto(page, 'terminal');

            const themeBefore = await page.getAttribute('html', 'data-theme');
            await page.locator('#panel-terminal [id$="-theme-btn"]').click();
            const themeAfter = await page.getAttribute('html', 'data-theme');
            t.ok(themeBefore !== themeAfter, 'terminal: the theme button flips the theme');
            const themeMeta = await page.evaluate(function () {
                return Array.prototype.map.call(document.querySelectorAll('meta[name="theme-color"]'), function (m) {
                    return m.getAttribute('content');
                });
            });
            t.ok(themeMeta.length > 0 && themeMeta.every(function (color) {
                return color === (themeAfter === 'dark' ? '#0d1117' : '#f4f5f7');
            }), 'terminal: theme-color follows the chosen theme, not the OS preference');
            t.equal(await page.evaluate(function () { return localStorage.getItem('theme'); }), themeAfter,
                'terminal: the theme is stored');

            await page.reload({ waitUntil: 'load' });
            await waitForManifesto(page, 'terminal');
            t.equal(await page.getAttribute('html', 'data-theme'), themeAfter,
                'terminal: the theme survives a reload');

            const fontBefore = await page.getAttribute('html', 'data-font');
            await page.locator('#panel-terminal [id$="-font-btn"]').click();
            const fontAfter = await page.getAttribute('html', 'data-font');
            t.ok(fontBefore !== fontAfter, 'terminal: the font button changes the family');
            t.ok(fonts.indexOf(fontAfter) !== -1, 'terminal: the chosen family is one of the 29');
            t.equal(await page.evaluate(function () { return localStorage.getItem('font:terminal'); }), fontAfter,
                'terminal: the font is stored under the design key');

            await page.reload({ waitUntil: 'load' });
            await waitForManifesto(page, 'terminal');
            t.equal(await page.getAttribute('html', 'data-font'), fontAfter,
                'terminal: the font survives a reload');

            /* the other design keeps its own default */
            await page.locator('[data-spa-tab="blueprint"]').click();
            t.equal(await page.getAttribute('html', 'data-font'), 'plexsans',
                'blueprint: it keeps Plex Sans while the terminal uses another family');

            clean(t, report, 'terminal theme/font');
            await page.close();
        }

        /* ===== every shipped face covers the Turkish Latin Extended letters ===== */
        /* A face that only ships the Latin subset silently falls back per glyph,
           which mixes two typefaces inside one word. The canvas signature of a
           character is compared with the same character drawn by a missing
           family: identical pixels mean the browser used the fallback. */
        {
            const page = await browser.newPage();
            const report = watch(page);
            await page.goto(server.base + '/', { waitUntil: 'load' });
            await waitForManifesto(page, 'terminal');

            const TURKISH = 'ğĞşŞİıçÇöÖüÜ';
            const coverage = await page.evaluate(async function (text) {
                const families = window.Fonts.list.map(function (font) {
                    return font.stack.split('"')[1];
                });
                const canvas = document.createElement('canvas');
                canvas.width = 96; canvas.height = 96;
                const context = canvas.getContext('2d', { willReadFrequently: true });
                const signature = function (stack, character) {
                    context.clearRect(0, 0, 96, 96);
                    context.font = '48px ' + stack;
                    context.fillStyle = '#000';
                    context.fillText(character, 8, 68);
                    return context.getImageData(0, 0, 96, 96).data.join(',');
                };
                const result = [];
                for (const family of families) {
                    /* Ask for the letters themselves: requesting only 'Aa' loads
                       the Latin subset and leaves Latin Extended to the fallback. */
                    try { await document.fonts.load('16px "' + family + '"', text); } catch (error) { /* reported below */ }
                    const missing = [];
                    for (const character of text) {
                        if (signature('"' + family + '", monospace', character) ===
                            signature('"__absent__", monospace', character)) missing.push(character);
                    }
                    result.push({ family: family, missing: missing });
                }
                return result;
            }, TURKISH);

            t.equal(coverage.length, fonts.length, 'fonts: every picker family is measured');
            for (const row of coverage) {
                t.deepEqual(row.missing, [],
                    'fonts: ' + row.family + ' renders ğ ş İ ı ç ö ü natively');
            }
            clean(t, report, 'font coverage');
            await page.close();
        }

        /* ================= tab navigation and deep links ================= */
        {
            const page = await browser.newPage();
            const report = watch(page);
            await page.goto(server.base + '/', { waitUntil: 'load' });
            await waitForManifesto(page, 'terminal');

            await page.locator('[data-spa-tab="blueprint"]').click();
            t.ok(page.url().indexOf('#blueprint') !== -1, 'nav: the tab sets the blueprint hash');
            await page.waitForFunction(function () {
                return document.getElementById('blueprint-dimension-end-year').textContent.length === 4;
            });
            t.equal((await page.locator('#blueprint-dimension-end-year').textContent()).trim(),
                String(new Date().getFullYear()), 'blueprint: the dimension line ends on this year');
            t.ok(await page.locator('#panel-blueprint .formula-block').count() === 1,
                'blueprint: the formula block appears once');
            t.equal((await page.locator('[data-i18n="formula.simple"]').first().innerText()).trim(),
                formula.tr.simple, 'blueprint: the formula text matches content/formula.json');

            await page.locator('[data-spa-tab="editorial"]').click();
            t.ok(page.url().indexOf('#editorial') !== -1, 'nav: the tab sets the editorial hash');
            t.equal(await page.locator('.spa-skip-link').getAttribute('href'), '#editorial-main',
                'nav: the skip link follows the active design');

            await page.goBack({ waitUntil: 'load' }).catch(function () {});
            await page.waitForFunction(function () {
                return document.querySelector('[data-spa-tab][aria-selected="true"]').dataset.spaTab === 'blueprint';
            });
            t.ok(page.url().indexOf('#blueprint') !== -1, 'nav: browser back returns to the blueprint');

            await page.goto(server.base + '/#editorial', { waitUntil: 'load' });
            t.equal(await page.getAttribute('html', 'data-design'), 'editorial',
                'nav: a deep link opens the editorial design directly');
            t.equal(await page.locator('#panel-editorial .epigraph').count(), 1,
                'editorial: the book-plate quote is present');

            await page.locator('#spa-tab-terminal').focus();
            await page.keyboard.press('End');
            t.equal(await page.evaluate(function () {
                return document.querySelector('[role="tab"][aria-selected="true"]').getAttribute('data-spa-tab');
            }), 'editorial', 'nav: End selects the last tab');
            await page.keyboard.press('Home');
            t.equal(await page.evaluate(function () {
                return document.querySelector('[role="tab"][aria-selected="true"]').getAttribute('data-spa-tab');
            }), 'terminal', 'nav: Home selects the first tab');

            clean(t, report, 'navigation');
            await page.close();
        }

        /* ================= the redirect stubs ================= */
        {
            const page = await browser.newPage();
            const report = watch(page);
            await page.goto(server.base + '/blueprint.html', { waitUntil: 'load' });
            await page.waitForFunction(function () {
                return location.hash === '#blueprint' && document.documentElement.dataset.design === 'blueprint';
            });
            t.ok(page.url().indexOf('#blueprint') !== -1, 'blueprint.html redirects to the SPA hash');
            await page.goto(server.base + '/editorial.html', { waitUntil: 'load' });
            await page.waitForFunction(function () {
                return location.hash === '#editorial' && document.documentElement.dataset.design === 'editorial';
            });
            t.ok(page.url().indexOf('#editorial') !== -1, 'editorial.html redirects to the SPA hash');
            clean(t, report, 'redirect stubs');
            await page.close();
        }

        /* ================= font preload matches the saved choice ================= */
        {
            const context = await browser.newContext();
            await context.addInitScript(function () {
                localStorage.setItem('activeTab', 'terminal');
                localStorage.setItem('font:terminal', 'cousine');
            });
            const page = await context.newPage();
            await page.goto(server.base + '/', { waitUntil: 'load' });
            const preloaded = await page.evaluate(function () {
                return Array.prototype.map.call(document.querySelectorAll('link[rel="preload"][as="font"]'),
                    function (link) { return decodeURIComponent(link.getAttribute('href')).split('/').pop(); });
            });
            t.ok(preloaded.indexOf('cousine-regular.woff2') !== -1 &&
                preloaded.indexOf('cousine-bold.woff2') !== -1,
                'preload: the saved font is preloaded');
            t.ok(!preloaded.some(function (file) { return file.indexOf('jetbrains') === 0; }),
                'preload: the unused design default is not downloaded');
            await context.close();
        }

        /* ================= the 404 page ================= */
        {
            const page = await browser.newPage();
            const report = watch(page);
            const response = await page.goto(server.base + '/404.html', { waitUntil: 'load' });

            t.equal(response.status(), 200, '404: the page is served');
            t.ok(await page.locator('h1').count() === 1, '404: it has one heading');
            t.ok((await page.locator('body').innerText()).length > 20, '404: it renders its message');
            clean(t, report, '404');
            await page.close();

            const enPage = await browser.newPage();
            const enReport = watch(enPage);
            await enPage.addInitScript(function () { localStorage.setItem('lang', 'en'); });
            await enPage.goto(server.base + '/404.html', { waitUntil: 'load' });
            const lead = await enPage.locator('.lead').innerText();
            t.ok(lead.indexOf('The page you are looking for') !== -1 && lead.indexOf('Aradığınız') === -1,
                '404: English mode shows only the English sentence');
            t.equal(await enPage.locator('.cmds').getAttribute('aria-label'), 'Site links',
                '404: the command navigation label follows the language');
            clean(t, enReport, '404 english');
            await enPage.close();
        }

        /* ===== responsive: every design at every device and breakpoint edge ===== */
        const VIEWS = [
            { id: 'terminal', url: '' },
            { id: 'blueprint', url: '#blueprint' },
            { id: 'editorial', url: '#editorial' },
            { id: '404', url: '404.html' }
        ];
        for (const view of VIEWS) {
            const page = await browser.newPage();
            for (const vp of VIEWPORTS) {
                await page.setViewportSize({ width: vp[1], height: vp[2] });
                await page.goto(server.base + '/' + view.url, { waitUntil: 'load' });
                if (view.id !== '404') await waitForManifesto(page, view.id);
                const geom = await page.evaluate(function (name) {
                    var panel = document.getElementById('panel-' + name) || document.querySelector('main');
                    return {
                        overflow: document.documentElement.scrollWidth - window.innerWidth,
                        height: panel ? Math.round(panel.getBoundingClientRect().height) : 0
                    };
                }, view.id);
                const at = view.id + ' @ ' + vp[0];
                t.ok(geom.overflow <= 1, at + ': no horizontal overflow (over by ' + geom.overflow + 'px)');
                t.ok(geom.height > 60, at + ': the content panel is rendered (' + geom.height + 'px)');
            }
            await page.close();
        }

        /* ===== mobile interaction: touch targets and the scrolling tab rail ===== */
        for (const view of VIEWS) {
            const page = await browser.newPage();
            for (const width of [320, 390]) {
                await page.setViewportSize({ width: width, height: 844 });
                await page.goto(server.base + '/' + view.url, { waitUntil: 'load' });
                if (view.id !== '404') await waitForManifesto(page, view.id);

                const small = await page.evaluate(function () {
                    var out = [];
                    var nodes = document.querySelectorAll('button, a, [role="tab"], summary, input');
                    for (var i = 0; i < nodes.length; i++) {
                        var el = nodes[i];
                        var r = el.getBoundingClientRect();
                        if (r.width === 0 || r.height === 0) continue;
                        /* WCAG 2.5.8 exempts links inside a sentence; a skip link is
                           measured when focused, not while it is visually hidden. */
                        if (el.tagName === 'A' && (el.closest('p') || el.classList.contains('skip-link'))) continue;
                        /* a .sr-only control (the 404 shell's submit) is for assistive
                           tech only; it is never a touch target on screen. */
                        if (el.classList.contains('sr-only')) continue;
                        if (r.width < 23.5 || r.height < 23.5) {
                            out.push((el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24) +
                                ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
                        }
                    }
                    return out;
                });
                t.deepEqual(small, [], view.id + ' at ' + width + 'px: every standalone control is at least 24x24');

                if (view.id !== '404') {
                    const rail = await page.evaluate(function () {
                        var el = document.querySelector('.spa-tabs');
                        var tabs = [].slice.call(el.querySelectorAll('[role="tab"]'));
                        var box = el.getBoundingClientRect();
                        var widths = tabs.map(function (tab) {
                            return Math.round(tab.getBoundingClientRect().width);
                        });
                        var heights = tabs.map(function (tab) {
                            return Math.round(tab.getBoundingClientRect().height);
                        });
                        return {
                            overflowX: getComputedStyle(el).overflowX,
                            fits: el.scrollWidth <= el.clientWidth + 1,
                            allInside: tabs.every(function (tab) {
                                var r = tab.getBoundingClientRect();
                                return r.left >= box.left - 1 && r.right <= box.right + 1;
                            }),
                            widths: widths,
                            heights: heights,
                            equal: Math.max.apply(null, widths) - Math.min.apply(null, widths) <= 2,
                            equalHeight: Math.max.apply(null, heights) - Math.min.apply(null, heights) <= 2
                        };
                    });
                    t.ok(rail.overflowX !== 'auto' && rail.overflowX !== 'scroll',
                        view.id + ' at ' + width + 'px: the tab rail never scrolls sideways');
                    t.ok(rail.fits, view.id + ' at ' + width + 'px: the rail fits its three tabs without overflow');
                    t.ok(rail.allInside, view.id + ' at ' + width + 'px: all three tabs sit fully inside the rail');
                    t.ok(rail.equal, view.id + ' at ' + width + 'px: the three tabs are equal width (' + rail.widths.join(' / ') + ')');
                    t.ok(rail.equalHeight, view.id + ' at ' + width + 'px: the three tabs are equal height (' + rail.heights.join(' / ') + ')');

                    let selectedVisible = false;
                    try {
                        await page.waitForFunction(function () {
                            var el = document.querySelector('.spa-tabs');
                            var active = el.querySelector('[aria-selected="true"]');
                            var r = el.getBoundingClientRect();
                            var a = active.getBoundingClientRect();
                            return a.left >= r.left - 1 && a.right <= r.right + 1;
                        }, null, { timeout: 3000 });
                        selectedVisible = true;
                    } catch (error) { /* assertion below reports the timeout */ }
                    t.ok(selectedVisible, view.id + ' at ' + width + 'px: the active tab is fully visible');

                    const fit = await page.evaluate(function (id) {
                        var panel = document.getElementById('panel-' + id);
                        if (!panel) return { overflow: 0, containerRight: 0, innerWidth: window.innerWidth };
                        var container = panel.querySelector('.terminal-container');
                        return {
                            overflow: panel.scrollWidth - panel.clientWidth,
                            containerRight: container ? Math.round(container.getBoundingClientRect().right) : 0,
                            innerWidth: window.innerWidth
                        };
                    }, view.id);
                    t.ok(fit.overflow <= 1, view.id + ' at ' + width + 'px: the active panel does not overflow its own box');
                    t.ok(fit.containerRight <= fit.innerWidth + 1, view.id + ' at ' + width + 'px: the terminal container stays inside the viewport');
                }
            }
            await page.close();
        }

        /* ===== nothing is pinned and the top chrome has no rules ===== */
        /* The rail, the blueprint toolbar and the editorial topbar all scroll
           with the page. The only lines left up there are the content's own. */
        const TOP_CHROME = { blueprint: '.bar', editorial: '.ed-topbar' };
        for (const view of VIEWS) {
            if (view.id === '404') continue;
            const page = await browser.newPage();
            /* The blueprint panel reveal animates clip-path; layout is what this
               block measures, so run it in the reduced-motion state. */
            await page.emulateMedia({ reducedMotion: 'reduce' });
            for (const width of [320, 390]) {
                await page.setViewportSize({ width: width, height: 844 });
                await page.goto(server.base + '/' + view.url, { waitUntil: 'load' });
                await waitForManifesto(page, view.id);
                const at = view.id + ' at ' + width + 'px';

                /* relative, not static: the rail is the containing block for its
                   absolute rail labels. Either way it scrolls with the page. */
                const chrome = await page.evaluate(function (input) {
                    const rail = document.querySelector('.spa-tabs');
                    const panel = document.getElementById('panel-' + input.id);
                    const header = input.header ? panel.querySelector(input.header) : null;
                    const coords = panel.querySelector('.coords-x');
                    const tabs = [].slice.call(rail.querySelectorAll('[role="tab"]'));
                    const selected = rail.querySelector('[role="tab"][aria-selected="true"]');
                    const border = function (el, side) {
                        return parseFloat(getComputedStyle(el)['border' + side + 'Width']) || 0;
                    };
                    return {
                        railPosition: getComputedStyle(rail).position,
                        railRule: border(rail, 'Bottom'),
                        headerPosition: header ? getComputedStyle(header).position : null,
                        headerRule: header ? border(header, 'Bottom') : 0,
                        coordsRule: coords ? border(coords, 'Bottom') : 0,
                        tabRules: tabs.reduce(function (sum, tab) {
                            return sum + border(tab, 'Top') + border(tab, 'Bottom');
                        }, 0),
                        selectedShadow: selected ? getComputedStyle(selected).boxShadow : 'none'
                    };
                }, { id: view.id, header: TOP_CHROME[view.id] || null });

                t.equal(chrome.railPosition, 'relative', at + ': the tab rail is in normal flow');
                t.equal(chrome.railRule, 0, at + ': the tab rail has no bottom rule');
                if (TOP_CHROME[view.id]) {
                    t.equal(chrome.headerPosition, 'static', at + ': the design toolbar is not sticky');
                    t.equal(chrome.headerRule, 0, at + ': the design toolbar has no bottom rule');
                }
                if (view.id === 'blueprint') t.equal(chrome.coordsRule, 0, at + ': the coordinate strip has no bottom rule');
                if (view.id !== 'terminal') {
                    t.equal(chrome.tabRules, 0, at + ': the tabs have no top or bottom rules');
                    t.equal(chrome.selectedShadow, 'none', at + ': the selected tab has no offset shadow');
                }

                await page.evaluate(function () {
                    document.documentElement.style.scrollBehavior = 'auto';
                    window.scrollTo(0, 1200);
                });
                await page.waitForFunction(function () { return Math.abs(window.scrollY - 1200) <= 1; });

                const top = await page.evaluate(function (input) {
                    const rail = document.querySelector('.spa-tabs');
                    const panel = document.getElementById('panel-' + input.id);
                    const header = input.header ? panel.querySelector(input.header) : null;
                    const hit = document.elementFromPoint(window.innerWidth / 2, 24);
                    return {
                        railBottom: Math.round(rail.getBoundingClientRect().bottom),
                        headerBottom: header ? Math.round(header.getBoundingClientRect().bottom) : null,
                        inRail: hit ? rail.contains(hit) : false,
                        inHeader: hit && header ? header.contains(hit) : false,
                        inPanel: hit ? panel.contains(hit) : false
                    };
                }, { id: view.id, header: TOP_CHROME[view.id] || null });

                t.ok(top.railBottom <= 0,
                    at + ': the rail has scrolled out of the way (bottom ' + top.railBottom + 'px)');
                t.ok(!top.inRail, at + ': the rail never covers the content');
                t.ok(top.inPanel, at + ': the active design owns the top edge');
                if (TOP_CHROME[view.id]) {
                    t.ok(top.headerBottom <= 0, at + ': the design toolbar scrolls away (bottom ' +
                        top.headerBottom + 'px)');
                    t.ok(!top.inHeader, at + ': the design toolbar never covers the content');
                }
            }
            await page.close();
        }

        /* ===== nothing is clipped inside a design ===== */
        for (const view of VIEWS) {
            if (view.id === '404') continue;
            const page = await browser.newPage();
            await page.emulateMedia({ reducedMotion: 'reduce' });
            for (const width of [320, 390]) {
                await page.setViewportSize({ width: width, height: 844 });
                await page.goto(server.base + '/' + view.url, { waitUntil: 'load' });
                await waitForManifesto(page, view.id);

                const clipped = await page.evaluate(function (id) {
                    const panel = document.getElementById('panel-' + id);
                    const edge = panel.getBoundingClientRect().right;
                    const found = [];
                    const nodes = panel.querySelectorAll('*');
                    for (let i = 0; i < nodes.length; i++) {
                        const el = nodes[i];
                        const style = getComputedStyle(el);
                        if (style.display === 'none' || style.position === 'fixed') continue;
                        if (el.classList.contains('sr-only') || el.classList.contains('skip-link')) continue;
                        const box = el.getBoundingClientRect();
                        if (box.width === 0) continue;
                        const scrolls = style.overflowX === 'auto' || style.overflowX === 'scroll';
                        if (!scrolls && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1) {
                            found.push((el.getAttribute('class') || el.tagName) + ' hides ' +
                                (el.scrollWidth - el.clientWidth) + 'px');
                        } else if (box.right > edge + 1) {
                            found.push((el.getAttribute('class') || el.tagName) + ' ends ' +
                                Math.round(box.right - edge) + 'px past the panel');
                        }
                    }
                    return found.slice(0, 5);
                }, view.id);
                t.deepEqual(clipped, [],
                    view.id + ' at ' + width + 'px: no element is clipped or pushed past the panel');
            }
            await page.close();
        }

        /* ===== visual: the first screen matches a committed baseline ===== */
        /* A frozen clock and reduced motion make the pixels repeatable. The
           screenshot is compared on a blank page so the site's CSP cannot
           interfere with decoding the two PNGs. */
        {
            const baselineDir = join(context.root, 'test', 'baselines');
            const update = process.env.UPDATE_BASELINES === '1';
            if (update && !existsSync(baselineDir)) mkdirSync(baselineDir, { recursive: true });
            let comparePage = null;

            for (const view of VIEWS) {
                if (view.id === '404') continue;
                for (const width of [320, 390]) {
                    const page = await browser.newPage();
                    await page.setViewportSize({ width: width, height: 844 });
                    await page.emulateMedia({ reducedMotion: 'reduce' });
                    await page.clock.install({ time: new Date('2026-06-15T10:30:00+03:00') });
                    await page.goto(server.base + '/' + view.url, { waitUntil: 'load' });
                    await waitForManifesto(page, view.id);
                    await page.evaluate(function () { return document.fonts.ready; });
                    await page.waitForTimeout(250);

                    const shot = await page.screenshot({ animations: 'disabled', caret: 'hide' });
                    const name = view.id + '-' + width + '.png';
                    const file = join(baselineDir, name);

                    if (update) writeFileSync(file, shot);
                    if (!existsSync(file)) {
                        t.fail('visual: ' + name + ' has no baseline (UPDATE_BASELINES=1 node test/run.mjs --only e2e)');
                    } else if (!update) {
                        if (comparePage === null) comparePage = await browser.newPage();
                        const diff = await comparePage.evaluate(function (input) {
                            function load(src) {
                                return new Promise(function (resolve, reject) {
                                    const image = new Image();
                                    image.onload = function () { resolve(image); };
                                    image.onerror = function () { reject(new Error('decode failed')); };
                                    image.src = src;
                                });
                            }
                            return Promise.all([load(input.a), load(input.b)]).then(function (images) {
                                const a = images[0], b = images[1];
                                const w = Math.min(a.width, b.width), h = Math.min(a.height, b.height);
                                const canvas = document.createElement('canvas');
                                canvas.width = w; canvas.height = h;
                                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                                ctx.drawImage(a, 0, 0);
                                const before = ctx.getImageData(0, 0, w, h).data;
                                ctx.clearRect(0, 0, w, h);
                                ctx.drawImage(b, 0, 0);
                                const after = ctx.getImageData(0, 0, w, h).data;
                                let changed = 0;
                                for (let i = 0; i < before.length; i += 4) {
                                    if (Math.abs(before[i] - after[i]) > 16 ||
                                        Math.abs(before[i + 1] - after[i + 1]) > 16 ||
                                        Math.abs(before[i + 2] - after[i + 2]) > 16) changed++;
                                }
                                return {
                                    sameSize: a.width === b.width && a.height === b.height,
                                    ratio: changed / (w * h)
                                };
                            });
                        }, {
                            a: 'data:image/png;base64,' + shot.toString('base64'),
                            b: 'data:image/png;base64,' + readFileSync(file).toString('base64')
                        });

                        t.ok(diff.sameSize, 'visual: ' + name + ' is the same size as its baseline');
                        t.ok(diff.ratio <= 0.02, 'visual: ' + name + ' matches its baseline (' +
                            (diff.ratio * 100).toFixed(2) + '% of pixels changed, limit 2%)');
                    }
                    await page.close();
                }
            }
            if (comparePage !== null) await comparePage.close();
        }
    } finally {
        server.stop();
        await browser.close();
    }
}
