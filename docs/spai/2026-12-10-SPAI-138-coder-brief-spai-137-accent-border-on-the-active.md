---
type: Todo
title: "Coder brief SPAI-137: accent border on the active project tab and the active centre tab"
timestamp: 2026-12-10 09:42:52
status: done
source: claude-code
tags: [agent, coder, ui]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro kodéra SPAI-137: zvýrazněný okraj u aktivní karty projektu a aktivní středové karty"
done_evidence: "8312152 (7949be5), bash tools/check.sh exit 0, arch from main ok, screenshot dark theme, reviewer Approve"
---

# SPAI-138: Coder brief SPAI-137: accent border on the active project tab and the active centre tab

x Coder brief SPAI-137: accent border on the active project tab and the active centre tab @velin-herdr :agent:coder:ui:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-137
ALLOWED_PATHS: mods/velin-projects/main.js, mods/velin-centre/main.js, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2; both files have R2 exceptions that must not grow). Colours only from theme() with a fallback (no hex). Change only the border colour of the active tab; fill, text, bold, hover, badges and the panel toggles stay. End every background shell before the final report. No git writes, no spai, no claude -p.

Goal (SPAI-137, the user's choice): the active tab is hard to tell apart in the light theme. Mark it with a 1 px border in the theme accent colour.

Steps:
1. mods/velin-projects/main.js:77: the active project tab's border becomes t.accent (inactive stays t.chrome).
2. mods/velin-centre/main.js: the active tab of TABS (Chat, SPAI Kanban, Agenti) gets the same t.accent border (inactive unchanged). Leave PANELS (Soubory, Změny), the full-screen button and the weather chip as they are.
3. Run the GATE. There is no unit to test (a style value); the orchestrator checks it with a screenshot after the merge.

Report: the diff summary, the GATE output, anything you could not do.
Commit proposal: 💄 style(tabs): accent border on the active project and centre tab (SPAI-137)

## Log
- 2026-12-10 09:48 (spai) done: 8312152 (7949be5), bash tools/check.sh exit 0, arch from main ok, screenshot dark theme, reviewer Approve
