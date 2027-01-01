#!/usr/bin/env bash
# regression — release-style pass: every scope, no skips tolerated.
# Full strategy lives in test/README.md.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node test/run.mjs --strict "$@"
