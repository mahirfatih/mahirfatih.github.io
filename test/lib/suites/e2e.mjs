/* ==========================================================================
   e2e — a real browser against the real server.
   Playwright drives the Chrome that is already installed (channel:'chrome'),
   so this runs in the engine visitors use, with no browser download.
   Everything here is a journey a person can repeat by hand.

   The three designs are tabs in one page, so journeys switch with the tablist
   and address views by hash instead of navigating to separate documents.
   ========================================================================== */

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
            t.ok(fonts.indexOf(fontAfter) !== -1, 'terminal: the chosen family is one of the 26');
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
                    var nodes = document.querySelectorAll('button, a, [role="tab"]');
                    for (var i = 0; i < nodes.length; i++) {
                        var el = nodes[i];
                        var r = el.getBoundingClientRect();
                        if (r.width === 0 || r.height === 0) continue;
                        /* WCAG 2.5.8 exempts links inside a sentence; a skip link is
                           measured when focused, not while it is visually hidden. */
                        if (el.tagName === 'A' && (el.closest('p') || el.classList.contains('skip-link'))) continue;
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
    } finally {
        server.stop();
        await browser.close();
    }
}
