#!/usr/bin/env bash
# The checks a commit must pass: syntax of the agent and tool scripts, then every tools/*.test.mjs
# (GATE_JOBS at a time, default 4). After a green run the id of the checked working tree is stamped
# into <git common dir>/velin-gate-ok, so the pre-commit hook can skip a tree the gate already passed.
# `check.sh --tree-id` only prints that id (working tree incl. untracked files, ignored files excluded).
set -euo pipefail
cd "$(dirname "$0")/.."
# The commit hook passes GIT_DIR, GIT_INDEX_FILE...; tests running git in temp repos would hit the real one.
for v in $(compgen -e | grep '^GIT_' || true); do unset "$v"; done

tree_id() {
  local idx
  idx="$(mktemp)"
  rm -f "$idx"
  GIT_INDEX_FILE="$idx" git add -A
  GIT_INDEX_FILE="$idx" git write-tree
  rm -f "$idx"
}

if [ "${1:-}" = "--tree-id" ]; then
  tree_id
  exit 0
fi

tree="$(tree_id)"

for f in agent/*.mjs tools/*.mjs; do
  node --check "$f"
  echo "syntax ok: $f"
done

# One test file; a failing one prints its whole output in a single write so parallel runs do not interleave it.
run_test() {
  local out
  if out="$(node "$1" 2>&1)"; then
    echo "test ok: $1"
  else
    printf 'test FAILED: %s\n%s\n' "$1" "$out"
    return 1
  fi
}
export -f run_test

ls tools/*.test.mjs | xargs -P "${GATE_JOBS:-4}" -I{} bash -c 'run_test {}'

echo "$tree" > "$(git rev-parse --path-format=absolute --git-common-dir)/velin-gate-ok"
echo "check: green, tree $tree stamped"
