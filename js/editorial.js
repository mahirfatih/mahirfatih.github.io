/* ==========================================================================
   editorial.js — Tasarım 3'e özel işler
   Manifesto paragraflarını, formül bloğunu, epigrafı, stack çiplerini ve
   iletişim kartlarını basar. Metinler content/*.json'dan gelir; burada
   yalnızca markup ve bağlantı/numara verisi vardır.
   ========================================================================== */
(function () {
    'use strict';

    var CHANNELS = [
        { id: 'github',   name: 'GitHub',      handle: '@mahirfatih',             href: 'https://github.com/mahirfatih' },
        { id: 'linkedin', name: 'LinkedIn',    handle: 'in/mahirfatih',           href: 'https://linkedin.com/in/mahirfatih' },
        { id: 'scholar',  name: 'Scholar',     handle: null,                      href: 'https://scholar.google.com/citations?user=o7zAj_cAAAAJ' },
        { id: 'x',        name: 'Twitter / X', handle: '@mahirfatihunal',         href: 'https://x.com/mahirfatihunal' },
        { id: 'youtube',  name: 'YouTube',     handle: '@mahirfatihunal',         href: 'https://www.youtube.com/@mahirfatihunal' },
        { id: 'email',    name: 'Email',       handle: 'irtibat@mahirfatih.com',  href: 'mailto:irtibat@mahirfatih.com' }
    ];

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function pick(root, lang) {
        return root ? (root[lang] || root.tr || root.en || null) : null;
    }

    function byId(id) { return document.getElementById(id); }

    function formulaHtml(t) {
        if (!t || !t.simple) return '';
        var legend = t.legend || {};
        var rows = [legend.entropy, legend.chance].filter(Boolean).map(function (line) {
            return '<li>' + esc(line) + '</li>';
        }).join('');
        function eq(text) {
            // escape first, then mark the operators so the accent can colour them
            return esc(text).replace(/([=≈+−])/g, '<span class="op">$1</span>');
        }
        return '<div class="principle">' +
            '<p class="tag"><span class="tag-closed">' + esc(t.tagClosed) + '</span><span class="tag-open">' + esc(t.tagOpen) + '</span></p>' +
            '<p class="eq">' + eq(t.simple) + '</p>' +
            '<p class="sub">' + esc(t.sub) + '</p>' +
            '<details><summary>' + esc(t.summary) + '</summary><div class="body">' +
                '<p class="step">' + esc(t.step) + '</p>' +
                '<p class="eq eq-meta">' + eq(t.extended) + '</p>' +
                '<ul class="legend">' + rows + '</ul>' +
                '<p class="explain">' + esc(t.explain) + '</p>' +
            '</div></details>' +
        '</div>';
    }

    function manifestoHtml(paragraphs, formula) {
        if (!Array.isArray(paragraphs)) return '';
        var block = formulaHtml(formula);
        // paragraph text already carries its own inline markup (<em>, <strong>, <a>)
        return paragraphs.map(function (text, i) {
            var p = '<p' + (i === 0 ? ' class="lead"' : '') + '>' + text + '</p>';
            if (i === 1) p += block;   // the core principle sits after the second paragraph
            return p;
        }).join('');
    }

    function contactHtml(editorial) {
        var ch = (editorial && editorial.channels) || {};
        return CHANNELS.map(function (c) {
            var handle = c.id === 'scholar' ? (ch.scholarHandle || '') : (c.handle || '');
            var sub = ch[c.id] || '';
            var external = c.id === 'email' ? '' : ' target="_blank" rel="noopener noreferrer"';
            return '<a class="card" href="' + esc(c.href) + '"' + external + '>' +
                '<span class="top"><span class="name">' + esc(c.name) + '</span><span class="arrow" aria-hidden="true">↗</span></span>' +
                '<span class="handle">' + esc(handle) + '</span>' +
                '<span class="sub">' + esc(sub) + '</span>' +
            '</a>';
        }).join('');
    }

    function render() {
        var Site = window.Site;
        if (!Site) return;
        var lang = Site.lang;
        var editorial = pick(Site.data.editorial, lang);
        if (!editorial) return;   // content not loaded yet

        var profile = pick(Site.data.profile, lang) || {};
        var manifesto = Site.data.manifesto ? Site.data.manifesto[lang] : null;
        var formula = pick(Site.data.formula, lang);
        var quote = Site.data.terminal && Site.data.terminal[lang] ? Site.data.terminal[lang].quote : '';

        var body = byId('manifesto-body');
        if (body) body.innerHTML = manifestoHtml(manifesto, formula);

        var quoteNode = byId('epigraph-text');
        if (quoteNode) quoteNode.textContent = quote || '';

        var stack = byId('stack-list');
        if (stack) {
            var items = Array.isArray(editorial.stack) ? editorial.stack : [];
            stack.innerHTML = items.map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('');
        }

        var contact = byId('contact-grid');
        if (contact) contact.innerHTML = contactHtml(editorial);

        var work = byId('stat-work');
        if (work && profile.workStart) work.textContent = (new Date().getFullYear() - profile.workStart) + '+';

        var code = byId('stat-code');
        if (code && profile.codeStart) code.textContent = (new Date().getFullYear() - profile.codeStart) + '+';

        var citations = byId('stat-citations');
        if (citations) citations.textContent = editorial.citations || '';

        var year = byId('year');
        if (year) year.textContent = String(new Date().getFullYear());
    }

    if (window.Site) {
        Site.ready.then(render);
        Site.onChange(render);
    }
}());
