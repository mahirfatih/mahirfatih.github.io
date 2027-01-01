/* ==========================================================================
   harness.mjs — assertions and per-suite bookkeeping.
   The site has no build step; the tests keep it that way. No dependencies.
   ========================================================================== */

export const STOP = Symbol('failfast');

export function createContext(name, options = {}) {
    const failFast = options.failFast === true;
    const verbose = options.verbose === true;
    const log = options.log || function () {};

    const ctx = {
        name: name,
        checks: 0,
        failures: [],
        warnings: [],
        skipped: false,
        skipReason: '',

        ok: function (condition, message, detail) {
            ctx.checks++;
            if (condition) {
                if (verbose) log('    ok   ' + message);
                return true;
            }
            ctx.failures.push({ suite: name, message: message, detail: detail || '' });
            if (verbose) log('    FAIL ' + message + (detail ? '\n         ' + detail : ''));
            if (failFast) throw STOP;
            return false;
        },

        equal: function (actual, expected, message) {
            return ctx.ok(Object.is(actual, expected), message,
                'expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
        },

        deepEqual: function (actual, expected, message) {
            const a = JSON.stringify(actual);
            const b = JSON.stringify(expected);
            return ctx.ok(a === b, message, 'expected ' + b + '\n         got      ' + a);
        },

        includes: function (haystack, needle, message) {
            return ctx.ok(String(haystack).indexOf(needle) !== -1, message,
                'missing ' + JSON.stringify(needle));
        },

        excludes: function (haystack, needle, message) {
            return ctx.ok(String(haystack).indexOf(needle) === -1, message,
                'found ' + JSON.stringify(needle) + ' where it should not be');
        },

        matches: function (haystack, pattern, message) {
            return ctx.ok(pattern.test(String(haystack)), message,
                'no match for ' + pattern);
        },

        fail: function (message, detail) {
            return ctx.ok(false, message, detail);
        },

        /* Not a failure: something worth printing at the end of a run. */
        warn: function (message) {
            ctx.warnings.push({ suite: name, message: message });
            if (verbose) log('    warn ' + message);
        },

        skip: function (reason) {
            ctx.skipped = true;
            ctx.skipReason = reason;
        }
    };

    return ctx;
}
