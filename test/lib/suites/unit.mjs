/* ==========================================================================
   unit — the shipped functions, fed synthetic input.
   No content files, no network: each case hands terminal.js / fonts.js /
   blueprint.js / i18n.js a made-up Site and checks what it writes. This is
   where edge cases live (missing data, unknown tokens, the last font).
   ========================================================================== */

import { runScripts, tick } from '../dom.mjs';

export const id = 'unit';
export const title = 'render functions and toggles on synthetic input';
export const scope = 'isolated logic';

let ROOT = '.';

function fakeSite(data, lang) {
    const site = {
        lang: lang || 'tr',
        data: data || {},
        ready: Promise.resolve(),
        handlers: [],
        onChange: function (handler) {
            site.handlers.push(handler);
            handler(site.lang, site.data);
        },
        emit: function (nextLang) {
            if (nextLang) site.lang = nextLang;
            site.handlers.forEach(function (handler) { handler(site.lang, site.data); });
        },
        t: function (key, fallback) {
            const parts = String(key).split('.');
            let node = site.data[parts[0]] && site.data[parts[0]][site.lang];
            for (let i = 1; i < parts.length && node != null; i++) node = node[parts[i]];
            return node == null ? (fallback || '') : node;
        }
    };
    return site;
}

const MANIFESTO = { tr: ['bir', 'iki', 'üç'], en: ['one', 'two', 'three'] };

const FORMULA = {
    tr: {
        tagClosed: 'KAPALI', tagOpen: 'AÇIK', sub: 'alt', summary: 'detaylar',
        simple: 'f(x) = f(x − y) + y', extended: 'f(x) ≈ α·f(x−y)',
        step: 'İnsan Hâli',
        legend: { entropy: '−T·ΔS — entropi', chance: 'σ·ε(x) — şans' },
        explain: 'açıklama'
    },
    en: {
        tagClosed: 'CLOSED', tagOpen: 'OPEN', sub: 'sub', summary: 'details',
        simple: 'f(x) = f(x − y) + y', extended: 'f(x) ≈ α·f(x−y)',
        step: 'Human State',
        legend: { entropy: '−T·ΔS — entropy', chance: 'σ·ε(x) — chance' },
        explain: 'explanation'
    }
};

function terminalData(overrides) {
    return Object.assign({
        profile: { tr: { workStart: 1995, codeStart: 1998 }, en: { workStart: 1995, codeStart: 1998 } },
        terminal: {
            tr: { logs: ['a {WORK_YEARS}', 'b {CODE_YEARS}', 'c {NOW}'] },
            en: { logs: ['a {WORK_YEARS}', 'b {CODE_YEARS}', 'c {NOW}'] }
        },
        manifesto: MANIFESTO,
        formula: FORMULA
    }, overrides || {});
}

function decorateSite(site, sandbox) {
    site.byId = function (id) { return sandbox.document.getElementById(id); };
    site.esc = function (value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    };
    site.section = function (name) {
        const root = site.data[name];
        if (!root) return null;
        return Object.assign({}, root.base || {}, root[site.lang] || {});
    };
    site.boot = function (render) {
        site.ready.then(function () { render(site.lang); });
        site.onChange(function (next) { render(next); });
    };
    site.manifestoHtml = function (paragraphs, block, leadClass) {
        if (!Array.isArray(paragraphs)) return '';
        return paragraphs.map(function (text, i) {
            var cls = (i === 0 && leadClass) ? ' class="' + leadClass + '"' : '';
            var p = '<p' + cls + '>' + text + '</p>';
            if (i === 1) p += block;
            return p;
        }).join('');
    };
}
async function renderTerminal(data, lang) {
    const site = fakeSite(data, lang);
    /* the SPA ids carry the design prefix; the suite renders that page shape */
    const loaded = await runScripts(ROOT, ['js/terminal.js'], {
        html: '<html data-lang="tr"><body data-sections=""><main id="terminal-main">' +
            '<div id="terminal-system-logs"></div><div id="terminal-manifesto"></div>' +
            '</main></body></html>',
        sandbox: { Site: site },
        decorate: function (sandbox) { decorateSite(site, sandbox); }
    });
    await tick();
    return { site: site, loaded: loaded, logs: loaded.nodes.get('terminal-system-logs'), body: loaded.nodes.get('terminal-manifesto') };
}

