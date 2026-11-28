#!/usr/bin/env bash
# smoke — fast post-change gate: files, JSON, JS, HTTP.
# Full strategy lives in test/README.md.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node test/run.mjs --only smoke "$@"
