#!/usr/bin/env node
/* ==========================================================================
   run.mjs — the single test runner.
   node test/run.mjs                 all eight scopes
   node test/run.mjs --only e2e      one scope
   node test/run.mjs --list          what exists
   --strict  a skipped scope fails the run (release gate)
   --verbose print every passing check
   ========================================================================== */

import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createContext, STOP } from './lib/harness.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/* Order matters: cheap first, the browser last. */
const SUITES = ['smoke', 'sanity', 'unit', 'ui', 'integration', 'e2e', 'cross', 'regression'];

const LABEL = {
    smoke: 'fast post-change gate',
    sanity: 'core domain once over',
    unit: 'isolated logic',
    ui: 'automated UI (static)',
    integration: 'modules wired together',
    e2e: 'end to end (real browser)',
    cross: 'http + several browsers',
    regression: 'release-style pass'
};

const TTY = process.stdout.isTTY === true;
const paint = function (code) {
    return function (text) { return TTY ? '\u001b[' + code + 'm' + text + '\u001b[0m' : text; };
};
const green = paint('32');
const red = paint('31');
const yellow = paint('33');
const dim = paint('2');
const bold = paint('1');

function parseArgs(argv) {
    const options = { only: [], verbose: false, failFast: false, strict: false, list: false, help: false };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--only') {
            options.only = options.only.concat(String(argv[++i] || '').split(','));
        } else if (arg.indexOf('--only=') === 0) {
            options.only = options.only.concat(arg.slice(7).split(','));
        } else if (arg === '--verbose' || arg === '-v') {
            options.verbose = true;
        } else if (arg === '--fail-fast' || arg === '--bail') {
            options.failFast = true;
        } else if (arg === '--strict') {
            options.strict = true;
        } else if (arg === '--list') {
            options.list = true;
        } else if (arg === '--help' || arg === '-h') {
            options.help = true;
        } else if (arg.charAt(0) !== '-') {
            options.only = options.only.concat(arg.split(','));
        }
    }
    options.only = options.only.map(function (name) { return name.trim(); }).filter(Boolean);
    return options;
}

function usage() {
    process.stdout.write([
        '',
        bold('mahirfatih.github.io — test runner'),
        '',
        '  node test/run.mjs                  run all eight scopes',
        '  node test/run.mjs --only e2e       run one scope',
        '  node test/run.mjs --only smoke,ui  run several',
        '  node test/run.mjs --list           list the scopes',
        '  node test/run.mjs --strict         a skipped scope fails the run',
        '  node test/run.mjs --verbose        print every check',
        '',
        '  shell wrappers: test/{smoke,sanity,unit,ui,integration,e2e,cross,regression}.sh',
        ''
    ].join('\n'));
}

function millis(value) {
    return value < 1000 ? Math.round(value) + ' ms' : (value / 1000).toFixed(1) + ' s';
}

function pad(text, width) {
    let out = String(text);
    while (out.length < width) out += ' ';
    return out;
}

async function main() {
    const options = parseArgs(process.argv.slice(2));

    if (options.help) {
        usage();
        return 0;
    }

    if (options.list) {
        process.stdout.write('\n' + bold('scopes') + '\n');
        for (const name of SUITES) {
            process.stdout.write('  ' + pad(name, 13) + dim(LABEL[name]) + '\n');
        }
        process.stdout.write('\n');
        return 0;
    }

    const selected = options.only.length ? options.only : SUITES;
    const unknown = selected.filter(function (name) { return SUITES.indexOf(name) === -1; });
    if (unknown.length) {
        process.stderr.write(red('unknown scope: ' + unknown.join(', ')) + '\n');
        process.stderr.write('known scopes: ' + SUITES.join(', ') + '\n');
        return 2;
    }

    process.stdout.write('\n' + bold('mahirfatih.github.io — test suite') + '\n');
    process.stdout.write(dim(ROOT + ' · node ' + process.version) + '\n\n');

    const results = [];
    const started = Date.now();

    for (const name of selected) {
        const context = createContext(name, {
            verbose: options.verbose,
            failFast: options.failFast,
            log: function (line) { process.stdout.write(line + '\n'); }
        });

        const at = Date.now();
        let module = null;

        try {
            module = await import('./lib/suites/' + name + '.mjs');
            await module.run(context, { root: ROOT });
        } catch (error) {
            if (error !== STOP) {
                context.fail('suite crashed', String(error && error.stack ? error.stack.split('\n').slice(0, 3).join('\n         ') : error));
            }
        }

        const elapsed = Date.now() - at;
        results.push({ name: name, ctx: context, elapsed: elapsed, title: module ? module.title : '' });

        const state = context.failures.length
            ? red('FAIL')
            : context.skipped ? yellow('SKIP') : green('ok  ');

        process.stdout.write('  ' + pad(name, 13) + state + '  ' +
            pad(context.checks + ' checks', 13) + dim(millis(elapsed)) +
            (context.skipped ? '  ' + dim(context.skipReason) : '') + '\n');
    }

    /* ---- failures ---- */
    const failed = results.filter(function (result) { return result.ctx.failures.length; });
    if (failed.length) {
        process.stdout.write('\n' + red(bold('failures')) + '\n');
        for (const result of failed) {
            for (const failure of result.ctx.failures) {
                process.stdout.write('  ' + red('✗') + ' ' + dim('[' + failure.suite + ']') + ' ' + failure.message + '\n');
                if (failure.detail) {
                    process.stdout.write('    ' + dim(failure.detail.replace(/\n/g, '\n    ')) + '\n');
                }
            }
        }
    }

    /* ---- warnings ---- */
    const warnings = results.reduce(function (all, result) { return all.concat(result.ctx.warnings); }, []);
    if (warnings.length) {
        process.stdout.write('\n' + yellow(bold('warnings')) + '\n');
        for (const warning of warnings) {
            process.stdout.write('  ' + yellow('!') + ' ' + dim('[' + warning.suite + ']') + ' ' + warning.message + '\n');
        }
    }

    /* ---- summary ---- */
    const checks = results.reduce(function (sum, result) { return sum + result.ctx.checks; }, 0);
    const failures = results.reduce(function (sum, result) { return sum + result.ctx.failures.length; }, 0);
    const skipped = results.filter(function (result) { return result.ctx.skipped; });
    const total = Date.now() - started;

    process.stdout.write('\n  ' + results.length + ' scopes · ' + checks + ' checks · ' +
        (failures ? red(failures + ' failed') : green('0 failed')) + ' · ' +
        (skipped.length ? yellow(skipped.length + ' skipped') : '0 skipped') + ' · ' +
        dim(millis(total)) + '\n\n');

    if (failures) return 1;
    if (options.strict && skipped.length) {
        process.stderr.write(red('--strict: ' + skipped.length + ' scope(s) skipped') + '\n');
        return 1;
    }
    return 0;
}

main().then(function (code) { process.exit(code); }).catch(function (error) {
    process.stderr.write(red('runner crashed: ' + (error && error.stack ? error.stack : error)) + '\n');
    process.exit(2);
});
