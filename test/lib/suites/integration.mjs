/* ==========================================================================
   integration — the real scripts, the real content, wired together.
   i18n.js loads the sections the page declares, terminal.js and blueprint.js
   render, and the formula text is compared against content/formula.json.
   That last comparison is the refactor's contract: one source, two designs.
   ========================================================================== */

import { read, readJson, dataSections, stripTags } from '../site.mjs';
import { loadPage, tick } from '../dom.mjs';

export const id = 'integration';
export const title = 'i18n + terminal/blueprint + content, end to end in-process';
export const scope = 'modules wired together';

function textOf(node) {
    return node ? String(node.textContent || '').trim() : '';
}

export async function run(t, context) {
    const root = context.root;
    const manifesto = readJson(root, 'content/manifesto.json');
    const terminal = readJson(root, 'content/terminal.json');
    const formula = readJson(root, 'content/formula.json');
    const profile = readJson(root, 'content/profile.json');

    /* ======================= index.html (terminal) ======================= */
    {
        const html = read(root, 'index.html');
        const sections = dataSections(html) || [];
        const loaded = await loadPage(root, {
            page: 'index.html',
            sections: sections,
            scripts: ['js/i18n.js', 'js/fonts.js', 'js/terminal.js']
        });
        await loaded.site.ready;
        await tick();

        t.ok(!loaded.site.failure(), 'index: every declared section loaded');
        t.deepEqual(loaded.requests.slice().sort(), sections.slice().sort(),
            'index: it fetched exactly the sections it declared');

        /* ---- boot log ---- */
        const logs = loaded.nodes.get('system-logs');
        const lines = logs.innerHTML.split('<div>').length - 1;
        t.equal(lines, terminal.tr.logs.length, 'index: one log line per content entry');
        t.excludes(logs.innerHTML, '{', 'index: no unfilled token is left in the log');
        t.includes(logs.innerHTML, String(new Date().getFullYear() - profile.tr.codeStart),
            'index: the code-years figure is derived from profile');

        /* ---- manifesto ---- */
        const body = loaded.nodes.get('manifesto');
        const paragraphs = body.innerHTML.split('<p>').length - 1;
        t.equal(paragraphs, manifesto.tr.length, 'index: one top-level paragraph per manifesto entry');
        t.includes(body.innerHTML, manifesto.tr[0].slice(0, 40), 'index: the first paragraph is painted');
        t.includes(body.innerHTML, '<em>blockchain</em>', 'index: inline <em> markup survives');
        t.includes(body.innerHTML, '<strong>', 'index: inline <strong> markup survives');
        t.excludes(body.innerHTML, '&lt;strong&gt;', 'index: manifesto markup is not double-escaped');

        /* ---- the formula block ---- */
        const blockAt = body.innerHTML.indexOf('formula-block');
        t.ok(blockAt > -1, 'index: the formula block is present');
        t.equal(body.innerHTML.split('formula-block').length - 1, 1, 'index: the formula block appears once');
        t.ok(blockAt > body.innerHTML.indexOf('</p>', body.innerHTML.indexOf('</p>') + 1),
            'index: the formula block follows the second paragraph');

        for (const key of ['tagClosed', 'tagOpen', 'sub', 'summary', 'simple', 'extended', 'step', 'explain']) {
            t.includes(body.innerHTML, formula.tr[key], 'index: formula.' + key + ' matches content/formula.json');
        }

        /* ---- static text painted through data-i18n ---- */
        const version = loaded.document.querySelector('[data-i18n="profile.version"]');
        t.equal(textOf(version), profile.tr.version, 'index: the version badge comes from profile.json');

        const skip = loaded.document.querySelector('[data-i18n="ui.skipLink"]');
        t.equal(textOf(skip), readJson(root, 'content/ui.json').tr.skipLink, 'index: the skip link is translated');

        /* ---- language switch ---- */
        const en = loaded.document.querySelector('[data-lang-btn="en"]');
        en.click();
        await tick();

        t.equal(loaded.document.documentElement.getAttribute('data-lang'), 'en', 'index: the switch sets data-lang');
        t.equal(loaded.document.documentElement.getAttribute('lang'), 'en', 'index: the switch sets <html lang>');
        t.equal(loaded.store.get('lang'), 'en', 'index: the language is persisted');
        t.includes(loaded.nodes.get('manifesto').innerHTML, manifesto.en[0].slice(0, 40),
            'index: the manifesto repaints in English');
        t.includes(loaded.nodes.get('manifesto').innerHTML, formula.en.tagClosed,
            'index: the formula repaints in English');
        t.excludes(loaded.nodes.get('manifesto').innerHTML, formula.tr.tagClosed,
            'index: no Turkish formula tag is left behind');
        t.includes(loaded.nodes.get('system-logs').innerHTML, 'years',
            'index: the boot log repaints in English');

        const enButton = loaded.document.querySelector('[data-lang-btn="en"]');
        const trButton = loaded.document.querySelector('[data-lang-btn="tr"]');
        t.equal(enButton.getAttribute('aria-pressed'), 'true', 'index: the active language is pressed');
        t.equal(trButton.getAttribute('aria-pressed'), 'false', 'index: the other language is not pressed');

        /* ---- theme ---- */
        const themeButton = loaded.nodes.get('theme-btn');
        const before = loaded.document.documentElement.getAttribute('data-theme');
        themeButton.click();
        const after = loaded.document.documentElement.getAttribute('data-theme');
        t.ok(before !== after, 'index: the theme button flips the theme');
        t.equal(themeButton.getAttribute('aria-pressed'), String(after === 'dark'),
            'index: the theme button reports the new state');
        t.equal(loaded.store.get('theme'), after, 'index: the theme is persisted');

        /* ---- font ---- */
        const fontButton = loaded.nodes.get('font-btn');
        const fontBefore = loaded.document.documentElement.getAttribute('data-font');
        fontButton.click();
        const fontAfter = loaded.document.documentElement.getAttribute('data-font');
        t.ok(fontBefore !== fontAfter, 'index: the font button changes the family');
        t.equal(loaded.store.get('font:terminal'), fontAfter, 'index: the font is stored per design');
        t.includes(fontButton.textContent, '[', 'index: the button label follows the family');
    }

    /* ======================= blueprint.html ======================= */
    {
        const html = read(root, 'blueprint.html');
        const sections = dataSections(html) || [];
        const loaded = await loadPage(root, {
            page: 'blueprint.html',
            sections: sections,
            scripts: ['js/i18n.js', 'js/fonts.js', 'js/blueprint.js']
        });
        await loaded.site.ready;
        await tick();

        t.ok(!loaded.site.failure(), 'blueprint: every declared section loaded');
        t.deepEqual(loaded.requests.slice().sort(), sections.slice().sort(),
            'blueprint: it fetched exactly the sections it declared');

        /* ---- the dimension line ---- */
        const year = loaded.nodes.get('dimension-end-year');
        t.equal(textOf(year), String(new Date().getFullYear()),
            'blueprint: the dimension line ends on the current year');

        /* ---- translated markup ---- */
        const name = loaded.document.querySelector('[data-i18n="profile.name"]');
        t.equal(textOf(name), profile.tr.name, 'blueprint: the name comes from profile.json');

        const axis = loaded.document.querySelector('[data-i18n="blueprint.axisTitle"]');
        t.equal(textOf(axis), readJson(root, 'content/blueprint.json').tr.axisTitle,
            'blueprint: the axis title comes from blueprint.json');

        const firstParagraph = loaded.document.querySelector('[data-i18n-html="manifesto.0"]');
        t.equal(firstParagraph.innerHTML, manifesto.tr[0], 'blueprint: the first paragraph is painted as HTML');

        /* ---- the formula block, from the same file ---- */
        for (const key of ['tagClosed', 'tagOpen', 'sub', 'summary', 'simple', 'extended', 'step', 'explain']) {
            const node = loaded.document.querySelector('[data-i18n="formula.' + key + '"]');
            t.equal(textOf(node), formula.tr[key], 'blueprint: formula.' + key + ' matches content/formula.json');
        }
        t.equal(textOf(loaded.document.querySelector('[data-i18n="formula.legend.entropy"]')),
            formula.tr.legend.entropy, 'blueprint: the entropy legend matches');
        t.equal(textOf(loaded.document.querySelector('[data-i18n="formula.legend.chance"]')),
            formula.tr.legend.chance, 'blueprint: the chance legend matches');

        /* ---- switch to English ---- */
        loaded.document.querySelector('[data-lang-btn="en"]').click();
        await tick();

        t.equal(textOf(loaded.document.querySelector('[data-i18n="formula.simple"]')), formula.en.simple,
            'blueprint: the formula follows the language');
        t.equal(textOf(loaded.document.querySelector('[data-i18n="blueprint.axisTitle"]')),
            readJson(root, 'content/blueprint.json').en.axisTitle, 'blueprint: the axis title follows the language');
        t.equal(textOf(loaded.document.querySelector('[data-i18n="profile.name"]')), profile.en.name,
            'blueprint: the name follows the language');
    }

    /* ============ one source: both designs render the same text ============ */
    {
        const indexHtml = read(root, 'index.html');
        const blueprintHtml = read(root, 'blueprint.html');
        const terminalPage = await loadPage(root, {
            page: 'index.html',
            sections: dataSections(indexHtml) || [],
            scripts: ['js/i18n.js', 'js/fonts.js', 'js/terminal.js']
        });
        const blueprintPage = await loadPage(root, {
            page: 'blueprint.html',
            sections: dataSections(blueprintHtml) || [],
            scripts: ['js/i18n.js', 'js/fonts.js', 'js/blueprint.js']
        });
        await Promise.all([terminalPage.site.ready, blueprintPage.site.ready]);
        await tick();

        const fromTerminal = terminalPage.nodes.get('manifesto').innerHTML;
        const fromBlueprint = blueprintPage.document.querySelector('[data-i18n="formula.simple"]').textContent;

        t.includes(fromTerminal, fromBlueprint, 'both designs render the same formula text');
        t.includes(fromTerminal, formula.tr.tagClosed, 'the terminal block and blueprint agree on the tag');
    }
}
