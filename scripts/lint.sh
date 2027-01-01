#!/usr/bin/env bash
#
# lint.sh — one entry point for the static checks, run by hand before a push.
#
# It parses every shipping script with 'node --check', then runs the three
# static checks in scripts/checks/. No network, no browser, no dependencies.
#
# There are no flags. Run it from anywhere; it works from the repository root.
set -euo pipefail

cd "$(dirname "$0")/.." || exit 1

fail=0
run() {
    local name="$1"
    shift
    printf '\n== %s ==\n' "$name"
    if "$@"; then
        printf '   ok\n'
    else
        printf '   FAILED\n' >&2
        fail=1
    fi
}

run "node --check (js, mjs)" bash -c '
    status=0
    while IFS= read -r file; do
        node --check "$file" || status=1
    done < <(git ls-files "*.js" "*.mjs")
    exit "$status"
'
run "check-sast" node scripts/checks/check-sast.mjs
run "check-links" node scripts/checks/check-links.mjs
run "check-naming" node scripts/checks/check-naming.mjs

printf '\n'
if [ "$fail" -eq 0 ]; then
    printf 'all static checks clean\n'
else
    printf 'static checks failed\n' >&2
fi
exit "$fail"
