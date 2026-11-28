#!/usr/bin/env bash
# sanity — the core domain once over: content shape, TR/EN parity, key resolution.
# Full strategy lives in test/README.md.
set -euo pipefail
cd "$(dirname "$0")/.."
exec node test/run.mjs --only sanity "$@"
