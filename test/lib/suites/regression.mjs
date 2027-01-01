/* ==========================================================================
   regression — the rules the repo must not drift away from.
   The formula lives in one file; the documentation tells the truth; the
   public pages are the ones the sitemap promises. These are the checks that
   would have caught the duplication this refactor removed.
   ========================================================================== */

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { PAGES, read, readJson, contentFiles, jsFiles, lineCount, keyPaths } from '../site.mjs';

export const id = 'regression';
export const title = 'single source, true documentation, public surface';
export const scope = 'release-style pass';

/* Compare the inlined copy with its source: ignore trailing whitespace and
   runs of blank lines, but not a single character of code. */
function normalise(source) {
    return source
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map(function (line) { return line.replace(/\s+$/, ''); })
        .join('\n')
        .replace(/\n{2,}/g, '\n')
        .trim();
}

function git(root, args) {
    try {
        return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
    } catch (error) {
        return null;
    }
}

export async function run(t, context) {
    const root = context.root;

    /* ================= the formula has exactly one home ================= */
    {
        const formula = readJson(root, 'content/formula.json');
        const blueprint = readJson(root, 'content/blueprint.json');
        const terminalSource = read(root, 'js/terminal.js');

        t.equal(blueprint.tr.formula, undefined, 'blueprint.json carries no formula object');
        t.equal(blueprint.en.formula, undefined, 'blueprint.json carries no formula keys');

        const strings = [];
        for (const lang of ['tr', 'en']) {
            for (const path of keyPaths(formula[lang], lang)) {
                const value = path.split('.').reduce(function (node, key) {
                    return node == null ? node : node[key];
                }, formula);
                if (typeof value === 'string' && value.length > 24) strings.push(value);
            }
        }
        t.ok(strings.length >= 8, 'formula.json exposes its long strings for the check');

        for (const value of strings) {
            t.excludes(JSON.stringify(blueprint), value,
                'blueprint.json does not repeat "' + value.slice(0, 32) + '…"');
            t.excludes(terminalSource, value,
                'terminal.js does not hardcode "' + value.slice(0, 32) + '…"');
        }

        /* both designs must still reference the shared keys */
        t.includes(read(root, 'index.html'), 'formula', 'the SPA reads the shared formula in every panel');
        t.includes(terminalSource, "Site.section('formula')", 'terminal.js reads the shared formula (base + language)');
    }

    /* ================= the public surface ================= */
    {
        const sitemap = read(root, 'sitemap.xml');
        t.includes(sitemap, '<loc>https://mahirfatih.com/</loc>', 'sitemap lists the terminal page');
        t.excludes(sitemap, 'blueprint.html', 'the noindex blueprint is not in the sitemap');

        const robots = read(root, 'robots.txt');
        t.includes(robots, 'Sitemap:', 'robots.txt points at the sitemap');

        t.equal(read(root, 'CNAME').trim(), 'mahirfatih.com', 'CNAME points at the custom domain');

        const blueprint = read(root, 'blueprint.html');
        t.includes(blueprint, 'content="noindex, follow"', 'the blueprint stays out of the index');
        t.includes(read(root, 'index.html'), 'content="index, follow"', 'the terminal page is indexable');
    }

    /* ================= documentation tells the truth ================= */
    {
        const readme = read(root, 'README.md');
        const readmeTr = read(root, 'README.tr.md');

        const fonts = readdirSync(join(root, 'fonts')).filter(function (file) { return file.slice(-6) === '.woff2'; });
        t.equal(fonts.length, 55, 'fonts/ holds the 55 files the README promises');
        /* boot.js runs before fonts.js (it is in <head>), so it keeps its own
           copy of the font ids; a drift here would make a saved font silently
           fall back. Keep the two lists equal. */
        {
            const boot = read(root, 'js/boot.js');
            const fontsSource = read(root, 'js/fonts.js');
            const known = (boot.match(/var KNOWN_FONTS = \[([\s\S]*?)\];/) || ['', ''])[1]
                .split(',').map(function (part) { return part.trim().replace(/['"]/g, ''); }).filter(Boolean);
            const ids = [];
            const pattern = /\{ id: '([a-z0-9]+)'/g;
            let m;
            while ((m = pattern.exec(fontsSource)) !== null) ids.push(m[1]);
            t.deepEqual(known.slice().sort(), ids.slice().sort(),
                'boot.js KNOWN_FONTS matches the fonts.js list (no drift)');
        }


        const contentLines = contentFiles(root).reduce(function (sum, file) {
            return sum + lineCount(read(root, 'content/' + file));
        }, 0);
        const codeLines = ['index.html', 'blueprint.html', 'editorial.html', '404.html']
            .reduce(function (sum, file) { return sum + lineCount(read(root, file)); }, 0)
            + readdirSync(join(root, 'css')).filter(function (f) { return f.slice(-4) === '.css'; })
                .reduce(function (sum, file) { return sum + lineCount(read(root, 'css/' + file)); }, 0)
            + jsFiles(root).reduce(function (sum, file) { return sum + lineCount(read(root, 'js/' + file)); }, 0);

        t.includes(readme, String(contentLines) + ' lines of content JSON',
            'README.md states the real content line count (' + contentLines + ')');
        t.includes(readmeTr, String(contentLines) + ' satır içerik JSON',
            'README.tr.md states the real content line count (' + contentLines + ')');

        /* the code figure is rounded in prose: check it is within 30 lines */
        const claimed = readme.match(/~?([\d\s]+) lines of HTML\/CSS\/JS/);
        if (claimed) {
            const number = Number(claimed[1].replace(/\s/g, ''));
            t.ok(Math.abs(number - codeLines) <= 30,
                'README.md code line count is within 30 of reality (' + number + ' vs ' + codeLines + ')');
        } else {
            t.fail('README.md states a code line count');
        }

        /* tracked-file count is only checkable on a clean tree */
        const tracked = git(root, ['ls-files']);
        const dirty = git(root, ['status', '--porcelain']);
        if (tracked && !dirty) {
            const count = tracked.split('\n').filter(Boolean).length;
            t.includes(readme, String(count) + ' tracked files',
                'README.md states the real tracked-file count (' + count + ')');
            t.includes(readmeTr, String(count) + ' izlenen dosya',
                'README.tr.md states the real tracked-file count (' + count + ')');
        } else {
            t.warn('tracked-file count not checked: the working tree is not clean');
        }

        /* the two READMEs stay parallel documents */
        const anchors = function (text) {
            return (text.match(/^<a id="([^"]+)"><\/a>/gm) || []).map(function (line) {
                return line.replace(/<a id="|"><\/a>/g, '');
            }).sort();
        };
        t.equal(anchors(readme).length, anchors(readmeTr).length,
            'both READMEs expose the same number of anchors');
        t.ok(anchors(readme).length >= 15, 'the English README keeps its full anchor set');
        t.ok(anchors(readmeTr).length >= 15, 'the Turkish README keeps its full anchor set');
        t.equal((readme.match(/^## /gm) || []).length, (readmeTr.match(/^## /gm) || []).length,
            'both READMEs have the same number of sections');

        /* the test suite is documented */
        t.includes(readme, 'test/', 'README.md points at the test suite');
    }

    /* ================= every font face covers Turkish Latin Extended (fc-scan) ================= */
    {
        const fontFiles = readdirSync(join(root, 'fonts')).filter(function (file) {
            return file.slice(-6) === '.woff2';
        });
        const TURKISH = ['Ç','Ğ','İ','Ö','Ş','Ü','ç','ğ','ı','ö','ş','ü'];

        function fcScanCharset(file) {
            const out = execFileSync('fc-scan', ['--format', '%{charset}', join(root, 'fonts', file)], {
                encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']
            });
            return out.trim();
        }

        function hasChar(charset, ch) {
            const cp = ch.codePointAt(0);
            for (const part of charset.split(/\s+/).filter(Boolean)) {
                const dash = part.indexOf('-');
                if (dash !== -1) {
                    const a = parseInt(part.slice(0, dash), 16);
                    const b = parseInt(part.slice(dash + 1), 16);
                    if (cp >= a && cp <= b) return true;
                } else {
                    if (parseInt(part, 16) === cp) return true;
                }
            }
            return false;
        }

        let fcScanAvailable = true;
        try { execFileSync('fc-scan', ['--version'], { stdio: 'ignore' }); }
        catch (error) { fcScanAvailable = false; }

        if (!fcScanAvailable) {
            t.warn('fc-scan not found: font Latin Extended coverage not statically checked');
        } else {
            // Split faces (latin + latin-ext) cover Turkish together, not per file.
            const groups = Object.create(null);
            for (const file of fontFiles) {
                const key = file
                    .replace(/-latin-ext\.woff2$/, '')
                    .replace(/-latin\.woff2$/, '')
                    .replace(/\.woff2$/, '');
                if (!groups[key]) groups[key] = [];
                groups[key].push(file);
            }
            t.ok(fontFiles.length > 0, 'fc-scan: fonts/ contains woff2 files');
            for (const key of Object.keys(groups).sort()) {
                const files = groups[key];
                const charsets = files.map(fcScanCharset).join(' ');
                const missing = TURKISH.filter(function (ch) { return !hasChar(charsets, ch); });
                const label = files.length > 1 ? files.join(' + ') : files[0];
                t.deepEqual(missing, [], 'fc-scan: ' + label + ' covers Turkish Latin Extended (ÇĞİÖŞÜçğıöşü)');
            }
        }
    }

    /* ================= content keys nobody renders ================= */
    {
        const formula = readJson(root, 'content/formula.json');
        const markup = read(root, 'index.html');
        const script = jsFiles(root).map(function (file) { return read(root, 'js/' + file); }).join('\n');
        const both = markup + script;

        for (const key of keyPaths(formula.tr, '')) {
            if (key.indexOf('.') === -1) continue;
            const used = both.indexOf('formula.' + key) !== -1 || both.indexOf(key.split('.').pop()) !== -1;
            if (!used) t.warn('formula.' + key + ' is in content/formula.json but no design renders it');
        }
    }

    /* ============ the SPA loads js/ externally (CSP hash-free) ============
       The scripts used to be inlined into index.html so the page worked from
       one request, but an inline block needs a CSP sha256 hash that must be
       kept in the Cloudflare rule whenever the block changes. The SPA now
       references the five modules, boot.js and spa.js as external files under
       js/ — script-src 'self' covers them, so no hash maintenance. The four
       stylesheets stay inline (style-src hashes are stable: CSS changes far
       less often, and base.css carries the 55 @font-face blocks). */
    {
        const html = read(root, 'index.html');
        const scripts = {};
        const stylePattern = /<script>([\s\S]*?)<\/script>/g;
        let match;
        while ((match = stylePattern.exec(html)) !== null) {
            const body = match[1];
            const marker = body.match(/^\/\*\s*=+\s*\n\s*(i18n|fonts|terminal|blueprint|editorial)\.js —/m);
            if (marker) scripts[marker[1]] = body;
        }

        const styles = {};
        const sheetPattern = /<style([^>]*)>([\s\S]*?)<\/style>/g;
        while ((match = sheetPattern.exec(html)) !== null) {
            const tab = (match[1].match(/data-tab="(\w+)"/) || [])[1];
            const css = match[2];
            if (tab) styles[tab] = css;
            else if (css.indexOf('base.css — ') !== -1) styles.base = css;
        }

        for (const name of ['i18n', 'fonts', 'terminal', 'blueprint', 'editorial', 'boot', 'spa']) {
            t.ok(html.includes('src="/js/' + name + '.js"'), 'index.html loads js/' + name + '.js as an external script');
            t.ok(read(root, 'js/' + name + '.js').length > 100, 'js/' + name + '.js exists and is non-trivial');
        }
        t.equal(Object.keys(scripts).length, 0, 'index.html has no inlined js module (external script-src)');

        for (const name of ['base', 'terminal', 'blueprint', 'editorial', 'spa']) {
            t.ok(html.includes('href="/css/' + name + '.css"'), 'index.html links css/' + name + '.css externally');
            t.ok(read(root, 'css/' + name + '.css').length > 100, 'css/' + name + '.css exists and is non-trivial');
        }
        t.equal(Object.keys(styles).length, 0, 'index.html has no inline <style> block (style-src self)');
    }

    /* ================= the runner knows every suite ================= */
    {
        const runner = read(root, 'test/run.mjs');
        const files = readdirSync(join(root, 'test', 'lib', 'suites'))
            .filter(function (file) { return file.slice(-4) === '.mjs'; })
            .map(function (file) { return file.replace(/\.mjs$/, ''); });
        for (const suite of files) {
            t.includes(runner, "'" + suite + "'", 'test/run.mjs runs the ' + suite + ' suite');
        }
        t.equal(files.length, 8, 'the suite folder holds all eight scopes');
    }

    /* ================= no debug leftovers in shipped code ================= */
    {
        for (const file of jsFiles(root)) {
            const source = read(root, 'js/' + file);
            t.excludes(source, 'debugger', 'js/' + file + ' has no debugger statement');
            t.excludes(source, 'console.log', 'js/' + file + ' has no console.log');
        }
        for (const page of PAGES) {
            t.ok(existsSync(join(root, page)), page + ' exists');
        }
    }
}
