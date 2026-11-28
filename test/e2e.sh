#!/usr/bin/env bash
# e2e — end to end: real Chrome journeys, console and network clean.
# Full strategy lives in test/README.md.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node test/run.mjs --only e2e "$@"
