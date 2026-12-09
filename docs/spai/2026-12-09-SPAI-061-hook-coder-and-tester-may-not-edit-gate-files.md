---
type: Todo
title: "Hook: coder and tester may not edit gate files unless the orchestrator allows the path"
timestamp: 2026-12-09 08:49:26
status: done
source: claude-code
tags: [agent, coder, orchestration, gate, hooks]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Hook: kodér a tester nesmí upravovat soubory brány, pokud orchestrátor nepovolí cestu"
done_evidence: "67dbaed, merge 57e1708, bash tools/check.sh exit 0, live deny in coder session"
---

# SPAI-061: Hook: coder and tester may not edit gate files unless the orchestrator allows the path

x Hook: coder and tester may not edit gate files unless the orchestrator allows the path @velin-herdr :agent:coder:orchestration:gate:hooks:

Source: role review 2026-12-08, recommendation 3. Today a coder or tester can edit the checks that judge its own branch (tools/check.sh, tools/arch.test.mjs, existing tests, .githooks, .claude hooks and settings). SPAI-060 guards raised arch exceptions; this guards the rest. A guard against mistakes, not a security boundary: Bash writes stay possible and are caught by the orchestrator's gate-file diff (CLAUDE.md, After DONE step 2).

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/gate-files (branch agent/gate-files)
ALLOWED_PATHS: .claude/hooks/repo-guard.mjs, .claude/settings.json, tools/repo-guard.test.mjs, .gitignore, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS: no git write commands, no claude -p, no SPAI writes; do not start agents; comments in English; the existing repo-guard checks and their tests keep working unchanged.

Rule: a new check "gate-files" in .claude/hooks/repo-guard.mjs, for Edit, Write, MultiEdit and NotebookEdit, active only when CC_ROLE is coder or tester (other roles and the orchestrator: no change). It denies a path (relative to the project root, as relative() does today) when it is a gate file:
- tools/check.sh, tools/arch.test.mjs;
- tools/*.test.mjs that exists on main (git -C <project> cat-file -e main:<path>); a new test file, and later edits of it, stay allowed; when git or main is unavailable, treat existing test files as gated;
- anything under .githooks/;
- anything under .claude/ except .claude/tmp/ (scratch) and .claude/worktrees/.
Not gated: tools/arch-exceptions.txt (SPAI-060 checks it), everything else.
Allow list: the orchestrator writes .claude/allow-gate (one repo-relative path per line, # comments) in the worktree before it starts the coder, copied from the brief's ALLOWED_PATHS. A gate file listed there is allowed. .claude/allow-gate itself is a gate file (outside .claude/tmp), so the coder cannot widen it with Edit/Write. Add .claude/allow-gate to .gitignore.
Deny message: name the path and say "gate file: ask the orchestrator to list it in .claude/allow-gate".

Steps:
1. Reproduction tests first in tools/repo-guard.test.mjs (its existing style, run(check, tool, input, role)): coder Edit tools/check.sh -> deny; tester Write .claude/settings.json -> deny; coder Edit an existing test that exists on main -> deny; coder Write a new tools/x-new.test.mjs -> allow; coder Edit tools/arch-exceptions.txt -> allow; coder Write .claude/tmp/a.txt -> allow; coder Edit .claude/allow-gate -> deny; orchestrator and reviewer roles -> no gate-files deny; a path listed in .claude/allow-gate -> allow (create the file in a temp project dir or under the test's root and remove it after). Run them before the rule exists and keep the red output.
2. Implement the check; register it in .claude/settings.json for the Edit/Write matcher next to no-code-edit.
3. Run the gate.

Report: red output of step 1, the diff summary, the gate output tail, anything left open (e.g. what happens in a worktree where CLAUDE_PROJECT_DIR is the worktree).
Commit proposal: 🔒 feat(hooks): coder and tester may not edit gate files unless allowed

## Log
- 2026-12-09 09:08 (claude-code) Review Approve (reviewer-gate-files); F1 (case-sensitive path match) filed as its own task. Live: the hook denied the coder its own Edit on tools/repo-guard.test.mjs until the orchestrator wrote .claude/allow-gate; CLAUDE.md now says to write allow-gate before the first message. Orchestrator red: unknown check gate-files on main.
- 2026-12-09 09:08 (spai) done: 67dbaed, merge 57e1708, bash tools/check.sh exit 0, live deny in coder session
