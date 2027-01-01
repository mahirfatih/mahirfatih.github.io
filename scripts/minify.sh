#!/usr/bin/env bash
#
# minify.sh — measure (and optionally write) a minified build, without
# changing the repository. The site ships unminified sources and GitHub Pages
# serves them gzip-compressed; this script answers "what would minifying save?"
# and can write the minified files to a scratch directory.
#
#   scripts/minify.sh                 report raw / minified / gzip per file
#   scripts/minify.sh --out <dir>     also write the minified files to <dir>
#   scripts/minify.sh --json          machine-readable report
#
# No network, no dependencies: the minifier is a small Node program
# (scripts/minify.mjs) that strips comments/whitespace conservatively.
# Exit codes: 0 ok · 2 usage or environment error

set -euo pipefail

cd "$(dirname "$0")/.." || exit 1

OUT=""
JSON=0
while [ $# -gt 0 ]; do
    case "$1" in
        --out)
            OUT="${2:-}"
            if [ -z "$OUT" ]; then echo "minify: --out needs a directory" >&2; exit 2; fi
            shift 2
            ;;
        --json) JSON=1; shift ;;
        -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
        *) echo "minify: unknown argument $1" >&2; exit 2 ;;
    esac
done

ARGS=()
if [ -n "$OUT" ]; then ARGS+=(--out "$OUT"); fi
if [ "$JSON" -eq 1 ]; then ARGS+=(--json); fi
node scripts/minify.mjs "${ARGS[@]}"
