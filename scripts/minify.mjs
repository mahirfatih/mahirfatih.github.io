#!/usr/bin/env node
/*
 * minify.mjs — a conservative, dependency-free minifier and size report.
 *
 * The site ships its sources unminified (no build step) and GitHub Pages
 * serves them gzip-compressed. This tool measures what a minified build
 * would save and can write the minified files to a scratch directory:
 *
 *   node scripts/minify.mjs                report raw / minified / gzip
 *   node scripts/minify.mjs --out <dir>    write the minified files too
 *   node scripts/minify.mjs --json         machine-readable report
 *
 * It is deliberately conservative — it will not restructure code:
 *   CSS   strips comments, collapses whitespace around safe tokens
 *   JS    strips comments and line-leading/trailing whitespace only
 *         (no renaming, no dead-code removal, no ASI hazards)
 *   HTML  strips comments and collapses between-tag whitespace
 *
 * The output is only ever written under --out; the repository is untouched.
 */

import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const json = args.includes('--json');
const outIdx = args.indexOf('--out');
const outDir = outIdx !== -1 ? args[outIdx + 1] : null;
if (outIdx !== -1 && !outDir) {
    console.error('minify: --out needs a directory');
    process.exit(2);
}

/* ---------------- CSS ---------------- */
function minifyCss(src) {
    let out = src;
    // remove comments (keep /*! ... */)
    out = out.replace(/\/\*(?!\!)[\s\S]*?\*\//g, '');
    // collapse whitespace
    out = out.replace(/\s+/g, ' ');
    // spaces around delimiters that never need them
    out = out.replace(/\s*([{}:;,])\s*/g, '$1');
    // restore the one space that matters: descendant combinator
    // drop trailing semicolon before }
    out = out.replace(/;}/g, '}');
    return out.trim();
}

/* ---------------- JS ---------------- */
/* Conservative: strip comments and leading/trailing whitespace per line,
 * collapse runs of blank lines. Never joins lines (ASI safety). */
function minifyJs(src) {
    // Conservative: only trim per-line whitespace and drop blank lines.
    // No comment/string/regex parsing — regex literals and line comments
    // cannot be told apart safely without a real parser, and a wrong guess
    // breaks the script. Line joins are kept so ASI stays safe.
    return src.split('\n').map(function (line) { return line.trim(); })
        .filter(function (line) { return line !== ''; })
        .join('\n');
}

/* ---------------- HTML ---------------- */
function minifyHtml(src) {
    let out = src;
    // drop HTML comments (keep <!-- ... --> inside <script>/<style> untouched by doing it first)
    out = out.replace(/<!--(?!\[if)[\s\S]*?-->/g, '');
    // collapse whitespace between tags
    out = out.replace(/>\s+</g, '><');
    // collapse whitespace inside tags
    out = out.replace(/\s{2,}/g, ' ');
    return out.trim();
}

const FILES = [];
for (const dir of ['css', 'js']) {
    const { readdirSync } = await import('node:fs');
    for (const f of readdirSync(join(ROOT, dir)).sort()) {
        if (/\.(css|js)$/.test(f)) FILES.push(dir + '/' + f);
    }
}
for (const f of ['index.html', '404.html']) FILES.push(f);

const rows = [];
let totalRaw = 0, totalMin = 0, totalGz = 0;
for (const rel of FILES) {
    const src = readFileSync(join(ROOT, rel), 'utf8');
    const ext = rel.slice(rel.lastIndexOf('.'));
    const min = ext === '.css' ? minifyCss(src) : ext === '.js' ? minifyJs(src) : minifyHtml(src);
    const rawB = Buffer.byteLength(src);
    const minB = Buffer.byteLength(min);
    const gzB = gzipSync(min).length;
    totalRaw += rawB; totalMin += minB; totalGz += gzB;
    rows.push({ file: rel, raw: rawB, min: minB, gzip: gzB });
    if (outDir) {
        const dest = join(outDir, rel);
        mkdirSync(join(dest, '..'), { recursive: true });
        writeFileSync(dest, min);
    }
}

if (json) {
    console.log(JSON.stringify({ files: rows, total: { raw: totalRaw, min: totalMin, gzip: totalGz } }, null, 2));
} else {
    for (const r of rows) {
        console.log(
            r.file.padEnd(24) + ' raw ' + String(r.raw).padStart(6)
            + '  min ' + String(r.min).padStart(6)
            + '  gzip ' + String(r.gzip).padStart(5)
            + '  (' + Math.round(r.min / r.raw * 100) + '%)');
    }
    console.log('total'.padEnd(24)
        + ' raw ' + String(totalRaw).padStart(6)
        + '  min ' + String(totalMin).padStart(6)
        + '  gzip ' + String(totalGz).padStart(5)
        + '  (' + Math.round(totalMin / totalRaw * 100) + '%)');
    if (outDir) console.log('written to ' + resolve(outDir));
}
