---
type: Todo
title: "Kolega eye: smaller helmet, a real blink, a round glow and a reading pattern"
timestamp: 2026-12-09 13:45:49
status: done
source: claude-code
tags: [agent, coder, ui, avatar, kolega]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Kolega eye: menší helma, skutečné mrknutí, kulatá záře a vzorec čtení"
done_evidence: "410bf18 (ef7f93e), check.sh exit 0 on main, arch ok, reviewer Approve, frame strips and live shot checked"
---

# SPAI-073: Kolega eye: smaller helmet, a real blink, a round glow and a reading pattern

x Kolega eye: smaller helmet, a real blink, a round glow and a reading pattern @velin-herdr :agent:coder:ui:avatar:kolega:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/kolega-eye-fix
ALLOWED_PATHS: tools/avatars/eye.mjs, avatars/kolega-eye/ (sheet, json, wip previews and GIFs), mods/velin-sessions/features/avatar/sheets/eye_sheet.png and sheets.js (regenerated), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS:
- Read avatars/meiji/LESSONS.md first and check every point before reporting.
- Only the eye sheet changes: every other sheet PNG and robot_kolega_sheet.png stay byte-identical (not modified in git status); the meiji json files stay unchanged.
- Same sheet format and sequences as now (SPAI-072): cell 80x72, scale 0.75, 10 fps, the same sequence names, counts and loop modes.
- Cut, scale, move and combine the generated parts (avatars/kolega-eye/kolega-eye-parts.jpg); small effects with ImageMagick. No new image is generated.
- No git write commands, no claude -p, no SPAI writes, no install.sh (the orchestrator installs and checks it in Herdr).

Context: the Kolega's eye avatar (SPAI-072, tools/avatars/eye.mjs) is merged. In Herdr's session list the user found four defects:
1. Too big: the helmet fills the whole cell width (60 of 60 px in the scaled sheet), while the robot figures (robot_sheet.png) are narrower with free space around them. The eye looks oversized beside them.
2. The blink does not close: in idle, a small grey cap appears at the top of the visor (around frame 28) instead of the lid covering the eye.
3. The glow around the eye has square, soft edges on several frames (a square halo instead of a round glow).
4. read does not read: the eye moves left, right and down without a clear pattern.

Steps:
1. Size: the helmet about three quarters of the cell width (about 60 px of the 80-px cell before the 0.75 scale), centred, its bottom near the bottom of the cell like the robots' feet. Write a size check image: the new idle frame beside robot_sheet.png frame 0 at the same scale, to avatars/kolega-eye/wip/size-check.png.
2. Blink: the grey lid covers the whole visor opening from the top down and opens again (about 3 frames down, 1 closed, 3 up), in idle now and then and in wake; sleep keeps it closed.
3. Glow: round (a radial or blurred circular mask clipped to the visor), no square edges on any frame.
4. read: a clear reading pattern: left to right along a line, a quick jump back to the left and a little lower, three or four lines, then back to the top.
5. Rebuild with node tools/avatars/eye.mjs, regenerate sheets.js (node tools/robot.mjs D:/01_programovani/velin/src/main/resources/icons), and write avatars/kolega-eye/wip/strips.png: every 4th frame of every sequence, enlarged 3x, on the dark background (#1a221e), one row per sequence. Look at it and at size-check.png before reporting.
6. Run the gate.

Report: the files changed, what you saw in strips.png and size-check.png for each of the four defects, the gate output tail, every LESSONS.md point checked, anything you skipped.
Commit proposal: 🐛 fix(avatar): the Kolega's eye is smaller, blinks, glows round and reads lines

## Log
- 2026-12-09 13:53 (claude-code) Reviewer Approve, no findings. Orchestrator checked strips.png, size-check.png and blink frames 28-34 before merge; live shot after install: the helmet is smaller than the robot and sits on the bottom line.
- 2026-12-09 13:53 (spai) done: 410bf18 (ef7f93e), check.sh exit 0 on main, arch ok, reviewer Approve, frame strips and live shot checked
