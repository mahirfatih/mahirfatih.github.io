#!/usr/bin/env bash
# integration — modules wired together: i18n + designs + content.
# Full strategy lives in test/README.md.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node test/run.mjs --only integration "$@"
