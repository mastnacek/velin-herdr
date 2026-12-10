---
type: Todo
title: "Coder brief SPAI-088: Kanban finds the project root from a Windows subfolder"
timestamp: 2026-12-10 21:24:01
status: done
source: claude-code
tags: [agent, coder, kanban]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručný popis pro SPAI-088: Kanban najde kořen projektu z podsložky Windows"
done_evidence: "2510253 (b3d0359), bash tools/check.sh exit 0, arch from main ok, install ok, herdr status [], reviewer Approve"
---

# SPAI-159: Coder brief SPAI-088: Kanban finds the project root from a Windows subfolder

x Coder brief SPAI-088: Kanban finds the project root from a Windows subfolder @velin-herdr :agent:coder:kanban:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-088
ALLOWED_PATHS: mods/velin-kanban/features/board/loader.js, mods/velin-kanban/model/ (one new pure file or an existing one), tools/kanban-root.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh, then ./install.sh --no-switch and herdr-app status | jq -c .errors must print []
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2). VSA: the pure rule goes into mods/velin-kanban/model/, loader.js only uses it. No new dependencies. End every background shell before the final report. No git writes, no spai, no claude -p.

Problem (SPAI-088): Loader.find (mods/velin-kanban/features/board/loader.js:72-84) walks up from a terminal's cwd to the folder that has docs/spai/.index.json, splitting on "/" only. On Windows the cwd has backslashes (D:\01_programovani\velin-herdr\mods): lastIndexOf("/") is -1, so slice(0, -1) just cuts the last character, and `!up.includes("/")` stops the walk. A terminal in a project subfolder gets no board ("V tomhle projektu není docs/spai."). Line 55 also splits the project name on "/" only, so a backslash root would show the whole path as the name.

Steps:
1. Tests first in tools/kanban-root.test.mjs for a pure function in mods/velin-kanban/model/, e.g. ancestors(folder) returning the folder and its parents with "/" separators, nearest first, at most 8: "D:\\01_programovani\\velin-herdr\\mods" gives D:/01_programovani/velin-herdr/mods, D:/01_programovani/velin-herdr, D:/01_programovani, D:/ (or D:, decide and say which); a trailing slash or backslash is ignored; a POSIX path /home/u/p/sub works the same up to /; and the project name of the root (last path part) for both separators. Run it red and keep the output.
2. Use it in Loader.find (and for the name at line 55), so the walk and the name work for both separators.
3. Run the test and the GATE.

Report: the red output of step 1, the diff summary, the green test and GATE output, and what you could not verify (the orchestrator checks the board live from a subfolder terminal).
Commit proposal: 🐛 fix(kanban): find the project root from a Windows subfolder (SPAI-088)

## Log
- 2026-12-10 21:36 (spai) done: 2510253 (b3d0359), bash tools/check.sh exit 0, arch from main ok, install ok, herdr status [], reviewer Approve
