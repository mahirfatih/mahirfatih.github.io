/* ==========================================================================
   i18n.js — ortak çekirdek
   Sorumlulukları: dil · tema · içerik dosyalarının yüklenmesi · metin basımı.
   Bu dosya tasarım bilmez; terminal.js ve blueprint.js yalnızca kendi işini yapar.
   ========================================================================== */
(function () {
    'use strict';

    var html = document.documentElement;

    var store = {
        get: function (key) {
            try { return localStorage.getItem(key); } catch (err) { return null; }
        },
        set: function (key, value) {
            try { localStorage.setItem(key, value); } catch (err) { /* private mode */ }
        }
    };

    /* ---------------- language ---------------- */
    var storedLang = store.get('lang');
    var lang = (storedLang === 'tr' || storedLang === 'en')
        ? storedLang
        : (html.getAttribute('data-lang') === 'en' ? 'en' : 'tr');

    /* ---------------- theme ---------------- */
    var storedTheme = store.get('theme');
    var prefersDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var theme = (storedTheme === 'dark' || storedTheme === 'light')
        ? storedTheme
        : (prefersDark ? 'dark' : 'light');

    /* Every design has its own theme button (terminal-theme-btn, ...); the
       standalone pages keep the bare id. All of them must report the state. */
    function themeButtons() {
        var buttons = document.querySelectorAll('button');
        var found = [];
        for (var i = 0; i < buttons.length; i++) {
            var id = buttons[i].getAttribute('id') || '';
            if (id.slice(-10) === '-theme-btn') found.push(buttons[i]);
        }
        if (!found.length) {
            var bare = document.getElementById('theme-btn');
            if (bare) found.push(bare);
        }
        return found;
    }

    /* A page that owns its palette (404.html is always dark) sets data-fixed-theme,
       so a stored light preference must not rewrite the attribute. */
    var fixedTheme = html.hasAttribute('data-fixed-theme');

    /* The browser chrome colour must match the chosen theme, not the OS one. */
    var THEME_META = {
        terminal: { light: '#f4f5f7', dark: '#0d1117' },
        blueprint: { light: '#e8edf0', dark: '#0f2a44' },
        editorial: { light: '#f6f7f9', dark: '#0b0f14' }
    };

    function paintThemeMeta(value) {
        var design = html.getAttribute('data-design') || 'terminal';
        var colors = THEME_META[design] || THEME_META.terminal;
        var color = colors[value === 'dark' ? 'dark' : 'light'];
        var metas = document.querySelectorAll('meta[name="theme-color"]');
        for (var m = 0; m < metas.length; m++) metas[m].setAttribute('content', color);
    }

    function applyTheme(value) {
        if (fixedTheme) value = 'dark';
        html.setAttribute('data-theme', value);
        var buttons = themeButtons();
        for (var b = 0; b < buttons.length; b++) buttons[b].setAttribute('aria-pressed', String(value === 'dark'));
        paintThemeMeta(value);
    }

    function setTheme(value, persist) {
        theme = value === 'dark' ? 'dark' : 'light';
        applyTheme(theme);
        if (persist !== false) store.set('theme', theme);
    }

    function toggleTheme() {
        setTheme(theme === 'dark' ? 'light' : 'dark');
    }

    /* ---------------- content ---------------- */
    var sections = (document.body.getAttribute('data-sections') || '')
        .split(',')
        .map(function (name) { return name.trim(); })
        .filter(Boolean);

    var data = Object.create(null);
    var failure = null;
    var listeners = [];

    /* The manifesto revision date lives once in profile.json (rev); content
       strings carry the {REV} token and resolve here. */
    function substitute(value) {
        if (typeof value !== 'string' || value.indexOf('{REV}') === -1) return value;
        var meta = data.profile && data.profile.meta;
        var rev = meta && typeof meta === 'object' ? meta.rev : '';
        return value.replace(/\{REV\}/g, rev === '' || rev == null ? '' : String(rev));
    }

    /* Language-neutral sections (meta) sit next to tr/en and are read as-is. */
    function lookup(path) {
        if (!path) return '';
        var parts = path.split('.');
        var root = data[parts[0]];
        if (!root) return '';
        if (root.meta && typeof root.meta === 'object') {
            var node = root.meta;
            for (var k = 2; k < parts.length && node != null; k++) node = node[parts[k]];
            if (node != null && typeof node !== 'object') return substitute(node);
        }
        /* A value that is the same in both languages lives once in base. */
        if (root.base && typeof root.base === 'object') {
            var neutral = root.base;
            for (var b = 1; b < parts.length && neutral != null; b++) neutral = neutral[parts[b]];
            if (neutral != null && typeof neutral !== 'object') return substitute(neutral);
        }
        var order = lang === 'tr' ? ['tr', 'en'] : ['en', 'tr'];
        for (var i = 0; i < order.length; i++) {
            var branch = root[order[i]];
            for (var j = 1; j < parts.length && branch != null; j++) branch = branch[parts[j]];
            if (branch != null && typeof branch !== 'object') return substitute(branch);
        }
        return '';
    }

    function t(path, fallback) {
        var value = lookup(path);
        return value === '' ? (fallback == null ? '' : fallback) : value;
    }

    function paint() {
        var i, node, key, value;

        var textNodes = document.querySelectorAll('[data-i18n]');
        for (i = 0; i < textNodes.length; i++) {
            node = textNodes[i];
            value = lookup(node.getAttribute('data-i18n'));
            if (value !== '') node.textContent = value;
        }

        var htmlNodes = document.querySelectorAll('[data-i18n-html]');
        for (i = 0; i < htmlNodes.length; i++) {
            node = htmlNodes[i];
            value = lookup(node.getAttribute('data-i18n-html'));
            if (value !== '') node.innerHTML = value;
        }

        var ariaNodes = document.querySelectorAll('[data-i18n-aria]');
        for (i = 0; i < ariaNodes.length; i++) {
            node = ariaNodes[i];
            value = lookup(node.getAttribute('data-i18n-aria'));
            if (value !== '') node.setAttribute('aria-label', value);
        }

        // language buttons reflect the active language
        var langButtons = document.querySelectorAll('[data-lang-btn]');
        for (i = 0; i < langButtons.length; i++) {
            node = langButtons[i];
            key = node.getAttribute('data-lang-btn');
            node.setAttribute('aria-pressed', String(key === lang));
            node.classList.toggle('active', key === lang);
        }
    }

    function notify() {
        for (var i = 0; i < listeners.length; i++) listeners[i](lang, data);
    }

    function onChange(handler) {
        listeners.push(handler);
        if (typeof handler === 'function') handler(lang, data);
    }

    function setLang(next) {
        if (next !== 'tr' && next !== 'en' || next === lang) return;
        lang = next;
        html.setAttribute('data-lang', lang);
        html.setAttribute('lang', lang);
        store.set('lang', lang);
        paint();
        notify();
    }

    function loadSection(name) {
        return fetch('/content/' + encodeURIComponent(name) + '.json', { cache: 'no-cache' })
            .then(function (response) {
                if (!response.ok) throw new Error(name + ' → HTTP ' + response.status);
                return response.json();
            })
            .then(function (json) { data[name] = json; });
    }

    /* ---------------- wire the static controls ---------------- */
    function bindControls() {
        var langButtons = document.querySelectorAll('[data-lang-btn]');
        for (var i = 0; i < langButtons.length; i++) {
            (function (button) {
                button.addEventListener('click', function () {
                    setLang(button.getAttribute('data-lang-btn'));
                });
            })(langButtons[i]);
        }

        var controls = themeButtons();
        for (var t = 0; t < controls.length; t++) {
            (function (button) { button.addEventListener('click', toggleTheme); })(controls[t]);
        }
    }

    /* ---------------- failure notice ---------------- */
    function showFailure(err) {
        failure = err;
        // The SPA has one <main> per panel; write the notice into the visible one.
        var main = document.querySelector('[role="tabpanel"]:not([hidden]) main') ||
            document.querySelector('[id$="-main"]');
        if (!main) return;
        var note = document.createElement('div');
        note.className = 'content-error';
        note.setAttribute('role', 'alert');
        note.textContent = 'İçerik yüklenemedi (' + err.message + '). '
            + 'Sayfayı yenileyin ya da bağlantınızı kontrol edin. '
            + 'Content could not be loaded. Please refresh.';
        main.insertBefore(note, main.firstChild);
    }

    /* ---------------- boot ---------------- */
    html.setAttribute('data-lang', lang);
    html.setAttribute('lang', lang);
    applyTheme(theme);
    bindControls();

    var ready = Promise.all(sections.map(loadSection))
        .catch(function (err) { showFailure(err); })
        .then(function () {
            paint();
            notify();
        });

    /* Shared manifesto markup: <p> per paragraph, the core principle after
       the second one. The formula block itself is design-specific markup
       so the caller passes its renderer; leadClass marks the first <p>. */
    function manifestoHtml(paragraphs, block, leadClass) {
        if (!Array.isArray(paragraphs)) return '';
        return paragraphs.map(function (text, i) {
            var cls = (i === 0 && leadClass) ? ' class="' + leadClass + '"' : '';
            var p = '<p' + cls + '>' + text + '</p>';
            if (i === 1) p += block;
            return p;
        }).join('');
    }
    /* The contact channel list lives once in contact.json (meta.channels). */
    /* A content section for the active language, with the language-neutral
       base merged underneath: Site.section('formula').simple always works. */
    function section(name) {
        var root = data[name];
        if (!root) return null;
        return Object.assign({}, root.base || {}, root[lang] || {});
    }

    function channels() {
        var root = data.contact;
        var meta = root && root.meta;
        return (meta && Array.isArray(meta.channels)) ? meta.channels : [];
    }
    /* One boot call for the design scripts: repaint when the content lands and
       again on every language change. */
    function boot(render) {
        ready.then(function () { render(lang); });
        onChange(function (next) { render(next); });
    }

    window.Site = {
        ready: ready,
        t: t,
        data: data,
        get lang() { return lang; },
        setLang: setLang,
        theme: function () { return theme; },
        setTheme: setTheme,
        toggleTheme: toggleTheme,
        onChange: onChange,
        themeColor: function (design, value) {
            var colors = THEME_META[design] || THEME_META.terminal;
            return colors[value === 'dark' ? 'dark' : 'light'];
        },
        failure: function () { return failure; },
        // shared helpers used by the design scripts (esc is the HTML-attr-safe one)
        byId: function (id) { return document.getElementById(id); },
        manifestoHtml: manifestoHtml,
        boot: boot,
        channels: channels,
        store: store,
        section: section,
        esc: function (value) {
            return String(value == null ? '' : value)
                .replace(/&/g, '&amp;').replace(/</g, '&lt;')
                .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }
    };
}());
