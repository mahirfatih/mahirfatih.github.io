/* ==========================================================================
   smoke — the fast gate after a change.
   Files exist, JSON parses, JS compiles, the pages answer over HTTP and the
   formula block is still on both designs. Nothing here needs a browser.
   ========================================================================== */

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { PAGES, CONTENT_PAGES, panel, read, readJson, contentFiles, cssFiles, jsFiles, localAssets, cssAssets, dataSections } from '../site.mjs';
import { startServer } from '../server.mjs';

export const id = 'smoke';
export const title = 'files, JSON, JS and HTTP answer';
export const scope = 'fast post-change gate';

export async function run(t, context) {
    const root = context.root;

    /* ---- every file a page or stylesheet points at ---- */
    for (const page of PAGES) {
        for (const asset of localAssets(read(root, page))) {
            const file = asset.slice(-1) === '/' ? asset + 'index.html' : asset;
            t.ok(existsSync(join(root, file)), page + ' → ' + asset + ' exists');
        }
    }
    for (const sheet of cssFiles(root)) {
        for (const asset of cssAssets(read(root, 'css/' + sheet))) {
            t.ok(existsSync(join(root, asset)), 'css/' + sheet + ' → ' + asset + ' exists');
        }
    }

    /* ---- JSON parses ---- */
    for (const file of contentFiles(root)) {
        try {
            const data = readJson(root, 'content/' + file);
            t.ok(data && typeof data === 'object', 'content/' + file + ' parses');
        } catch (error) {
            t.fail('content/' + file + ' parses', error.message);
        }
    }

    /* ---- JS compiles (the page has no build step to catch a typo) ---- */
    for (const file of jsFiles(root)) {
        try {
            new vm.Script(read(root, 'js/' + file), { filename: 'js/' + file });
            t.ok(true, 'js/' + file + ' compiles');
        } catch (error) {
            t.fail('js/' + file + ' compiles', error.message);
        }
    }

    /* ---- the formula block reaches every design ---- */
    const indexHtml = read(root, 'index.html');
    for (const page of CONTENT_PAGES) {
        t.ok((dataSections(read(root, page)) || []).indexOf('formula') !== -1,
            page + ' loads the formula section');
    }
    const blueprintPanel = panel(indexHtml, 'blueprint');
    t.includes(blueprintPanel, 'formula-block', 'blueprint panel carries the formula block');
    t.includes(blueprintPanel, 'data-i18n="formula.simple"',
        'blueprint panel reads formula.simple from content');
    t.includes(read(root, 'js/editorial.js'), "Site.section('formula')",
        'editorial.js reads the shared formula from content');
    t.includes(read(root, 'js/terminal.js'), 'formula-block', 'terminal.js builds the formula block');
    t.includes(read(root, 'js/terminal.js'), "Site.section('formula')", 'terminal.js reads the shared formula');

    /* ---- the containers the scripts write into (one per design panel) ---- */
    for (const view of ['terminal', 'blueprint', 'editorial']) {
        t.includes(panel(indexHtml, view), 'id="' + view + '-main"', view + ' panel has its main container');
    }
    t.includes(indexHtml, 'id="terminal-manifesto"', 'index.html has #terminal-manifesto');
    t.includes(indexHtml, 'id="terminal-system-logs"', 'index.html has #terminal-system-logs');
    t.includes(indexHtml, 'id="blueprint-dimension-end-year"', 'index.html has #blueprint-dimension-end-year');

    /* ---- real HTTP: the host resolves root-absolute paths ---- */
    const server = await startServer(root);
    try {
        const paths = [
            '/', '/index.html', '/blueprint.html', '/editorial.html', '/404.html',
            '/content/formula.json', '/content/terminal.json',
            '/robots.txt', '/sitemap.xml', '/css/base.css', '/js/i18n.js'
        ];
        for (const path of paths) {
            const response = await fetch(server.base + path);
            t.equal(response.status, 200, 'GET ' + path + ' → 200');
            await response.arrayBuffer().catch(function () {});
        }

        const live = await fetch(server.base + '/content/formula.json').then(function (r) { return r.json(); });
        t.ok(live.tr && live.en, 'served formula.json has both languages');
    } finally {
        server.stop();
    }
}
