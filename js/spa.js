(function () {
    'use strict';
    var html = document.documentElement;
    var ORDER = ['terminal', 'blueprint', 'editorial'];
    var TITLES = {
        terminal: 'Mahir Fatih — Active Builder, Full-Spectrum Coder & Architect',
        blueprint: 'Mahir Fatih — Blueprint',
        editorial: 'Mahir Fatih — Editorial'
    };
    var COLORS = {
        terminal: { light: '#f4f5f7', dark: '#0d1117' },
        blueprint: { light: '#e8edf0', dark: '#0f2a44' },
        editorial: { light: '#f6f7f9', dark: '#0b0f14' }
    };
    var tabs = document.querySelectorAll('[data-spa-tab]');
    var panels = document.querySelectorAll('[role="tabpanel"]');
    var mains = document.querySelectorAll('[role="tabpanel"] main');
    var tabStyles = document.querySelectorAll('.tab-styles');
    var tabArray = Array.prototype.slice.call(tabs);
    var currentTab = html.dataset.tab || 'terminal';

    function fromHash() {
        var name = (location.hash || '').replace(/^#/, '');
        return ORDER.indexOf(name) !== -1 ? name : null;
    }

    function updateMeta(name) {
        document.title = TITLES[name];
        var theme = html.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        var color = COLORS[name][theme];
        var metas = document.querySelectorAll('meta[name="theme-color"]');
        for (var i = 0; i < metas.length; i++) metas[i].setAttribute('content', color);
    }

    function switchTab(name, pushHistory) {
        if (ORDER.indexOf(name) === -1) return;
        currentTab = name;

        tabs.forEach(function (t) {
            var selected = t.getAttribute('data-spa-tab') === name;
            t.setAttribute('aria-selected', selected ? 'true' : 'false');
            // roving tabindex: only the selected tab is in the page Tab order
            t.setAttribute('tabindex', selected ? '0' : '-1');
        });
        panels.forEach(function (p) {
            var pt = p.id.replace('panel-', '');
            if (pt === name) p.removeAttribute('hidden');
            else p.setAttribute('hidden', '');
        });
        // keep a single unhidden <main> landmark and skip target in the DOM
        mains.forEach(function (m) {
            if (m.id.replace('-main', '') === name) m.removeAttribute('hidden');
            else m.setAttribute('hidden', '');
        });
        // <style hidden> does NOT disable CSS — use the media attribute instead.
        tabStyles.forEach(function (s) {
            s.media = s.getAttribute('data-tab') === name ? 'all' : 'not all';
        });

        html.setAttribute('data-tab', name);
        html.setAttribute('data-design', name);
        var skipLink = document.querySelector('.spa-skip-link');
        if (skipLink) skipLink.setAttribute('href', '#' + name + '-main');
        var stored = null;
        try { stored = localStorage.getItem('font:' + name); } catch (e) {}
        html.setAttribute('data-font', stored || (name === 'terminal' ? 'jetbrains' : 'plexsans'));
        if (window.Fonts) window.Fonts.refresh();
        try { localStorage.setItem('activeTab', name); } catch (e) {}
        updateMeta(name);

        if (pushHistory && location.hash !== '#' + name) {
            history.pushState({ spaTab: name }, '', '#' + name);
        }
        if (window.innerWidth <= 720) {
            var activeButton = null;
            for (var b = 0; b < tabArray.length; b++) {
                if (tabArray[b].getAttribute('data-spa-tab') === name) { activeButton = tabArray[b]; break; }
            }
            if (activeButton && activeButton.scrollIntoView) {
                activeButton.scrollIntoView({ block: 'nearest', inline: 'center' });
            }
        }
        document.dispatchEvent(new CustomEvent('spa:tabChange', { detail: { tab: name } }));
    }

    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            switchTab(this.getAttribute('data-spa-tab'), true);
        });
    });
    document.querySelector('.spa-tabs').addEventListener('keydown', function (e) {
        var ci = tabArray.indexOf(document.activeElement);
        if (ci === -1) return;
        var ni = -1;
        if (e.key === 'ArrowRight') ni = Math.min(ci + 1, tabArray.length - 1);
        if (e.key === 'ArrowLeft') ni = Math.max(ci - 1, 0);
        if (e.key === 'Home') ni = 0;
        if (e.key === 'End') ni = tabArray.length - 1;
        if (ni !== -1 && ni !== ci) {
            tabArray[ni].focus();
            switchTab(tabArray[ni].getAttribute('data-spa-tab'), true);
            e.preventDefault();
        }
    });

    // browser back / forward and manual hash edits
    function syncFromHash() {
        var name = fromHash();
        if (name && name !== currentTab) switchTab(name, false);
    }
    window.addEventListener('popstate', syncFromHash);
    window.addEventListener('hashchange', syncFromHash);

    // mobile: horizontal swipe moves between adjacent designs
    var startX = 0, startY = 0, tracking = false;
    panels.forEach(function (panel) {
        panel.addEventListener('touchstart', function (e) {
            if (e.touches.length !== 1) { tracking = false; return; }
            tracking = true;
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
        }, { passive: true });
        panel.addEventListener('touchend', function (e) {
            if (!tracking || !e.changedTouches.length) return;
            tracking = false;
            var dx = e.changedTouches[0].clientX - startX;
            var dy = e.changedTouches[0].clientY - startY;
            if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                var index = ORDER.indexOf(currentTab);
                var next = index + (dx < 0 ? 1 : -1);
                if (next >= 0 && next < ORDER.length) switchTab(ORDER[next], true);
            }
        }, { passive: true });
    });

    document.addEventListener('DOMContentLoaded', function () {
        var initial = fromHash() || html.dataset.tab || 'terminal';
        switchTab(initial, false);
    });
}());