export async function run(t, context) {
    const root = context.root;
    ROOT = root;
    const year = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Istanbul', year: 'numeric' })
        .format(new Date()));
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit' })
        .formatToParts(new Date());
    const month = parts.filter(function (p) { return p.type === 'year'; })[0].value + '-' +
        parts.filter(function (p) { return p.type === 'month'; })[0].value;

    /* ================= terminal.js — tokens ================= */
    {
        const view = await renderTerminal(terminalData());
        const html = view.logs.innerHTML;

        t.ok(html.indexOf('{' + 'WORK_YEARS' + '}') === -1, 'terminal: no unfilled {WORK_YEARS} token');
        t.ok(html.indexOf('{' + 'CODE_YEARS' + '}') === -1, 'terminal: no unfilled {CODE_YEARS} token');
        t.ok(html.indexOf('{' + 'NOW' + '}') === -1, 'terminal: no unfilled {NOW} token');
        t.includes(html, 'a ' + String(year - 1995), 'terminal: WORK_YEARS derives from profile.workStart');
        t.includes(html, 'b ' + String(year - 1998), 'terminal: CODE_YEARS derives from profile.codeStart');
        t.includes(html, 'c ' + month, 'terminal: NOW is the current YYYY-MM in Istanbul');
        t.equal(view.logs.innerHTML.split('<div>').length - 1, 3, 'terminal: one div per boot log line');
    }

    /* ================= terminal.js — escaping ================= */
    {
        const data = terminalData();
        data.terminal.tr.logs = ['<script>alert(1)</script>', 'a & b', 'x {UNKNOWN} y'];
        const view = await renderTerminal(data);

        t.excludes(view.logs.innerHTML, '<script>', 'terminal: a log line cannot inject a tag');
        t.includes(view.logs.innerHTML, '&lt;script&gt;', 'terminal: < is escaped in a log line');
        t.includes(view.logs.innerHTML, 'a &amp; b', 'terminal: & is escaped in a log line');
        t.includes(view.logs.innerHTML, '{UNKNOWN}', 'terminal: an unknown token is left alone');
    }

    /* ================= terminal.js — the formula block ================= */
    {
        const view = await renderTerminal(terminalData());
        const html = view.body.innerHTML;
        const paragraphs = html.split('</p>');
        const blockAt = html.indexOf('formula-block');
        const secondEnd = html.indexOf('</p>', html.indexOf('</p>') + 1);

        t.ok(blockAt > -1, 'terminal: the formula block is rendered');
        t.ok(blockAt > secondEnd, 'terminal: the block comes after the second paragraph');
        t.ok(html.indexOf('formula-block', blockAt + 1) === -1, 'terminal: the block appears exactly once');
        t.equal(html.split('<p>').length - 1, 3, 'terminal: one top-level <p> per manifesto paragraph');

        for (const key of ['tagClosed', 'tagOpen', 'sub', 'summary', 'simple', 'extended', 'step', 'explain']) {
            t.includes(html, FORMULA.tr[key], 'terminal: formula.' + key + ' reaches the page');
        }
        t.includes(html, 'formula-legend', 'terminal: the legend is rendered');
        t.includes(html, FORMULA.tr.legend.entropy, 'terminal: legend.entropy is shown');
        t.includes(html, FORMULA.tr.legend.chance, 'terminal: legend.chance is shown');
        t.excludes(html, FORMULA.tr.legend.memory, 'terminal: the legend stays at two rows');
    }

    /* ================= terminal.js — missing data ================= */
    {
        const noFormula = await renderTerminal(terminalData({ formula: undefined }));
        t.ok(noFormula.body.innerHTML.indexOf('bir') > -1, 'terminal: manifesto still renders without formula data');
        t.ok(noFormula.body.innerHTML.indexOf('formula-block') === -1, 'terminal: no empty formula shell without data');
        t.includes(noFormula.logs.innerHTML, 'a ', 'terminal: boot logs still render without formula data');

        const empty = await renderTerminal({});
        t.equal(empty.body.innerHTML, '', 'terminal: empty data renders nothing');
        t.equal(empty.logs.innerHTML, '', 'terminal: empty data renders no logs');

        /* the render must not cache the empty state: content arriving later paints */
        empty.site.data.manifesto = MANIFESTO;
        empty.site.data.terminal = { tr: { logs: ['sonradan'] } };
        empty.site.emit();
        t.includes(empty.body.innerHTML, 'bir', 'terminal: a late manifesto is painted, not cached as empty');
        t.includes(empty.logs.innerHTML, 'sonradan', 'terminal: late boot logs are painted');
    }

    /* ================= terminal.js — language ================= */
    {
        const view = await renderTerminal(terminalData());
        view.site.emit('en');
        t.includes(view.body.innerHTML, 'one', 'terminal: switching to en repaints the manifesto');
        t.excludes(view.body.innerHTML, '<p>bir</p>', 'terminal: the tr paragraph is gone after the switch');
        t.includes(view.body.innerHTML, FORMULA.en.tagClosed, 'terminal: the formula follows the language');
    }

    /* ================= fonts.js — cycling and storage ================= */
    {
        const html = '<html data-lang="tr" data-font="jetbrains" data-design="terminal"><body data-sections="">' +
            '<button type="button" id="terminal-font-btn" data-font-compact>JetBrains</button></body></html>';
        const store = new Map();
        const site = fakeSite({ ui: { tr: { fontToggle: 'Yazı tipini değiştir' }, en: { fontToggle: 'Change font' } } });
        const loaded = await runScripts(root, ['js/fonts.js'], {
            html: html,
            sandbox: {
                Site: site,
                localStorage: {
                    getItem: function (key) { return store.has(key) ? store.get(key) : null; },
                    setItem: function (key, value) { store.set(key, String(value)); },
                    removeItem: function (key) { store.delete(key); }
                }
            }
        });
        const fonts = loaded.sandbox.Fonts;
        const button = loaded.nodes.get('terminal-font-btn');

        t.ok(Array.isArray(fonts.list) && fonts.list.length === 29, 'fonts: the list has 29 families');
        t.equal(new Set(fonts.list.map(function (f) { return f.id; })).size, 29, 'fonts: every id is unique');
        t.equal(fonts.current, 'jetbrains', 'fonts: terminal opens on JetBrains');
        t.includes(button.textContent, 'JetBrains', 'fonts: the button shows the active family');

        fonts.cycle();
        t.equal(fonts.current, 'cousine', 'fonts: one click moves to the next family');
        t.equal(store.get('font:terminal'), 'cousine', 'fonts: the choice is stored per design');

        for (let i = 0; i < 28; i++) fonts.cycle();
        t.equal(fonts.current, 'jetbrains', 'fonts: cycling wraps from the last family to the first');

        t.includes(button.getAttribute('aria-label'), 'Yazı tipini değiştir', 'fonts: the aria-label comes from ui.json');
    }

    /* ================= fonts.js — designs keep their own choice ================= */
    {
        const html = '<html data-lang="tr" data-font="plexsans" data-design="blueprint"><body data-sections=""></body></html>';
        const store = new Map([['font:terminal', 'hack'], ['font', 'maple']]);
        const site = fakeSite({ ui: { tr: { fontToggle: 'Yazı tipini değiştir' } } });
        const loaded = await runScripts(root, ['js/fonts.js'], {
            html: html,
            ids: ['font-btn'],
            sandbox: {
                Site: site,
                localStorage: {
                    getItem: function (key) { return store.has(key) ? store.get(key) : null; },
                    setItem: function (key, value) { store.set(key, String(value)); },
                    removeItem: function (key) { store.delete(key); }
                }
            }
        });

        t.equal(loaded.sandbox.Fonts.current, 'plexsans', 'fonts: blueprint ignores the terminal choice');
        t.equal(loaded.document.documentElement.getAttribute('data-font'), 'plexsans', 'fonts: blueprint keeps Plex Sans');
    }

    /* ================= fonts.js — legacy key carries over, terminal only ================= */
    {
        const html = '<html data-lang="tr" data-font="jetbrains" data-design="terminal"><body data-sections=""></body></html>';
        const store = new Map([['font', 'maple']]);
        const site = fakeSite({ ui: { tr: { fontToggle: 'Yazı tipini değiştir' } } });
        const loaded = await runScripts(root, ['js/fonts.js'], {
            html: html,
            ids: ['font-btn'],
            sandbox: {
                Site: site,
                localStorage: {
                    getItem: function (key) { return store.has(key) ? store.get(key) : null; },
                    setItem: function (key, value) { store.set(key, String(value)); },
                    removeItem: function (key) { store.delete(key); }
                }
            }
        });

        t.equal(loaded.sandbox.Fonts.current, 'maple', 'fonts: the old shared key is carried over once');
        t.equal(store.get('font:terminal'), 'maple', 'fonts: the carried-over value is written to the design key');
    }

    /* ================= blueprint.js — the dimension year ================= */
    {
        const site = fakeSite({});
        const loaded = await runScripts(root, ['js/blueprint.js'], {
            html: '<html data-lang="tr"><body data-sections=""><main id="blueprint-main">' +
                '<span id="blueprint-dimension-end-year"></span></main></body></html>',
            sandbox: { Site: site },
            decorate: function (sandbox) { decorateSite(site, sandbox); }
        });
        await tick();
        t.equal(loaded.nodes.get('blueprint-dimension-end-year').textContent, String(new Date().getFullYear()),
            'blueprint: the dimension line ends on the current year');
    }

    /* ================= i18n.js — fallback, guards, theme ================= */
    {
        const html = '<html data-lang="tr"><body data-sections=""></body></html>';
        /* the standalone pages still carry the bare id; the fallback must keep them working */
        const loaded = await runScripts(root, ['js/i18n.js'], {
            html: html,
            ids: ['theme-btn'],
            sandbox: {
                fetch: async function () {
                    return {
                        ok: true, status: 200,
                        json: async function () { return { tr: { only: 'sadece türkçe' }, en: {} }; }
                    };
                }
            }
        });
        const site = loaded.sandbox.Site;
        await site.ready;
        site.data.ui = { tr: { only: 'sadece türkçe' }, en: {} };

        t.equal(site.t('ui.only'), 'sadece türkçe', 'i18n: a tr value resolves');
        site.setLang('en');
        t.equal(site.t('ui.only'), 'sadece türkçe', 'i18n: a missing en value falls back to tr');
        t.equal(site.t('ui.missing', 'yedek'), 'yedek', 'i18n: the fallback argument is used for an unknown key');
        t.equal(site.t('ui.missing'), '', 'i18n: an unknown key without a fallback is empty');

        const before = site.lang;
        site.setLang('de');
        t.equal(site.lang, before, 'i18n: an unsupported language is ignored');
        t.equal(loaded.document.documentElement.getAttribute('lang'), 'en', 'i18n: <html lang> follows the language');

        site.setTheme('dark');
        t.equal(loaded.document.documentElement.getAttribute('data-theme'), 'dark', 'i18n: setTheme paints data-theme');
        t.equal(loaded.nodes.get('theme-btn').getAttribute('aria-pressed'), 'true', 'i18n: the theme button reports its state');
        site.toggleTheme();
        t.equal(loaded.document.documentElement.getAttribute('data-theme'), 'light', 'i18n: toggleTheme flips the theme');
    }

    /* ================= i18n.js — a failed fetch is surfaced ================= */
    {
        const html = '<html data-lang="tr"><body data-sections="ui"></body></html>';
        const loaded = await runScripts(root, ['js/i18n.js'], {
            html: html,
            ids: ['main'],
            sandbox: {
                fetch: async function () { return { ok: false, status: 503 }; }
            }
        });
        await loaded.sandbox.Site.ready;
        t.ok(loaded.sandbox.Site.failure(), 'i18n: a failed content request is recorded');
        t.includes(String(loaded.sandbox.Site.failure().message), 'HTTP 503', 'i18n: the failure carries the status');
    }
}
