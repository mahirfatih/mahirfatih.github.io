/* ==========================================================================
   ui — the markup contract, read straight from the HTML.
   No engine needed: headings, names, ids, roles, metadata and the rules the
   scripts depend on. A broken control shows up here in milliseconds.

   The site is a single tabbed page now: each design is a tabpanel with its
   own prefixed control ids. blueprint.html and editorial.html are redirect
   stubs, so their contract is deliberately minimal.
   ========================================================================== */

import { PAGES, VIEWS, read, panel, stripTags } from '../site.mjs';

export const id = 'ui';
export const title = 'markup contract: headings, names, ids, metadata';
export const scope = 'automated UI (static)';

const INDEX_IDS = [
    'spa-tab-terminal', 'spa-tab-blueprint', 'spa-tab-editorial',
    'panel-terminal', 'terminal-main', 'terminal-system-logs', 'terminal-manifesto',
    'terminal-status-left', 'terminal-status-right', 'terminal-theme-btn', 'terminal-font-btn',
    'panel-blueprint', 'blueprint-main', 'blueprint-dimension-end-year',
    'blueprint-theme-btn', 'blueprint-font-btn',
    'panel-editorial', 'editorial-main', 'editorial-manifesto-body',
    'editorial-theme-btn', 'editorial-font-btn'
];

function tags(html, name) {
    const pattern = new RegExp('<' + name + '\\b([^>]*)>([\\s\\S]*?)<\\/' + name + '>', 'gi');
    const found = [];
    let match;
    while ((match = pattern.exec(html)) !== null) found.push({ attributes: match[1], inner: match[2] });
    return found;
}

function attribute(raw, name) {
    const match = raw.match(new RegExp('\\b' + name + '\\s*=\\s*"([^"]*)"', 'i'));
    return match ? match[1] : null;
}

/* A submit control is only right inside a real form (the 404 command line).
   Everything else is a plain button. */
function buttonInsideForm(page, html) {
    return page === '404.html' && /<form\b/i.test(html);
}

function headings(html) {
    const levels = [];
    const pattern = /<h([1-6])\b/g;
    let match;
    while ((match = pattern.exec(html)) !== null) levels.push(Number(match[1]));
    return levels;
}

function outline(t, html, label) {
    const levels = headings(html);
    t.equal(levels.filter(function (level) { return level === 1; }).length, 1, label + ' has exactly one h1');
    t.equal(levels[0], 1, label + ' opens its outline with the h1');
    let previous = 0;
    for (const level of levels) {
        t.ok(level <= previous + 1, label + ' does not skip from h' + previous + ' to h' + level);
        previous = level;
    }
}

