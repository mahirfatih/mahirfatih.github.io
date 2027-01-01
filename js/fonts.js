/* ==========================================================================
   fonts.js — ortak yazı tipi alt sistemi
   29 yazı tipi, tek liste; her tasarım kendi seçimini ayrı anahtarla hatırlar.
   Varsayılan tasarıma göre farklıdır (data-font) ve tema başına saklanır.
   ========================================================================== */
(function () {
    'use strict';

    var html = document.documentElement;

    // id, LABEL and the CSS family name (name) must stay in sync with css/base.css
    var FONTS = [
        { id: 'jetbrains', label: 'JetBrains', name: 'JetBrains Mono' },
        { id: 'cousine', label: 'Cousine', name: 'Cousine' },
        { id: 'cascadia', label: 'Cascadia', name: 'Cascadia Code' },
        { id: 'firacode', label: 'Fira Code', name: 'Fira Code' },
        { id: 'hack', label: 'Hack', name: 'Hack' },
        { id: 'victor', label: 'Victor Mono', name: 'Victor Mono' },
        { id: 'plex', label: 'Plex Mono', name: 'IBM Plex Mono' },
        { id: 'inconsolata', label: 'Inconsolata', name: 'Inconsolata' },
        { id: 'maple', label: 'Maple Mono', name: 'Maple Mono' },
        { id: 'geist', label: 'Geist Mono', name: 'Geist Mono' },
        { id: 'departure', label: 'Departure Mono', name: 'Departure Mono' },
        { id: 'tiny5', label: 'Tiny5', name: 'Tiny5' },
        { id: 'monaspace', label: 'Monaspace', name: 'Monaspace Argon' },
        { id: 'commit', label: 'Commit Mono', name: 'Commit Mono' },
        { id: 'sourcecode', label: 'Source Code', name: 'Source Code Pro' },
        { id: 'martian', label: 'Martian Mono', name: 'Martian Mono' },
        { id: 'space', label: 'Space Mono', name: 'Space Mono' },
        { id: 'atkinson', label: 'Atkinson', name: 'Atkinson Hyperlegible Mono' },
        { id: 'intelone', label: 'Intel One', name: 'Intel One Mono' },
        { id: 'overpass', label: 'Overpass', name: 'Overpass Mono' },
        { id: 'fragment', label: 'Fragment', name: 'Fragment Mono' },
        { id: 'azeret', label: 'Azeret', name: 'Azeret Mono' },
        { id: 'recursive', label: 'Recursive', name: 'Recursive Mono' },
        { id: 'spline', label: 'Spline', name: 'Spline Sans Mono' },
        { id: 'notomono', label: 'Noto Mono', name: 'Noto Sans Mono' },
        { id: 'openmono', label: 'OpenMono', name: 'OpenMono' },
        { id: 'openmononerd', label: 'OpenMono Nerd', name: 'OpenMono Nerd' },
        { id: 'plexsans', label: 'Plex Sans', name: 'IBM Plex Sans' },
        { id: 'plexcond', label: 'Plex Sans Cond', name: 'IBM Plex Sans Condensed' }
    ];

    var BY_ID = Object.create(null);
    FONTS.forEach(function (font) { BY_ID[font.id] = font; });

    // one localStorage wrapper for the whole page (i18n.js exposes it)
    var store = (window.Site && window.Site.store) || {
        get: function (key) { try { return localStorage.getItem(key); } catch (err) { return null; } },
        set: function (key, value) { try { localStorage.setItem(key, value); } catch (err) {} }
    };

    // The font choice is remembered per design (terminal vs blueprint), so each
    // design keeps its own default until the visitor changes it on that page.
    var design = html.getAttribute('data-design') || 'default';
    function fontKey() { return 'font:' + (html.getAttribute('data-design') || design || 'terminal'); }
    var LEGACY_KEY = 'font';

    function storedFont() {
        var value = store.get(fontKey());
        if (value) return value;
        // Only the terminal carries the old shared key; every other design
        // opens on its own default and must not inherit the terminal's choice.
        if (design !== 'terminal') return null;
        // one-time carry-over from the old single shared key, if present
        var legacy = store.get(LEGACY_KEY);
        if (legacy) { store.set(fontKey(), legacy); return legacy; }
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
        var quoted = '"' + font.name + '"';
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
        var buttons = document.querySelectorAll('[id$="-font-btn"]');
        if (!buttons.length) return;
        var font = BY_ID[activeId] || FONTS[0];
        for (var i = 0; i < buttons.length; i++) {
            var compact = buttons[i].hasAttribute('data-font-compact');
            buttons[i].textContent = compact ? font.label : '[ ' + font.label + ' ]';
            buttons[i].setAttribute('aria-label', Site.t('ui.fontToggle') + (compact ? ': ' : ' ') +
                (compact ? font.label : '[ ' + font.label + ' ]'));
        }
    }

    function applyFont(id, persist) {
        if (!BY_ID[id]) return;
        activeId = id;
        html.setAttribute('data-font', id);
        updateButton();
        if (persist) store.set(fontKey(), id);
        ensureFontLoaded(id);   // make sure the selected face is usable
        // the NEXT face is never warmed eagerly: it downloads only on
        // hover/focus of the button (see bind), never on idle.
    }

    function cycleFont() { applyFont(nextFontId(activeId), true); }

    function bind() {
        var buttons = document.querySelectorAll('[id$="-font-btn"]');
        for (var bi = 0; bi < buttons.length; bi++) {
            (function (button) {
                button.addEventListener('click', cycleFont);
                ['mouseenter', 'focus'].forEach(function (eventName) {
                    button.addEventListener(eventName, function () {
                        ensureFontLoaded(nextFontId(activeId));
                    }, { passive: true });
                });
                if (document.activeElement === button) ensureFontLoaded(nextFontId(activeId));
            })(buttons[bi]);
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

    window.Fonts = {
        list: FONTS,
        get current() { return activeId; },
        cycle: cycleFont,
        apply: applyFont,
        refresh: function () { applyFont(html.getAttribute('data-font') || 'jetbrains', false); }
    };
}());
