/* ==========================================================================
   fonts.js — ortak yazı tipi alt sistemi
   29 yazı tipi, tek liste; her tasarım kendi seçimini ayrı anahtarla hatırlar.
   Varsayılan tasarıma göre farklıdır (data-font) ve tema başına saklanır.
   ========================================================================== */
(function () {
    'use strict';

    var html = document.documentElement;

    function fontButton() {
        var buttons = document.querySelectorAll('button');
        for (var i = 0; i < buttons.length; i++) {
            var id = buttons[i].getAttribute('id') || '';
            if (id.slice(-9) === '-font-btn') return buttons[i];
        }
        return document.getElementById('font-btn');
    }

    var MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

    // id, LABEL and the CSS stack must stay in sync with css/base.css
    var FONTS = [
        { id: 'jetbrains',  label: 'JetBrains',      stack: '"JetBrains Mono", ' + MONO },
        { id: 'cousine',    label: 'Cousine',         stack: '"Cousine", ' + MONO },
        { id: 'cascadia',   label: 'Cascadia',        stack: '"Cascadia Code", ' + MONO },
        { id: 'firacode',   label: 'Fira Code',       stack: '"Fira Code", ' + MONO },
        { id: 'hack',       label: 'Hack',            stack: '"Hack", ' + MONO },
        { id: 'victor',     label: 'Victor Mono',     stack: '"Victor Mono", ' + MONO },
        { id: 'plex',       label: 'Plex Mono',       stack: '"IBM Plex Mono", ' + MONO },
        { id: 'inconsolata',label: 'Inconsolata',     stack: '"Inconsolata", ' + MONO },
        { id: 'maple',      label: 'Maple Mono',      stack: '"Maple Mono", ' + MONO },
        { id: 'geist',      label: 'Geist Mono',      stack: '"Geist Mono", ' + MONO },
        { id: 'departure',  label: 'Departure Mono',  stack: '"Departure Mono", ' + MONO },
        { id: 'tiny5',      label: 'Tiny5',           stack: '"Tiny5", ' + MONO },
        { id: 'monaspace',  label: 'Monaspace',       stack: '"Monaspace Argon", ' + MONO },
        { id: 'commit',     label: 'Commit Mono',     stack: '"Commit Mono", ' + MONO },
        { id: 'sourcecode', label: 'Source Code',     stack: '"Source Code Pro", ' + MONO },
        { id: 'martian',    label: 'Martian Mono',    stack: '"Martian Mono", ' + MONO },
        { id: 'space',      label: 'Space Mono',      stack: '"Space Mono", ' + MONO },
        { id: 'atkinson',   label: 'Atkinson',        stack: '"Atkinson Hyperlegible Mono", ' + MONO },
        { id: 'intelone',   label: 'Intel One',       stack: '"Intel One Mono", ' + MONO },
        { id: 'overpass',   label: 'Overpass',        stack: '"Overpass Mono", ' + MONO },
        { id: 'fragment',   label: 'Fragment',        stack: '"Fragment Mono", ' + MONO },
        { id: 'azeret',     label: 'Azeret',          stack: '"Azeret Mono", ' + MONO },
        { id: 'recursive',  label: 'Recursive',       stack: '"Recursive Mono", ' + MONO },
        { id: 'spline',     label: 'Spline',          stack: '"Spline Sans Mono", ' + MONO },
        { id: 'notomono',   label: 'Noto Mono',       stack: '"Noto Sans Mono", ' + MONO },
        { id: 'openmono',   label: 'OpenMono',        stack: '"OpenMono", ' + MONO },
        { id: 'openmononerd',label: 'OpenMono Nerd',  stack: '"OpenMono Nerd", ' + MONO },
        { id: 'plexsans',   label: 'Plex Sans',       stack: '"IBM Plex Sans", system-ui, -apple-system, sans-serif' },
        { id: 'plexcond',   label: 'Plex Sans Cond',  stack: '"IBM Plex Sans Condensed", "Arial Narrow", system-ui, sans-serif' }
    ];

    var BY_ID = Object.create(null);
    FONTS.forEach(function (font) { BY_ID[font.id] = font; });

    var store = {
        get: function (key) { try { return localStorage.getItem(key); } catch (err) { return null; } },
        set: function (key, value) { try { localStorage.setItem(key, value); } catch (err) {} }
    };

    // The font choice is remembered per design (terminal vs blueprint), so each
    // design keeps its own default until the visitor changes it on that page.
    var design = html.getAttribute('data-design') || 'default';
    var FONT_KEY = 'font:' + design;
    var LEGACY_KEY = 'font';

    function storedFont() {
        var value = store.get(FONT_KEY);
        if (value) return value;
        // Only the terminal carries the old shared key; every other design
        // opens on its own default and must not inherit the terminal's choice.
        if (design !== 'terminal') return null;
        // one-time carry-over from the old single shared key, if present
        var legacy = store.get(LEGACY_KEY);
        if (legacy) { store.set(FONT_KEY, legacy); return legacy; }
        return null;
    }

    /* ---------------- loading ---------------- */
    var loadCache = Object.create(null);

    function ensureFontLoaded(id) {
        if (loadCache[id]) return loadCache[id];
        var font = BY_ID[id];
        if (!font || !document.fonts) {
            loadCache[id] = Promise.resolve();
            return loadCache[id];
        }
        var quoted = '"' + font.stack.split('"')[1] + '"';
        // one weight is enough to prove the face is usable: the page only ever
        // renders a single line of UI text per face.
        var promise = Promise.all([
            /* ask for a Turkish letter as well, so the Latin Extended face
               downloads on selection instead of swapping in mid-sentence */
            document.fonts.load('400 16px ' + quoted, 'Aa1ğşİı'),
            document.fonts.load('700 16px ' + quoted, 'Aa1ğşİı')
        ]).catch(function () { /* never reject: a missing face is not fatal */ });
        loadCache[id] = promise;
        return promise;
    }

    function nextFontId(currentId) {
        var index = -1;
        for (var i = 0; i < FONTS.length; i++) {
            if (FONTS[i].id === currentId) { index = i; break; }
        }
        return FONTS[(index + 1) % FONTS.length].id;
    }

    /* ---------------- state ---------------- */
    var activeId = 'jetbrains';

    function updateButton() {
        var button = fontButton();
        if (!button) return;
        var font = BY_ID[activeId] || FONTS[0];
        var compact = button.hasAttribute('data-font-compact');
        button.textContent = compact ? font.label : '[ ' + font.label + ' ]';
        button.setAttribute('aria-label', Site.t('ui.fontToggle') + (compact ? ': ' : ' ') +
            (compact ? font.label : '[ ' + font.label + ' ]'));
    }

    /* the credits cloud is a second control for the same state */
    function syncChips() {
        var chips = document.querySelectorAll('[data-font-pick]');
        for (var i = 0; i < chips.length; i++) {
            chips[i].setAttribute('aria-pressed',
                chips[i].getAttribute('data-font-pick') === activeId ? 'true' : 'false');
        }
    }

    function pickedChip(event) {
        var target = event.target;
        if (!target || !target.closest) return null;
        return target.closest('[data-font-pick]');
    }

    function applyFont(id, persist) {
        if (!BY_ID[id]) return;
        activeId = id;
        html.setAttribute('data-font', id);
        updateButton();
        syncChips();
        if (persist) store.set(FONT_KEY, id);
        ensureFontLoaded(id);   // make sure the selected face is usable
        // the NEXT face is never warmed eagerly: it downloads only on
        // hover/focus of the button (see bind), never on idle.
    }

    function cycleFont() { applyFont(nextFontId(activeId), true); }

    function bind() {
        var button = fontButton();
        if (button) {
            button.addEventListener('click', cycleFont);
            // the next face downloads only when the visitor shows intent,
            // never on idle: that used to cost ~144 KB per visit for nothing.
            ['mouseenter', 'focus'].forEach(function (eventName) {
                button.addEventListener(eventName, function () {
                    ensureFontLoaded(nextFontId(activeId));
                }, { passive: true });
            });
            if (document.activeElement === button) ensureFontLoaded(nextFontId(activeId));
        }
        var cloud = document.querySelector('.font-cloud');
        if (cloud) {
            cloud.addEventListener('click', function (event) {
                var chip = pickedChip(event);
                if (chip) applyFont(chip.getAttribute('data-font-pick'), true);
            });
            ['mouseover', 'focusin'].forEach(function (eventName) {
                cloud.addEventListener(eventName, function (event) {
                    var chip = pickedChip(event);
                    if (chip) ensureFontLoaded(chip.getAttribute('data-font-pick'));
                }, { passive: true });
            });
        }
        // the aria-label is composed with UI copy, so re-render it on language change
        if (window.Site && typeof Site.onChange === 'function') {
            Site.onChange(function () { updateButton(); });
        }
        applyFont(storedFont() || html.getAttribute('data-font') || 'jetbrains', false);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bind);
    } else {
        bind();
    }

    window.Fonts = { list: FONTS, get current() { return activeId; }, cycle: cycleFont, apply: applyFont };
}());
