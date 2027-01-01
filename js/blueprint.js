/* ==========================================================================
   blueprint.js — Tasarım 2'ye özel işler
   Yalnızca ölçü çizgisinin son yılı burada türetilir; metnin tamamı
   content/blueprint.json + content/profile.json'dan gelir.
   ========================================================================== */
(function () {
    'use strict';

    function byId(id) { return document.getElementById(id); }

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    /* ---------------- contact channels ----------------
       The list lives once in content/contact.json (meta.channels). Blueprint
       prints the email first; the rest keep the canonical order, with the
       channel handle (or the localized scholar label) as the sub line. */
    function channelsHtml(language) {
        var Site = window.Site;
        var root = Site && Site.data && Site.data.contact;
        var meta = root && root.meta;
        var channels = meta && Array.isArray(meta.channels) ? meta.channels : [];
        var email = channels.filter(function (c) { return c.id === 'email'; });
        var rest = channels.filter(function (c) { return c.id !== 'email'; });
        // Blueprint's own order and sub lines (the list itself is contact.json).
        var ORDER = ['email', 'linkedin', 'github', 'scholar', 'x', 'youtube'];
        var LABEL = { x: 'X' };
        var SUB = { linkedin: '/in/mahirfatih', github: 'mahirfatih' };
        var scholarLabel = (Site && Site.t) ? Site.t('contact.scholarLabel') : '';
        return channels.slice().sort(function (a, b) {
            return ORDER.indexOf(a.id) - ORDER.indexOf(b.id);
        }).map(function (c) {
            var sub = c.id === 'scholar' ? scholarLabel : (SUB[c.id] || c.handle || '');
            var external = c.id === 'email' ? '' : ' target="_blank" rel="noopener noreferrer"';
            return '<a href="' + esc(c.href) + '"' + external + '>' + esc(LABEL[c.id] || c.name) + ' <span>' + esc(sub) + '</span></a>';
        }).join('');
    }
    function render() {
        var year = new Date().getFullYear();
        var currentYear = byId('blueprint-dimension-end-year');
        if (currentYear) currentYear.textContent = String(year);

        var root = window.Site && Site.data && Site.data.terminal;
        var localized = (root && (root[Site.lang] || root.tr || root.en)) || {};
        var links = byId('blueprint-links');
        if (links) links.innerHTML = channelsHtml(Site.lang);

        var quote = byId('blueprint-epigraph-text');
        if (quote) quote.textContent = localized.quote || '';
    }

    if (window.Site) {
        Site.ready.then(render);
        Site.onChange(render);
    }
}());
