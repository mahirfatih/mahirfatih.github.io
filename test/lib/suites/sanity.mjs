/* ==========================================================================
   sanity — the core domain, once over.
   Content parses, TR and EN carry the same shape, and every key a page asks
   for exists in the language it asks in. No browser, no HTTP.
   ========================================================================== */

import { CONTENT_PAGES, read, readJson, contentFiles, dataSections, i18nKeys, resolveStrict, stringLeaves, keyPaths } from '../site.mjs';
import { loadPage } from '../dom.mjs';

export const id = 'sanity';
export const title = 'content shape, TR/EN parity and key resolution';
export const scope = 'core domain once over';

const REQUIRED = {
    'profile.json': ['name', 'identity', 'version', 'workStart', 'codeStart', 'languages'],
    'formula.json': ['tagClosed', 'tagOpen', 'sub', 'summary', 'simple', 'extended', 'step', 'legend', 'explain'],
    'contact.json': ['prompt', 'ariaLabel', 'channelsNote'],
    'terminal.json': ['statusLeft', 'statusRight', 'manifestoVersion', 'logs', 'quote', 'prompt'],
    'blueprint.json': ['sheetLine', 'controls', 'theme', 'heroNote', 'scaleLabel', 'notesLabel'],
    'ui.json': ['skipLink', 'themeAria', 'fontToggle', 'langTr', 'langEn', 'switchAria']
};

function shape(node) {
    if (Array.isArray(node)) return 'array:' + node.length;
    if (node && typeof node === 'object') return Object.keys(node).sort().join(',');
    return typeof node;
}

export async function run(t, context) {
    const root = context.root;

    /* ---- every content file: two languages, same shape, no empty strings ---- */
    for (const file of contentFiles(root)) {
        const name = 'content/' + file;
        const data = readJson(root, name);

        const allowedTop = (file === 'profile.json' || file === 'contact.json') ? ['tr', 'en', 'meta'] : ['tr', 'en'];
        for (const key of Object.keys(data)) {
            t.ok(allowedTop.indexOf(key) !== -1, name + ' top-level key ' + key + ' is ' + allowedTop.join('/'));
        }
        t.ok(data.tr && data.en, name + ' has both tr and en');
        if (!data.tr || !data.en) continue;

        t.deepEqual(shape(data.tr), shape(data.en),
            name + ' tr and en have the same shape');

        for (const lang of ['tr', 'en']) {
            for (const leaf of stringLeaves(data[lang], lang)) {
                t.ok(leaf.value.trim() !== '', name + ' ' + leaf.path + ' is not empty');
            }
        }

        for (const key of REQUIRED[file] || []) {
            t.ok(data.tr[key] !== undefined, name + ' → ' + key + ' exists (tr)');
            t.ok(data.en[key] !== undefined, name + ' → ' + key + ' exists (en)');
        }
    }

    /* ---- the two content pages declare sections that exist as files ---- */
    const available = contentFiles(root).map(function (file) { return file.replace(/\.json$/, ''); });
    for (const page of CONTENT_PAGES) {
        const sections = dataSections(read(root, page)) || [];
        t.ok(sections.length >= 4, page + ' declares several content sections');
        for (const section of sections) {
            t.ok(available.indexOf(section) !== -1, page + ' section "' + section + '" has a content file');
        }
    }

    /* ---- every data-i18n key resolves in the language it is asked in ---- */
    for (const page of CONTENT_PAGES) {
        const html = read(root, page);
        const sections = dataSections(html) || [];
        const loaded = await loadPage(root, { page: page, sections: sections, scripts: ['js/i18n.js'] });
        await loaded.site.ready;
        t.ok(!loaded.site.failure(), page + ' loads every declared section');

        const keys = i18nKeys(html);
        t.ok(keys.length > 10, page + ' uses more than ten translated keys');
        for (const entry of keys) {
            for (const lang of ['tr', 'en']) {
                const strict = resolveStrict(loaded.site.data, entry.key, lang);
                t.ok(typeof strict === 'string' && strict.trim() !== '',
                    page + ' ' + lang + ' → ' + entry.key + ' exists');
            }
        }
    }

    /* ---- the revision date is one value, in the language-neutral meta block ---- */
    const profile = readJson(root, 'content/profile.json');
    t.ok(profile.meta && typeof profile.meta.rev === 'string', 'profile.meta.rev exists (one value, substituted via {REV})');
    t.ok(/^\d{4}-\d{2}-\d{2}$/.test(profile.meta.rev), 'profile.meta.rev is an ISO date');
    t.equal(profile.tr.rev, undefined, 'profile.tr carries no rev copy');
    t.equal(profile.en.rev, undefined, 'profile.en carries no rev copy');

    /* ---- the manifesto and the boot log stay in step across languages ---- */
    const manifesto = readJson(root, 'content/manifesto.json');
    t.equal(manifesto.tr.length, manifesto.en.length, 'manifesto paragraph counts match');
    t.ok(manifesto.tr.length >= 6, 'manifesto keeps at least six paragraphs');

    const terminal = readJson(root, 'content/terminal.json');
    t.equal(terminal.tr.logs.length, terminal.en.logs.length, 'boot log line counts match');

    /* ---- the formula carries both expressions and both legend lines ---- */
    const formula = readJson(root, 'content/formula.json');
    for (const lang of ['tr', 'en']) {
        t.includes(formula[lang].simple, 'f(x)', 'formula.' + lang + '.simple is the recursive form');
        t.includes(formula[lang].extended, 'T·ΔS', 'formula.' + lang + '.extended carries entropy');
        for (const symbol of ['entropy', 'chance']) {
            t.ok(formula[lang].legend[symbol], 'formula.' + lang + '.legend.' + symbol + ' exists');
        }
    }
    t.deepEqual(
        keyPaths(formula.tr, '').sort(),
        keyPaths(formula.en, '').sort(),
        'formula exposes the same keys in both languages'
    );
}
