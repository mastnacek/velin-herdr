---
type: Todo
title: "Coder brief SPAI-116: repo-guard keeps a worktree session inside its worktree"
timestamp: 2026-12-10 16:37:50
status: done
source: claude-code
tags: [agent, coder, hooks, security]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro SPAI-116: repo-guard udržuje sezení worktree uvnitř svého worktree"
done_evidence: "fbc9ee5 (a681881, fe7b049), bash tools/check.sh exit 0, arch from main ok, probe tables: main checkout and other worktrees denied via Edit and shell, own worktree and temp allowed; reviewer Approve after one fix round"
---

# SPAI-155: Coder brief SPAI-116: repo-guard keeps a worktree session inside its worktree

x Coder brief SPAI-116: repo-guard keeps a worktree session inside its worktree !high @velin-herdr :agent:coder:hooks:security:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-116
ALLOWED_PATHS: .claude/hooks/repo-guard.mjs (listed in .claude/allow-gate by the orchestrator), tools/repo-guard-scope.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (all existing repo-guard tests stay green unchanged)
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2). Do not edit .claude/settings.json or existing tests; every other rule keeps its behaviour. Edit files only with the Edit/Write tools. No new dependencies. End every background shell before the final report. No git writes, no spai, no claude -p.

Problem (SPAI-116): relative() in .claude/hooks/repo-guard.mjs (lines 18-27) resolves a file against CLAUDE_PROJECT_DIR and returns "" for any path outside it, and every check treats "" as allowed. A coder or tester runs with CLAUDE_PROJECT_DIR = its worktree (<main>/.claude/worktrees/<name>), so an Edit of the main checkout by absolute path (D:/01_programovani/velin-herdr/tools/check.sh, docs/spai/x.md) passes every check (proven 2026-12-09). Three smaller defects in the same file: no-code-edit matches code folders case-sensitively (MODS/x.js passes on Windows); the one-line check scans from the velin-agent match to the end of the command, so a later quoted multi-line argument (a velin-agent send followed by && git commit -m with a newline inside its quotes) is denied falsely; no-cd-worktree misses Set-Location -Path:<dir>/.claude/worktrees/x and more than one switch before the path.

Steps:
1. Tests first in tools/repo-guard-scope.test.mjs (run the hook as a child process like tools/repo-guard.test.mjs, with CLAUDE_PROJECT_DIR set to <repo>/.claude/worktrees/t for coder and tester):
   - denied for coder and tester (check gate-files, tools Edit, Write, NotebookEdit): <repo>/tools/check.sh, <repo>/docs/spai/x.md, <repo>/mods/x.js, <repo>/.claude/worktrees/other/mods/x.js (another worktree);
   - allowed for coder: <repo>/.claude/worktrees/t/mods/x.js, a relative mods/x.js, <repo>/.claude/worktrees/t/.claude/tmp/x.txt, an absolute path outside the main checkout (C:/Users/u/AppData/Local/Temp/x.txt);
   - orchestrator (role "", CLAUDE_PROJECT_DIR = <repo>): no-code-edit denies a Write of MODS/X.JS like mods/x.js;
   - one-line: allowed a velin-agent send of "hi" followed by && git commit -m with a newline inside its quotes; still denied a velin-agent send whose own quoted text has a newline;
   - no-cd-worktree (orchestrator): denied Set-Location -Path:D:/r/.claude/worktrees/x and Set-Location -LiteralPath -PassThru D:/r/.claude/worktrees/x.
   Run it red and keep the output.
2. In gate-files (it already runs on Edit/Write/MultiEdit/NotebookEdit for coder and tester): when CLAUDE_PROJECT_DIR is a worktree (<main>/.claude/worktrees/<name>), deny any file whose resolved path is inside <main> but not inside that worktree, with the reason "outside your worktree: edit only files of <worktree>". Paths outside <main> keep today's behaviour. Compare paths case-insensitively with / separators.
3. no-code-edit: match the code folders on the lowercased relative path.
4. one-line: scan only from the velin-agent match to the first unquoted ; & | or newline.
5. no-cd-worktree: accept -Name:value switches and any number of switches before the path.
6. Run the new test, the existing repo-guard tests and the GATE.

Report: the red output of step 1, the diff summary, the green tests and GATE output, and anything you could not do.
Commit proposal: 🔒 fix(repo-guard): keep a worktree session inside its worktree; case, one-line and cd fixes (SPAI-116)

## Log
- 2026-12-10 16:48 (spai) done: fbc9ee5 (a681881, fe7b049), bash tools/check.sh exit 0, arch from main ok, probe tables: main checkout and other worktrees denied via Edit and shell, own worktree and temp allowed; reviewer Approve after one fix round
