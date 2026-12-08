---
type: Todo
title: "Brief: tools/robot.mjs checks its input before it touches sheets/ and leaves unchanged robot PNGs alone"
timestamp: 2026-12-08 09:40:40
status: done
source: claude-code
tags: [agent, coder, tools]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: tools/robot.mjs kontroluje svůj vstup předtím, než zasáhne do sheets/, a ponechává beze změny robotí PNG soubory."
done_evidence: "f37c05e, check.sh ok, normal run leaves PNGs unchanged, missing path exits 1 without deleting"
---

# SPAI-044: Brief: tools/robot.mjs checks its input before it touches sheets/ and leaves unchanged robot PNGs alone

x Brief: tools/robot.mjs checks its input before it touches sheets/ and leaves unchanged robot PNGs alone @velin-herdr :agent:coder:tools:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/robot-mjs
ALLOWED_PATHS: tools/robot.mjs, mods/velin-settings/main.js (only the SLEEP line), tools/robot.test.mjs (new, optional)
SCRATCH: WORKDIR/.claude/tmp
GATE: node tools/robot.mjs D:/01_programovani/velin/src/main/resources/icons leaves git status of mods/velin-sessions/features/avatar/sheets/ clean; bash tools/check.sh exits 0
HARD_CONSTRAINTS: no git write commands (no checkout either: report what to restore); do not start agents; do not run install.sh; Node and ImageMagick only; comments in English; no other files.

Context (SPAI-043, review of SPAI-042): tools/robot.mjs runs rmSync on mods/velin-sessions/features/avatar/sheets/ before it checks that the icons folder exists and lists its files. Without the argument in a worktree the default ../velin path is missing, readdirSync throws after the folder is wiped, and the tracked PNGs and sheets.js are gone. Every normal run also re-encodes the six tracked robot_*.png (same pixels, new bytes), so git shows them modified.

Steps:
1. Reproduce both in SCRATCH-free way: run it once with a missing icons path and once normally; keep the output and git status (then tell me what to restore).
2. Fix: check the icons folder and compute the file list first (a clear error and exit 1 when missing, nothing deleted); build into a temporary folder and replace sheets/ only on success; keep an existing PNG whose pixels are unchanged (magick compare -metric AE ... = 0) instead of rewriting it; the Meiji sheets from avatars/ keep working.
3. mods/velin-settings/main.js: restore the space in 'const SLEEP =[[' -> 'const SLEEP = [['.
4. Run the gate: a normal run leaves git status clean; a run with a missing path leaves the folder intact.

Report: the red output of step 1, the diff, the gate output, NOT VERIFIED.
Commit proposal: 🐛 fix(tools): robot.mjs checks its input first and keeps unchanged sheets (SPAI-043)

## Log
- 2026-12-08 09:53 (spai) done: f37c05e, check.sh ok, normal run leaves PNGs unchanged, missing path exits 1 without deleting
