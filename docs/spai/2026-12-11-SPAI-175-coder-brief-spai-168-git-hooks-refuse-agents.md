---
type: Todo
title: "Coder brief SPAI-168: git hooks refuse agents changes to main and pushes"
timestamp: 2026-12-11 17:01:43
status: done
source: claude-code
tags: [agent, coder, security, guard]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro kodéra SPAI-168: git hooky zamítají změny agentů v main a pushi"
done_evidence: "ed736fb, check.sh exit 0, live hook probes, review Approve"
---

# SPAI-175: Coder brief SPAI-168: git hooks refuse agents changes to main and pushes

x Coder brief SPAI-168: git hooks refuse agents changes to main and pushes @velin-herdr :agent:coder:security:guard:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-git-hooks (your cwd)
ALLOWED_PATHS: .githooks/reference-transaction and .githooks/pre-push (new; .githooks/ is listed in .claude/allow-gate), agent/bundled/roles/.claude/hooks/agent-no-spawn.sh (only the CC_ROLE rule of step 3), new tools/git-hooks.test.mjs, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh green (no ./install.sh, no screenshots)
HARD_CONSTRAINTS: line at most 140 chars; do not change git config of the real repo (the orchestrator sets core.hooksPath after the merge); tests only in temp repos with their own core.hooksPath; never write into gate logs; comments in English; no git write commands in the real repo; end every background shell before the final report.
Goal: read SPAI-168 and its log (the design is decided there).
Steps:
1. .githooks/reference-transaction (bash, state 'prepared' only; read '<old> <new> <ref>' lines from stdin): the process is an agent when CC_ROLE is set and not orchestrator, or when git rev-parse --show-toplevel is under <main checkout>/.claude/worktrees/ (main checkout = parent of git rev-parse --git-common-dir). For an agent deny (exit 1 with a one-line message 'only the orchestrator ...'): any update of refs/heads/main, of any refs/heads/* other than the branch checked out in the agent's worktree when that branch is agent/<name>, any refs/tags/*, any deletion (new = zero id) of a branch. Allow everything else (HEAD, ORIG_HEAD, refs/stash and the like only when not a branch or tag). When neither marker is present: allow everything. When the orchestrator commits on an agent branch with git -C <wt>, the worktree marker holds but CC_ROLE=orchestrator: the worktree's own branch moves, that is allowed by the rule above.
2. .githooks/pre-push: deny every push for an agent (same two markers).
3. agent-no-spawn.sh: for agents deny commands that clear or change CC_ROLE (env -u CC_ROLE, unset CC_ROLE, CC_ROLE=... before a command, export CC_ROLE=..., Remove-Item Env:CC_ROLE, $env:CC_ROLE = ...).
4. tools/git-hooks.test.mjs (temp main repo + a worktree under .claude/worktrees/x on agent/x, core.hooksPath set in the temp repo to the new hooks): CC_ROLE=coder in the worktree: commit on agent/x allowed, git branch -f main, git update-ref refs/heads/main, git tag, git branch -D, git push to a temp bare remote denied; CC_ROLE unset in the worktree: the same denials (worktree marker); CC_ROLE=coder in the main checkout: commit on main denied; CC_ROLE=orchestrator in the main checkout: commit, merge, tag, push allowed; CC_ROLE=orchestrator via git -C <worktree>: commit on agent/x allowed. Plus the step 3 guard cases.
Report: files, test output, gate last lines, what is not covered. Commit proposal: "🔒 feat(git): hooks refuse agents changes to main, tags, branch deletion and pushes (SPAI-168)"

## Log
- 2026-12-11 17:10 (claude-code) Review 1: F1 (git -c core.hooksPath, git config, GIT_CONFIG_*, --git-dir) refuted: orchestrator-only-git.sh already denies all those forms for agents (probe 2026-12-11), second layer as designed. F2-F4 sent to the coder.
- 2026-12-11 17:18 (claude-code) Merged ed736fb after review 2 Approve. core.hooksPath set to D:/01_programovani/velin-herdr/.githooks (absolute); live: CC_ROLE=coder in a worktree cannot move main or tag (ref updates aborted by hook), orchestrator worktree add/remove/branch -d work. agent-no-spawn.sh CC_ROLE rule ported to Velin 41bdb41 (mvnw test exit 0). Limit: worktree folder name must equal the agent/<name> branch (velin-agent --worktree does that).
- 2026-12-11 17:18 (spai) done: ed736fb, check.sh exit 0, live hook probes, review Approve
