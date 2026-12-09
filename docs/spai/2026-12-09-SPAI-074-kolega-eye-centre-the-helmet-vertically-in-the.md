---
type: Todo
title: "Kolega eye: centre the helmet vertically in the cell"
timestamp: 2026-12-09 13:55:49
status: done
source: claude-code
tags: [agent, coder, ui, avatar, kolega]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Kolega eye: vycentruj helmu vertikálně v buňce"
done_evidence: "9f32736 (6c331fe), check.sh exit 0 on main, arch ok, reviewer Approve, strips and live shot checked"
---

# SPAI-074: Kolega eye: centre the helmet vertically in the cell

x Kolega eye: centre the helmet vertically in the cell @velin-herdr :agent:coder:ui:avatar:kolega:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/kolega-eye-centre
ALLOWED_PATHS: tools/avatars/eye.mjs, avatars/kolega-eye/ (sheet, json, wip previews and GIFs), mods/velin-sessions/features/avatar/sheets/eye_sheet.png and sheets.js (regenerated)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS:
- Change only the vertical position: the helmet size, the animations and the sheet format stay as in SPAI-073.
- Every other sheet PNG, robot_kolega_sheet.png and the meiji json files stay unmodified in git status.
- No git write commands, no claude -p, no SPAI writes, no install.sh.

Context: SPAI-073 put the helmet's bottom on the bottom line of the 80x72 cell, like the robots' feet (the orchestrator's brief asked for it, wrongly). The user wants the eye centred: it is an eye, not legs.

Steps:
1. In tools/avatars/eye.mjs centre the helmet vertically (and horizontally, as now) in the 80x72 cell; move everything placed relative to it (Z letters, sparkle) with it and keep them inside the cell.
2. Rebuild (node tools/avatars/eye.mjs), regenerate sheets.js (node tools/robot.mjs D:/01_programovani/velin/src/main/resources/icons), regenerate avatars/kolega-eye/wip/strips.png and size-check.png, and look at both.
3. Run the gate.

Report: the files changed, the helmet's top and bottom margin in the cell, what you saw in strips.png (sleep Z and done sparkle inside the cell), the gate output tail.
Commit proposal: 🐛 fix(avatar): the Kolega's eye sits in the middle of its cell

## Log
- 2026-12-09 14:02 (claude-code) Reviewer Approve, no findings (first reviewer start exited at once without a session; second start worked). Live shot: the helmet sits in the middle of the Kolega's row.
- 2026-12-09 14:02 (spai) done: 9f32736 (6c331fe), check.sh exit 0 on main, arch ok, reviewer Approve, strips and live shot checked
