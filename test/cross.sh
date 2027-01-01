#!/usr/bin/env bash
# cross — curl-style HTTP checks and every Chromium-family browser on disk.
# Full strategy lives in test/README.md.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node test/run.mjs --only cross "$@"
