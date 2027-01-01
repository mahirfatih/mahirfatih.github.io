#!/usr/bin/env bash
# ui — automated UI: the markup contract, read from the HTML.
# Full strategy lives in test/README.md.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node test/run.mjs --only ui "$@"
