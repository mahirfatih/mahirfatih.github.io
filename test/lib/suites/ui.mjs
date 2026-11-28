/* ==========================================================================
   ui — the markup contract, read straight from the HTML.
   No engine needed: headings, names, ids, roles, metadata and the rules the
   scripts depend on. A broken control shows up here in milliseconds.
   ========================================================================== */

import { PAGES, read, stripTags } from '../site.mjs';

export const id = 'ui';
export const title = 'markup contract: headings, names, ids, metadata';
export const scope = 'automated UI (static)';

const EXPECTED = {
    'index.html': { design: 'terminal', robots: 'index, follow', ids: ['main', 'system-logs', 'manifesto', 'theme-btn', 'font-btn', 'status-left', 'status-right', 'quote-text'] },
    'blueprint.html': { design: 'blueprint', robots: 'noindex, follow', ids: ['main', 'theme-btn', 'font-btn', 'dimension-end-year'] },
    '404.html': { design: 'terminal', robots: 'noindex, follow', ids: ['main', 'req-path'] }
};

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

export async function run(t, context) {
    const root = context.root;

    for (const page of PAGES) {
        const html = read(root, page);
        const expected = EXPECTED[page];

        /* ---- document shell ---- */
        const full = page !== '404.html';

        t.matches(html, /^<!DOCTYPE html>/i, page + ' starts with a doctype');
        t.includes(html, '<meta charset="UTF-8">', page + ' declares a charset');
        t.includes(html, 'name="viewport"', page + ' declares a viewport');
        if (full) {
            t.includes(html, 'name="description"', page + ' has a description');
            t.includes(html, '<link rel="canonical"', page + ' has a canonical URL');
        }
        t.matches(html, new RegExp('<html[^>]*lang="(tr|en)"'), page + ' declares a document language');
        t.matches(html, /data-theme="(light|dark)"/, page + ' declares a theme before JS runs');
        t.includes(html, 'data-font="', page + ' declares a font before JS runs');
        t.includes(html, 'data-design="' + expected.design + '"', page + ' declares its design');
        t.includes(html, 'name="robots" content="' + expected.robots + '"', page + ' declares its robots policy');

        /* ---- open graph (the 404 is deliberately minimal) ---- */
        if (full) {
            for (const property of ['og:type', 'og:title', 'og:description', 'og:url', 'og:image']) {
                t.includes(html, 'property="' + property + '"', page + ' carries ' + property);
            }
            t.includes(html, 'name="twitter:card"', page + ' carries a twitter card');
        }

        /* ---- one h1, no skipped levels ---- */
        const headings = [];
        const headingPattern = /<h([1-6])\b/g;
        let heading;
        while ((heading = headingPattern.exec(html)) !== null) headings.push(Number(heading[1]));

        t.equal(headings.filter(function (level) { return level === 1; }).length, 1, page + ' has exactly one h1');
        t.equal(headings[0], 1, page + ' opens its outline with the h1');
        let previous = 0;
        for (const level of headings) {
            t.ok(level <= previous + 1, page + ' does not skip from h' + previous + ' to h' + level);
            previous = level;
        }

        /* ---- controls have names ---- */
        for (const button of tags(html, 'button')) {
            const name = attribute(button.attributes, 'aria-label') || stripTags(button.inner);
            t.ok(name && name.trim() !== '', page + ' button "' + (attribute(button.attributes, 'id') || stripTags(button.inner).slice(0, 18)) + '" has an accessible name');
            const type = attribute(button.attributes, 'type');
            if (type !== null) t.equal(type, 'button', page + ' button declares type="button"');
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

        for (const id of expected.ids) {
            t.ok(ids.indexOf(id) !== -1, page + ' has #' + id + ' (the scripts write into it)');
        }

        /* ---- the skip link comes first and points at main ---- */
        if (full) {
            const bodyStart = html.indexOf('<body');
            const skipAt = html.indexOf('class="skip-link"');
            const mainAt = html.indexOf('id="main"');
            t.ok(skipAt > bodyStart, page + ' has a skip link');
            t.ok(skipAt < mainAt, page + ' puts the skip link before the content');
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

        /* ---- language toggles ---- */
        if (page !== '404.html') {
            t.includes(html, 'data-lang-btn="tr"', page + ' has a TR button');
            t.includes(html, 'data-lang-btn="en"', page + ' has an EN button');
            t.includes(html, 'id="theme-btn"', page + ' has a theme button');
            t.includes(html, 'id="font-btn"', page + ' has a font button');
        }
    }

    /* ---- the 404 page is deliberately minimal ---- */
    {
        const html = read(root, '404.html');
        const scripts = (html.match(/<script\b[^>]*\bsrc="[^"]*"/gi) || []);
        t.equal(scripts.length, 1, '404.html loads exactly one script');
        t.includes(scripts[0] || '', '/js/i18n.js', '404.html loads only i18n.js (no font picker)');
        t.includes(html, 'data-sections=""', '404.html asks for no content sections');
        t.excludes(html, 'id="font-btn"', '404.html has no font picker');
    }

    /* ---- the two designs link to each other ---- */
    {
        t.includes(read(root, 'index.html'), 'href="/blueprint.html"', 'index.html links to the blueprint');
        t.matches(read(root, 'blueprint.html'), /href="\/"/, 'blueprint.html links back to the terminal');
    }
}
