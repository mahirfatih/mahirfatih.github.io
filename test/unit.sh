#!/usr/bin/env bash
# unit — isolated logic: render functions and toggles on synthetic input.
# Full strategy lives in test/README.md.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node test/run.mjs --only unit "$@"
