#!/usr/bin/env bash
# The checks a commit must pass: syntax of the agent and tool scripts, then every tools/*.test.mjs.
set -euo pipefail
cd "$(dirname "$0")/.."

for f in agent/*.mjs tools/*.mjs; do
  node --check "$f"
  echo "syntax ok: $f"
done
for t in tools/*.test.mjs; do
  node "$t" > /dev/null
  echo "test ok: $t"
done
