---
type: Todo
title: "Coder brief SPAI-173: gate runs once per tree, tests in parallel"
timestamp: 2026-12-11 14:51:37
status: done
source: claude-code
tags: [agent, coder, gate]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro SPAI-173: brána běží jednou na strom, testy paralelně"
done_evidence: "check.sh exit 0 1m56s, stamp hit 1.2s, review Approve"
---

# SPAI-174: Coder brief SPAI-173: gate runs once per tree, tests in parallel

x Coder brief SPAI-173: gate runs once per tree, tests in parallel @velin-herdr :agent:coder:gate:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-gate-once (your cwd)
ALLOWED_PATHS: tools/check.sh and .githooks/pre-commit (both listed in .claude/allow-gate by the orchestrator), new tools/gate-stamp.test.mjs, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh green (no ./install.sh, no screenshots)
HARD_CONSTRAINTS: line at most 140 chars; never write into gate logs or fake gate output; every test still runs and a failing test still fails the gate with its output shown; no test is skipped or removed; comments in English; no git write commands; end every background shell before the final report.
Goal: read SPAI-173. check.sh runs three times per task (coder, orchestrator, pre-commit) and takes over 10 minutes.
Steps:
1. Measure first: time of each tools/*.test.mjs on main (report the five slowest and the total).
2. Parallel: run the test files a few at a time (e.g. 4, overridable by GATE_JOBS), keep the output of a failing test and print it; exit non-zero if any fails; the 'test ok: <file>' lines stay, one per file.
3. Stamp: when every check passes, check.sh writes a stamp into the git common dir (git rev-parse --git-common-dir)/velin-gate-ok: the tree id of the working tree it checked (e.g. a temporary index: GIT_INDEX_FILE=<tmp> git add -A && git write-tree, run from the checkout, untracked files included, ignored excluded) and nothing else. .githooks/pre-commit computes the same id for the working tree and skips only the check.sh call on an exact match, printing 'pre-commit: gate already green for tree <id>'; any difference or missing stamp runs check.sh as today. The contrast check in pre-commit stays as it is. A stamp from another worktree must not match unless the trees are identical.
4. Tests in tools/gate-stamp.test.mjs (temp repo, never the real one): stamp written after green, match skips, a changed file or an untracked new file reruns, a failing check writes no stamp.
5. Report the old and the new total time (check.sh, and a second commit-style run that hits the stamp).
Commit proposal: "⚡ perf(gate): tests run in parallel, pre-commit skips a tree the gate already passed (SPAI-173)"

## Log
- 2026-12-11 15:12 (claude-code) Merged after review Approve. Measured: tests 297 s serial -> check.sh 1m56s with 4 jobs (floor: guard-probes 101 s); commit on a stamped tree 1.2 s. Minor not fixed: F1 tree id taken before the tests (a change and revert during a run is not noticed); the stamp covers the working tree, not a partial staging.
- 2026-12-11 15:12 (spai) done: check.sh exit 0 1m56s, stamp hit 1.2s, review Approve
