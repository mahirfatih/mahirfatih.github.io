/* ==========================================================================
   integration — the real scripts, the real content, wired together.
   i18n.js loads the sections the SPA declares; terminal.js, blueprint.js and
   editorial.js render their panels; the formula text is compared against
   content/formula.json. That comparison is the single-source contract.
   ========================================================================== */

import { read, readJson, dataSections, panel, stripTags } from '../site.mjs';
import { loadPage, tick } from '../dom.mjs';

export const id = 'integration';
export const title = 'i18n + design scripts + content, end to end in-process';
export const scope = 'modules wired together';

function textOf(node) {
    return node ? String(node.textContent || '').trim() : '';
}

/* The rendered value for a language: the language layer, with the
   language-neutral base underneath (the same merge i18n.lookup performs). */
function effective(section, lang) {
    if (!section || !section[lang]) return section;
    return Object.assign({}, section.base || {}, section[lang]);
}

export async function run(t, context) {
    const root = context.root;
    const manifesto = readJson(root, 'content/manifesto.json');
    const terminal = readJson(root, 'content/terminal.json');
    const formula = readJson(root, 'content/formula.json');
    const profile = readJson(root, 'content/profile.json');

    const html = read(root, 'index.html');
    const sections = dataSections(html) || [];
    const loaded = await loadPage(root, {
        page: 'index.html',
        sections: sections,
        scripts: ['js/i18n.js', 'js/fonts.js', 'js/terminal.js', 'js/blueprint.js', 'js/editorial.js']
    });
    await loaded.site.ready;
    await tick();

    t.ok(!loaded.site.failure(), 'index: every declared section loaded');
    t.deepEqual(loaded.requests.slice().sort(), sections.slice().sort(),
        'index: it fetched exactly the sections it declared');

    /* ======================= terminal panel ======================= */
    {
        const logs = loaded.nodes.get('terminal-system-logs');
        const lines = logs.innerHTML.split('<div>').length - 1;
        t.equal(lines, terminal.tr.logs.length, 'index: one log line per content entry');
        t.excludes(logs.innerHTML, '{', 'index: no unfilled token is left in the log');
        t.includes(logs.innerHTML, String(new Date().getFullYear() - profile.tr.codeStart),
            'index: the code-years figure is derived from profile');

        const body = loaded.nodes.get('terminal-manifesto');
        const paragraphs = body.innerHTML.split('<p>').length - 1;
        t.equal(paragraphs, manifesto.tr.length, 'index: one top-level paragraph per manifesto entry');
        t.includes(body.innerHTML, manifesto.tr[0].slice(0, 40), 'index: the first paragraph is painted');
        t.includes(body.innerHTML, '<em>blockchain</em>', 'index: inline <em> markup survives');
        t.includes(body.innerHTML, '<strong>', 'index: inline <strong> markup survives');
        t.excludes(body.innerHTML, '&lt;strong&gt;', 'index: manifesto markup is not double-escaped');

        const blockAt = body.innerHTML.indexOf('formula-block');
        t.ok(blockAt > -1, 'index: the formula block is present');
        t.equal(body.innerHTML.split('formula-block').length - 1, 1, 'index: the formula block appears once');
        t.ok(blockAt > body.innerHTML.indexOf('</p>', body.innerHTML.indexOf('</p>') + 1),
            'index: the formula block follows the second paragraph');

        for (const key of ['tagClosed', 'tagOpen', 'sub', 'summary', 'simple', 'extended', 'step', 'explain']) {
            t.includes(body.innerHTML, effective(formula, 'tr')[key], 'index: formula.' + key + ' matches content/formula.json');
        }

        const version = loaded.document.querySelector('[data-i18n="profile.version"]');
        t.equal(textOf(version), effective(profile, 'tr').version, 'index: the version badge comes from profile.json');

        const skip = loaded.document.querySelector('[data-i18n="ui.skipLink"]');
        t.equal(textOf(skip), readJson(root, 'content/ui.json').tr.skipLink, 'index: the skip link is translated');
    }

    /* ======================= blueprint panel ======================= */
    {
        const year = loaded.nodes.get('blueprint-dimension-end-year');
        t.equal(textOf(year), String(new Date().getFullYear()),
            'blueprint: the dimension line ends on the current year');

        const name = loaded.document.querySelector('[data-i18n="profile.name"]');
        t.equal(textOf(name), effective(profile, 'tr').name, 'blueprint: the name comes from profile.json');

        const axis = loaded.document.querySelector('[data-i18n="blueprint.axisTitle"]');
        t.equal(textOf(axis), readJson(root, 'content/blueprint.json').tr.axisTitle,
            'blueprint: the axis title comes from blueprint.json');

        const firstParagraph = loaded.document.querySelector('[data-i18n-html="manifesto.0"]');
        t.equal(firstParagraph.innerHTML, manifesto.tr[0], 'blueprint: the first paragraph is painted as HTML');

        for (const key of ['tagClosed', 'tagOpen', 'sub', 'summary', 'simple', 'extended', 'step', 'explain']) {
            const node = loaded.document.querySelector('[data-i18n="formula.' + key + '"]');
            t.equal(textOf(node), effective(formula, 'tr')[key], 'blueprint: formula.' + key + ' matches content/formula.json');
        }
        t.equal(textOf(loaded.document.querySelector('[data-i18n="formula.legend.entropy"]')),
            effective(formula, 'tr').legend.entropy, 'blueprint: the entropy legend matches');
        t.equal(textOf(loaded.document.querySelector('[data-i18n="formula.legend.chance"]')),
            effective(formula, 'tr').legend.chance, 'blueprint: the chance legend matches');

        const quote = loaded.nodes.get('blueprint-epigraph-text');
        t.equal(textOf(quote), terminal.tr.quote, 'blueprint: the Kafka homage uses the shared quote');
    }

    /* ======================= editorial panel ======================= */
    {
        const body = loaded.nodes.get('editorial-manifesto-body');
        t.ok(body && body.innerHTML.length > 100, 'editorial: the manifesto panel is painted');
        t.equal(textOf(loaded.nodes.get('editorial-epigraph-text')), terminal.tr.quote,
            'editorial: the epigraph uses the same quote');
        t.ok(loaded.nodes.get('editorial-contact-grid').innerHTML.indexOf('github.com') !== -1,
            'editorial: the contact cards are painted');
        t.ok(loaded.nodes.get('editorial-stack-list').innerHTML.indexOf('<li>') !== -1,
            'editorial: the stack chips are painted');
        t.equal(textOf(loaded.nodes.get('editorial-stat-code')),
            String(new Date().getFullYear() - profile.tr.codeStart) + '+',
            'editorial: the code stat is derived from profile');
    }

    /* ======================= revision date ======================= */
    {
        const rev = profile.meta && profile.meta.rev;
        t.ok(typeof rev === 'string' && rev.length > 0, 'profile: meta.rev is present (one value)');
        const sheet = loaded.document.querySelector('[data-i18n="blueprint.sheetLine"]');
        const hero = loaded.document.querySelector('[data-i18n="blueprint.heroNote"]');
        const note = loaded.document.querySelector('[data-i18n="editorial.manifestoNote"]');
        t.includes(textOf(sheet), rev, 'blueprint: the sheet line carries the resolved rev date');
        t.includes(textOf(hero), rev, 'blueprint: the scale note carries the resolved rev date');
        t.includes(textOf(note), rev, 'editorial: the manifesto note carries the resolved rev date');
        t.excludes(textOf(sheet), '{REV}', 'blueprint: no unresolved {REV} token is left');
        t.excludes(textOf(note), '{REV}', 'editorial: no unresolved {REV} token is left');
    }

    /* ======================= language switch ======================= */
    {
        const en = loaded.document.querySelector('[data-lang-btn="en"]');
        en.click();
        await tick();

        t.equal(loaded.document.documentElement.getAttribute('data-lang'), 'en', 'index: the switch sets data-lang');
        t.equal(loaded.document.documentElement.getAttribute('lang'), 'en', 'index: the switch sets <html lang>');
        t.equal(loaded.store.get('lang'), 'en', 'index: the language is persisted');
        t.includes(loaded.nodes.get('terminal-manifesto').innerHTML, manifesto.en[0].slice(0, 40),
            'index: the terminal manifesto repaints in English');
        t.includes(loaded.nodes.get('terminal-manifesto').innerHTML, effective(formula, 'en').tagClosed,
            'index: the formula repaints in English');
        t.excludes(loaded.nodes.get('terminal-manifesto').innerHTML, effective(formula, 'tr').tagClosed,
            'index: no Turkish formula tag is left behind');
        t.includes(loaded.nodes.get('terminal-system-logs').innerHTML, 'years',
            'index: the boot log repaints in English');
        t.equal(textOf(loaded.document.querySelector('[data-i18n="formula.simple"]')), effective(formula, 'en').simple,
            'blueprint: the formula follows the language');
        t.equal(textOf(loaded.nodes.get('editorial-epigraph-text')), terminal.en.quote,
            'editorial: the epigraph follows the language');

        const enButton = loaded.document.querySelector('[data-lang-btn="en"]');
        const trButton = loaded.document.querySelector('[data-lang-btn="tr"]');
        t.equal(enButton.getAttribute('aria-pressed'), 'true', 'index: the active language is pressed');
        t.equal(trButton.getAttribute('aria-pressed'), 'false', 'index: the other language is not pressed');
    }

    /* ======================= theme ======================= */
    {
        /* i18n.js wires every design's theme button, so find them by id suffix
           the way the script does, without relying on the selector engine. */
        const themeButtons = [];
        for (const button of loaded.document.querySelectorAll('button')) {
            if ((button.getAttribute('id') || '').slice(-10) === '-theme-btn') themeButtons.push(button);
        }
        t.equal(themeButtons.length, 3, 'index: every design has a theme button');
        const themeButton = themeButtons[0];
        t.ok(themeButton !== null, 'index: a design theme button exists');
        const before = loaded.document.documentElement.getAttribute('data-theme');
        themeButton.click();
        const after = loaded.document.documentElement.getAttribute('data-theme');
        t.ok(before !== after, 'index: the theme button flips the theme');
        t.equal(themeButton.getAttribute('aria-pressed'), String(after === 'dark'),
            'index: the theme button reports the new state');
        t.equal(loaded.store.get('theme'), after, 'index: the theme is persisted');
    }

    /* ======================= font ======================= */
    {
        const buttons = loaded.document.querySelectorAll('button');
        let fontButton = null;
        for (const button of buttons) {
            if ((button.getAttribute('id') || '').slice(-9) === '-font-btn') { fontButton = button; break; }
        }
        t.ok(fontButton !== null, 'index: a design font button exists');
        const fontBefore = loaded.document.documentElement.getAttribute('data-font');
        fontButton.click();
        const fontAfter = loaded.document.documentElement.getAttribute('data-font');
        t.ok(fontBefore !== fontAfter, 'index: the font button changes the family');
        t.equal(loaded.store.get('font:terminal'), fontAfter, 'index: the font is stored per design');
        t.ok(fontButton.textContent.trim() !== '' && fontButton.textContent.indexOf('[') === -1,
            'index: the compact button shows only the family name');
    }

    /* ============ one source: all three panels render the same formula ============ */
    {
        const fromTerminal = loaded.nodes.get('terminal-manifesto').innerHTML;
        const fromBlueprint = textOf(loaded.document.querySelector('[data-i18n="formula.simple"]'));
        t.includes(fromTerminal, fromBlueprint, 'all designs render the same formula text');
        t.includes(fromTerminal, effective(formula, 'en').tagClosed, 'the terminal block and blueprint agree on the tag');
        t.includes(stripTags(loaded.nodes.get('editorial-manifesto-body').innerHTML), effective(formula, 'en').simple,
            'the editorial panel renders the same shared formula text');
    }
}
