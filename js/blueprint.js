/* ==========================================================================
   blueprint.js — Tasarım 2'ye özel işler
   Yalnızca ölçü çizgisinin son yılı burada türetilir; metnin tamamı
   content/blueprint.json + content/profile.json'dan gelir.
   ========================================================================== */
(function () {
    'use strict';

    function byId(id) { return document.getElementById('blueprint-' + id) || document.getElementById(id); }

    function render() {
        var year = new Date().getFullYear();
        var currentYear = byId('dimension-end-year');
        if (currentYear) currentYear.textContent = String(year);

        var root = window.Site && Site.data && Site.data.terminal;
        var localized = (root && (root[Site.lang] || root.tr || root.en)) || {};
        var quote = byId('epigraph-text');
        if (quote) quote.textContent = localized.quote || '';
    }

    if (window.Site) {
        Site.ready.then(render);
        Site.onChange(render);
    }
}());
