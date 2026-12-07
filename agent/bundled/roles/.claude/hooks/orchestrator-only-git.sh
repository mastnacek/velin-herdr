#!/usr/bin/env bash
# orchestrator-only-git.sh — PreToolUse hook (Bash): only the orchestrator commits and pushes.
# Agents started by Velín have CC_ROLE (coder, tester…); their `git commit` / `git push` is denied
# with an explanation. A session without CC_ROLE (the orchestrator, the user) is not limited.
set -euo pipefail

role="${CC_ROLE:-}"
[[ -z "$role" || "$role" == "orchestrator" ]] && exit 0

# Without jq: the whole JSON input is searched; the command is in it literally.
command="$(cat)"

# git commit / git push, also with options before the subcommand (git -C dir commit),
# anywhere in a chain of commands (a && git commit, …). `"` = the start or the end
# of the value "command" in the JSON.
git_sub='(^|[";&|(]|[[:space:]])git([[:space:]]+-[^[:space:]]+([[:space:]]+[^-[:space:]"][^[:space:]"]*)?)*[[:space:]]+'
deny() {
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"You are %s: %s"}}\n' "$role" "$1"
  exit 0
}

if grep -qE "${git_sub}(commit|push)([[:space:]\"]|\$)" <<<"$command"; then
  deny "only the orchestrator commits and pushes. Leave the changes in the working tree and propose a commit message in your final report."
fi
# Clean-up after a merge (worktrees, branches) is the orchestrator's too.
if grep -qE "${git_sub}(worktree[[:space:]]+(remove|prune)|branch[[:space:]]+(.*[[:space:]])?(-d|-D|--delete)([[:space:]\"]|\$))" <<<"$command"; then
  deny "only the orchestrator deletes worktrees and branches. Say in your report what should be cleaned up."
fi
exit 0
