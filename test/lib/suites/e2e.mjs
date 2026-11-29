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

const WIDTHS = [320, 360, 375, 390, 393, 412, 414, 430, 768, 1024, 1280];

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

        /* ================= responsive: no horizontal overflow ================= */
        for (const hash of ['', '#blueprint', '#editorial']) {
            const page = await browser.newPage();
            for (const width of WIDTHS) {
                await page.setViewportSize({ width: width, height: 900 });
                await page.goto(server.base + '/' + hash, { waitUntil: 'load' });
                if (!hash) await waitForManifesto(page, 'terminal');
                const overflow = await page.evaluate(function () {
                    return document.documentElement.scrollWidth - window.innerWidth;
                });
                t.ok(overflow <= 1, (hash || 'terminal') + ' at ' + width + 'px: no horizontal overflow (over by ' + overflow + 'px)');
            }
            await page.close();
        }
    } finally {
        server.stop();
        await browser.close();
    }
}
