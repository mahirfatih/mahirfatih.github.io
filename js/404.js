    (function () {
        'use strict';

        var html = document.documentElement;

        var path = document.getElementById('req-path');
        if (path && location.pathname && location.pathname !== '/') {
            path.textContent = decodeURIComponent(location.pathname);
        }

        var form = document.getElementById('shell-form');
        var input = document.getElementById('shell-input');
        var out = document.getElementById('shell-out');
        var hint = document.getElementById('shell-hint');
        var label = document.getElementById('shell-label');
        if (!form || !input || !out || !hint || !label) return;

        var copy = {
            tr: {
                label: 'Komut',
                placeholder: 'bir komut yazın — help',
                hint: 'help · ls · cat /about · cd · whoami · contact · clear',
                help: [
                    'help          bu listeyi göster',
                    'ls            sayfaları listele',
                    'cat /about    kısa tanıtım',
                    'cd            ana sayfaya dön',
                    'whoami        kim olduğumu söyle',
                    'contact       iletişim kanalları',
                    'clear         çıktıyı temizle'
                ].join('\n'),
                ls: 'index.html  blueprint.html  editorial.html  404.html',
                whoami: 'mahirfatih — yazılım mimarı · 1998’den beri kod',
                about: [
                    '1995’ten beri saha, 1998’den beri kod.',
                    'Kodlama, sistem mimarisi, veritabanları ve altyapı;',
                    'dağıtık sistemler, yapay zekâ ajanları, yerel LLM ve blok zinciri üzerine çalışıyorum.'
                ].join('\n'),
                missing: 'komut bulunamadı: ',
                missingHint: 'help yazarak komutları görebilirsiniz.',
                cdHome: '~ — ana sayfa: yukarıdaki [Home] bağlantısı',
                cdMissing: 'dizin bulunamadı: ',
                cleared: 'çıktı temizlendi — help ile başlayın.',
                exit: 'buradan çıkış yok; yukarıdaki bağlantılar açık kalır.'
            },
            en: {
                label: 'Command',
                placeholder: 'type a command — help',
                hint: 'help · ls · cat /about · cd · whoami · contact · clear',
                help: [
                    'help          show this list',
                    'ls            list the pages',
                    'cat /about    a short introduction',
                    'cd            return to the home page',
                    'whoami        who I am',
                    'contact       contact channels',
                    'clear         clear the output'
                ].join('\n'),
                ls: 'index.html  blueprint.html  editorial.html  404.html',
                whoami: 'mahirfatih — software architect · coding since 1998',
                about: [
                    'In the field since 1995, writing code since 1998.',
                    'I work on coding, systems architecture, databases and infrastructure;',
                    'distributed systems, AI agents, local LLM and blockchain.'
                ].join('\n'),
                missing: 'command not found: ',
                missingHint: 'Type help to see the available commands.',
                cdHome: '~ — home: the [Home] link above',
                cdMissing: 'no such directory: ',
                cleared: 'output cleared — start with help.',
                exit: 'there is no exit here; the links above stay open.'
            }
        };

        var text = copy.tr;
        var lines = [];
        var cursor = 0;

        var CHANNEL_IDS = ['github', 'linkedin', 'x', 'email'];

        function channels() {
            var Site = window.Site;
            var root = Site && Site.data && Site.data.contact;
            var meta = root && root.meta;
            return (meta && Array.isArray(meta.channels)) ? meta.channels : [];
        }

        function channelRows() {
            return channels().filter(function (c) { return CHANNEL_IDS.indexOf(c.id) !== -1; });
        }

        function contactOutput() {
            var en = html.getAttribute('lang') === 'en';
            var rows = channelRows().slice().sort(function (a, b) {
                var ORDER = ['email', 'github', 'linkedin', 'x'];
                return ORDER.indexOf(a.id) - ORDER.indexOf(b.id);
            });
            return rows.map(function (c) {
                var label = c.id === 'email' ? (en ? 'email' : 'e-posta') : c.id;
                var value = c.href.replace(/^mailto:/, '').replace(/^https?:\/\//, '');
                return label.padEnd(10) + value;
            }).join('\n');
        }

        function paintChannels() {
            var nav = document.getElementById('cmds-nav');
            if (nav) {
                var home = nav.querySelector('a[href="/"]');
                nav.innerHTML = '';
                nav.appendChild(home);
                channelRows().forEach(function (c) {
                    var a = document.createElement('a');
                    a.setAttribute('href', c.href);
                    if (c.id !== 'email') { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener noreferrer'); }
                    a.textContent = '[' + (c.id === 'x' ? 'X' : c.name) + ']';
                    nav.appendChild(a);
                });
            }
        }
        function applyLanguage() {
            var en = html.getAttribute('lang') === 'en';
            text = copy[en ? 'en' : 'tr'];
            label.textContent = text.label;
            input.setAttribute('placeholder', text.placeholder);
            hint.textContent = text.hint;
            var links = document.querySelector('.cmds');
            if (links) links.setAttribute('aria-label', en ? 'Site links' : 'Site bağlantıları');
        }

        function run(raw) {
            var command = raw.trim();
            if (!command) return;
            lines.push(command);
            cursor = lines.length;

            var words = command.toLowerCase().split(/\s+/);
            var head = words[0];
            var rest = words.slice(1).join(' ');
            var reply;

            if (head === 'help' || head === '?') reply = text.help;
            else if (head === 'ls' || head === 'dir') reply = text.ls;
            else if (head === 'whoami') reply = text.whoami;
            else if (head === 'cat' && /^\/?(about|about\.txt)$/.test(rest)) reply = text.about;
            else if (head === 'contact' || head === 'mail') reply = contactOutput();
            else if (head === 'cd') reply = (!rest || rest === '~' || rest === '~/' || rest === '/') ? text.cdHome : text.cdMissing + rest;
            else if (head === 'clear' || head === 'cls') reply = text.cleared;
            else if (head === 'exit' || head === 'quit') reply = text.exit;
            else reply = text.missing + command + '\n' + text.missingHint;

            out.textContent = reply;
        }

        form.addEventListener('submit', function (event) {
            event.preventDefault();
            run(input.value);
            input.value = '';
        });

        input.addEventListener('keydown', function (event) {
            if (!lines.length) return;
            if (event.key === 'ArrowUp') {
                event.preventDefault();
                cursor = Math.max(0, cursor - 1);
            } else if (event.key === 'ArrowDown') {
                event.preventDefault();
                cursor = Math.min(lines.length, cursor + 1);
            } else {
                return;
            }
            input.value = lines[cursor] || '';
            input.setSelectionRange(input.value.length, input.value.length);
        });

        applyLanguage();
        paintChannels();
        if (window.Site) { Site.onChange(function () { applyLanguage(); paintChannels(); }); }
        document.addEventListener('DOMContentLoaded', applyLanguage);
    })();