export async function run(t, context) {
    const root = context.root;

    for (const page of PAGES) {
        const html = read(root, page);
        const full = page === 'index.html';
        const minimal = page === '404.html';

        /* ---- document shell ---- */
        t.matches(html, /^<!DOCTYPE html>/i, page + ' starts with a doctype');
        t.includes(html, '<meta charset="UTF-8">', page + ' declares a charset');
        t.includes(html, 'name="viewport"', page + ' declares a viewport');
        t.matches(html, new RegExp('<html[^>]*lang="(tr|en)"'), page + ' declares a document language');

        if (full) {
            t.includes(html, 'name="description"', page + ' has a description');
            t.includes(html, '<link rel="canonical"', page + ' has a canonical URL');
            t.matches(html, /data-theme="(light|dark)"/, page + ' declares a theme before JS runs');
            t.includes(html, 'data-font="', page + ' declares a font before JS runs');
            t.includes(html, 'data-design="terminal"', page + ' declares its design');
            t.includes(html, 'name="robots" content="index, follow"', page + ' declares its robots policy');
            for (const property of ['og:type', 'og:title', 'og:description', 'og:url', 'og:image']) {
                t.includes(html, 'property="' + property + '"', page + ' carries ' + property);
            }
            t.includes(html, 'name="twitter:card"', page + ' carries a twitter card');
        } else if (minimal) {
            t.matches(html, /data-theme="(light|dark)"/, page + ' declares a theme before JS runs');
            t.includes(html, 'name="robots" content="noindex, follow"', page + ' declares its robots policy');
        } else {
            /* redirect stubs: canonical hash + noindex are their whole contract */
            t.includes(html, '<link rel="canonical"', page + ' has a canonical URL');
            t.includes(html, 'name="robots" content="noindex, follow"', page + ' stays out of the index');
            t.matches(html, /http-equiv="refresh"|location\.replace/, page + ' redirects to the SPA');
            t.includes(html, 'href="/#' + page.replace('.html', '') + '"', page + ' links to its SPA hash');
        }

        /* ---- one outline per visible view ---- */
        if (full) {
            for (const view of VIEWS) outline(t, panel(html, view), page + ' ' + view + ' panel');
        } else if (!minimal) {
            t.equal(headings(html).length, 0, page + ' is a redirect with no content outline');
        } else {
            outline(t, html, page);
        }

        /* ---- controls have names ---- */
        for (const button of tags(html, 'button')) {
            const name = attribute(button.attributes, 'aria-label') || stripTags(button.inner);
            t.ok(name && name.trim() !== '', page + ' button "' + (attribute(button.attributes, 'id') || stripTags(button.inner).slice(0, 18)) + '" has an accessible name');
            const type = attribute(button.attributes, 'type');
            // a command-line form needs a submit control; everything else is a plain button
            const expected = buttonInsideForm(page, html, button) ? 'submit' : 'button';
            if (type !== null) t.equal(type, expected, page + ' button declares type="' + expected + '"');
        }

        for (const link of tags(html, 'a')) {
            const text = stripTags(link.inner);
            const name = attribute(link.attributes, 'aria-label') || text;
            t.ok(name && name.trim() !== '', page + ' link "' + (attribute(link.attributes, 'href') || '?') + '" has text or an aria-label');
        }

        /* ---- images are described ---- */
        const imagePattern = /<img\b([^>]*)>/gi;
        let image;
        while ((image = imagePattern.exec(html)) !== null) {
            t.ok(attribute(image[1], 'alt') !== null, page + ' image has an alt attribute');
        }

        /* ---- ids are unique and the ones the scripts need exist ---- */
        const ids = [];
        const idPattern = /\bid="([^"]+)"/g;
        let idMatch;
        while ((idMatch = idPattern.exec(html)) !== null) ids.push(idMatch[1]);
        t.equal(new Set(ids).size, ids.length, page + ' has no duplicate id');

        for (const id of (full ? INDEX_IDS : (minimal ? ['main', 'req-path'] : []))) {
            t.ok(ids.indexOf(id) !== -1, page + ' has #' + id + ' (the scripts write into it)');
        }

        /* ---- one skip link, before the tab bar, retargeted on every tab switch ----
           A copy inside each panel would be read twice by a screen reader, and the
           hidden copies never help: the global link already points at the active
           panel's own <main> (the SPA script rewrites its href). */
        if (full) {
            const globalSkip = html.indexOf('class="skip-link spa-skip-link"');
            const tabBar = html.indexOf('<nav class="spa-tabs"');
            t.ok(globalSkip !== -1 && globalSkip < tabBar, page + ' has a skip link before the tab bar');
            t.includes(html, 'href="#terminal-main"', page + ' skip link starts at the terminal content');
            for (const view of VIEWS) {
                const body = panel(html, view);
                t.ok(body.indexOf('class="skip-link"') === -1, page + ' ' + view + ' has no second skip link');
                t.matches(body, new RegExp('<main[^>]*id="' + view + '-main"[^>]*tabindex="-1"'),
                    page + ' ' + view + ' main can receive focus');
            }
            t.equal((html.match(/<main\b[^>]*\bid="[^"]+-main"[^>]*>/g) || []).filter(function (tag) {
                return !/\bhidden\b/.test(tag);
            }).length, 1, page + ' has exactly one unhidden main landmark');
        } else if (minimal) {
            const skipAt = html.indexOf('class="skip-link"');
            const mainAt = html.indexOf('id="main"');
            t.ok(skipAt > html.indexOf('<body'), page + ' has a skip link');
            t.ok(skipAt > -1 && skipAt < mainAt, page + ' puts the skip link before the content');
            t.includes(html, 'href="#main"', page + ' skip link targets #main');
        }

        /* ---- no inline handlers, no third-party scripts or styles ---- */
        t.excludes(html, ' onclick=', page + ' has no inline onclick');
        t.excludes(html, ' onload=', page + ' has no inline onload');

        const scriptPattern = /<script\b[^>]*\bsrc="([^"]+)"/gi;
        let script;
        while ((script = scriptPattern.exec(html)) !== null) {
            t.ok(script[1].charAt(0) === '/', page + ' loads ' + script[1] + ' from this origin');
        }
        const sheetPattern = /<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/gi;
        let sheet;
        while ((sheet = sheetPattern.exec(html)) !== null) {
            t.ok(sheet[1].charAt(0) === '/', page + ' loads ' + sheet[1] + ' from this origin');
        }

        /* ---- translated attributes are never empty ---- */
        t.excludes(html, 'data-i18n=""', page + ' has no empty data-i18n');
        t.excludes(html, 'data-i18n-html=""', page + ' has no empty data-i18n-html');
        t.excludes(html, 'data-i18n-aria=""', page + ' has no empty data-i18n-aria');

        /* ---- one language, theme and font control per design ---- */
        if (full) {
            t.equal((html.match(/data-lang-btn="tr"/g) || []).length, VIEWS.length, page + ' has a TR button per design');
            t.equal((html.match(/data-lang-btn="en"/g) || []).length, VIEWS.length, page + ' has an EN button per design');
            t.equal((html.match(/id="[a-z]+-theme-btn"/g) || []).length, VIEWS.length, page + ' has a theme button per design');
            t.equal((html.match(/id="[a-z]+-font-btn"/g) || []).length, VIEWS.length, page + ' has a font button per design');
            t.equal((html.match(/role="tablist"/g) || []).length, 1, page + ' has one tablist');
            t.equal((html.match(/data-spa-tab="/g) || []).length, VIEWS.length, page + ' has one control per design');
            t.equal((html.match(/class="theme-opt /g) || []).length, 2,
                page + ' gives the terminal theme control a sun and a moon option');
            t.includes(html, 'data-font-compact', page + ' marks the terminal font picker as compact');
            t.includes(html, 'class="lang-switch"', page + ' groups the terminal languages into one control');
            t.equal((html.match(/class="tab-icon [^"]*" aria-hidden="true"/g) || []).length, VIEWS.length,
                page + ' gives every design tab a decorative icon');
            t.equal((html.match(/class="tab-icon tab-icon-(terminal|blueprint|editorial)"/g) || []).length, VIEWS.length,
                page + ' names the icon after its design');
        }
    }

    /* ---- the 404 page is deliberately minimal ---- */
    {
        const html = read(root, '404.html');
        const scripts = (html.match(/<script\b[^>]*\bsrc="[^"]*"/gi) || []);
        t.equal(scripts.length, 2, '404.html loads exactly two scripts');
        t.includes(scripts[0] || '', '/js/i18n.js', '404.html loads i18n.js first (no font picker)');
        t.includes(scripts[1] || '', '/js/404.js', '404.html loads its shell script externally (no inline CSP hash)');
        t.ok(!/<script>/.test(html), '404.html has no inline script');
        t.includes(html, 'data-sections="contact"', '404.html loads the contact section only');
        t.excludes(html, 'id="font-btn"', '404.html has no font picker');
    }

    /* ---- every design is reachable, and the old pages redirect to it ---- */
    {
        const index = read(root, 'index.html');
        for (const view of VIEWS) {
            t.includes(index, 'data-spa-tab="' + view + '"', 'index.html has the ' + view + ' tab');
        }
        for (const view of ['blueprint', 'editorial']) {
            const stub = read(root, view + '.html');
            t.includes(stub, 'href="/#' + view + '"', view + '.html links to its SPA hash');
            t.includes(stub, 'href="/#terminal"', view + '.html links back to the terminal');
        }
    }
}
