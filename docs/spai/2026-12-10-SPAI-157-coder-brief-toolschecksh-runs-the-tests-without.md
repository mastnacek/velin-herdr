---
type: Todo
title: "Coder brief: tools/check.sh runs the tests without the hook's GIT_* variables"
timestamp: 2026-12-10 19:13:44
status: done
source: claude-code
tags: [agent, coder, gate]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro kodéra: tools/check.sh spustí testy bez GIT_* proměnných hooku"
done_evidence: "629321b, gate plain 0 and with bogus GIT_* 0 (main: 1), arch ok"
---

# SPAI-157: Coder brief: tools/check.sh runs the tests without the hook's GIT_* variables

x Coder brief: tools/check.sh runs the tests without the hook's GIT_* variables @velin-herdr :agent:coder:gate:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/check-gitenv
ALLOWED_PATHS: tools/check.sh (listed in .claude/allow-gate by the orchestrator)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh exits 0, and also exits 0 when started with GIT_DIR=.claude/tmp/nogit GIT_INDEX_FILE=.claude/tmp/noindex in the environment
HARD_CONSTRAINTS: a line at most 140 characters. Change only tools/check.sh, by at most a few lines; the syntax and test loops stay as they are. No new files, no new dependencies. Edit only with the Edit tool. End every background shell before the final report. No git writes, no spai, no claude -p.

Problem: git's pre-commit hook (.githooks/pre-commit) runs tools/check.sh with GIT_DIR, GIT_INDEX_FILE and other GIT_* variables of the commit in progress. Every test then inherits them, so a test that runs git (init, add, commit) in a temporary repo works on the real repository instead: on 2026-12-10 a test committed "init" into an agent branch, set core.bare=true on the main repo and registered a worktree and a branch there. Run outside the hook with bogus GIT_* values, today's gate also fails (tools/repo-guard.test.mjs:94).

Steps:
1. Show the failure first: run `GIT_DIR=.claude/tmp/nogit GIT_INDEX_FILE=.claude/tmp/noindex bash tools/check.sh` and keep its output (it fails today).
2. In tools/check.sh, right after the cd, unset every environment variable whose name starts with GIT_ (e.g. a loop over `compgen -e | grep '^GIT_'`), with a one-line comment why. Git then finds the repository from the working folder, as in a plain run.
3. Run the GATE both ways (plain, and with the bogus GIT_* values).

Report: the output of step 1, the diff, both GATE runs, and anything you could not do.
Commit proposal: 🐛 fix(gate): check.sh runs the tests without the commit hook's GIT_* variables

## Log
- 2026-12-10 19:24 (claude-code) Reviewer skipped (2-line gate change, no new logic). Red: on main GIT_DIR=.claude/tmp/nogit GIT_INDEX_FILE=.claude/tmp/noindex bash tools/check.sh exits 1; branch exits 0 both plain and with them.
- 2026-12-10 19:24 (spai) done: 629321b, gate plain 0 and with bogus GIT_* 0 (main: 1), arch ok
