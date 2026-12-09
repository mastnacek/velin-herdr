---
type: Todo
title: "Kolega avatar: a big helmet with the glowing eye moving inside, no body"
timestamp: 2026-12-09 13:07:01
status: done
source: claude-code
tags: [agent, coder, ui, avatar, kolega]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Kolega avatar: velká helma se svítícím okem pohybujícím se uvnitř, bez těla"
done_evidence: "0afa5e1 (f0df224), check.sh exit 0 on main, arch ok, reviewer Approve, live shot in Herdr"
---

# SPAI-072: Kolega avatar: a big helmet with the glowing eye moving inside, no body

x Kolega avatar: a big helmet with the glowing eye moving inside, no body @velin-herdr :agent:coder:ui:avatar:kolega:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/kolega-eye
ALLOWED_PATHS: tools/avatars/eye.mjs (new), tools/avatars/build.mjs (only to call the eye builder), tools/robot.mjs, avatars/meiji/source/ (copy the parts sheet in), avatars/meiji/kolega/, avatars/meiji/wip/kolega-eye/, mods/velin-sessions/features/avatar/sheets/ (generated sheet PNG and sheets.js), tools/arch-exceptions.txt (lower a limit; for the generated sheets.js raise its R1 count by exactly the lines added, per avatars/meiji/LESSONS.md)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS:
- Read avatars/meiji/LESSONS.md first and check every point before reporting.
- Only the Kolega's figure changes: every other sheet PNG stays byte-for-byte the same (magick compare -metric AE = 0), and Velín's source icons are not touched.
- The Kolega uses the eye in every avatar set (robot and meiji): sheetOf("kolega", set) gives the eye sheet.
- Cut, scale, move and combine the generated parts; small effects (glow, sparkle, tint, shake) may be made with ImageMagick operations. No new figure is drawn and no new image is generated.
- Same sheet format as the others: cell 80x72, scale 0.75, 10 fps, the sequences idle, event, read, think, talk, blocked, done, error, sleep (loops) and wake (plays once).
- No hex colours in mods/ (tools may use them for image work).
- No git write commands, no claude -p, no SPAI writes, no install.sh (the orchestrator installs and checks it in Herdr).

Context: the Kolega's avatar today is Velín's robot_kolega_sheet.png: a robot whose head is a dark helmet with a glowing orange "Eye of Sauron" that moves around inside the visor. The user wants only that head, large (helmet about 68 px of the 72-px cell, like the other figures' height), no body. The parts were generated from the current head as the reference: avatars/meiji/wip/kolega-eye/parts-1.jpg (1344x756, white background, one row: 1 the helmet with an empty dark visor and side knobs, 2 the eye alone with a slit pupil and glow, 3 the grey eyelid that closes the visor). Reference of the current head: avatars/meiji/wip/kolega-eye/reference-head.png. Z letters for sleep can be cut from avatars/meiji/source/stationmaster-parts.jpg like tools/avatars/rig.mjs does. Pattern to follow: tools/avatars/build.mjs and rig.mjs (cut-out rig, frames, sheet + json, preview).

Behaviour per sequence (the helmet stays still; the eye, the lid and the glow move):
- idle: the eye drifts slowly around inside the visor, blinks now and then.
- event: the eye flares brighter and jumps to the centre.
- read: the eye scans left to right along lines and jumps back.
- think: the eye looks up and to the side, the glow pulses.
- talk: the eye stays in the centre, its brightness pulses.
- blocked: the eye half-closes and the visor blinks orange slowly.
- done: the eye flares and a small sparkle flashes by the helmet.
- error: the eye shakes and turns red.
- sleep: the lid closes, Z letters rise beside the helmet.
- wake: the lid opens, the eye looks around (once).
The eye never leaves the visor; keep its movement smooth (a few px per frame).

Steps:
1. Copy parts-1.jpg to avatars/meiji/source/kolega-eye-parts.jpg and write tools/avatars/eye.mjs that cuts the three parts (transparent, the white background removed) and builds the frames and the sheet for the sequences above.
2. Make tools/robot.mjs use the eye sheet for the Kolega in every set and regenerate sheets.js (run node tools/robot.mjs D:/01_programovani/velin/src/main/resources/icons, as LESSONS.md says).
3. Write a preview of every sequence and an animated GIF of each to avatars/meiji/wip/kolega-eye/, and check event, done, error and sleep frames on a light (#fdf6e3) and a dark (#1a221e) background.
4. Run the gate.

Report: the files changed, the AE check of the other sheets, the preview and GIF paths, the gate output tail, every LESSONS.md point checked, anything you skipped.
Commit proposal: ✨ feat(avatar): the Kolega is a big helmet with its eye moving inside

## Log
- 2026-12-09 13:33 (claude-code) User decision 2026-12-09: the eye only in the robot set (Robo avatars); in the Meiji set the Kolega keeps the original robot (robot_kolega_sheet.png) for now. Eye files move out of avatars/meiji to avatars/kolega-eye/.
- 2026-12-09 13:36 (claude-code) Orchestrator: restored robot_kolega_sheet.png bytes from main, git mv of the tracked wip files to avatars/kolega-eye/wip, allowed tools/avatars.test.mjs (kolega expectation changes with the user's decision).
- 2026-12-09 13:39 (claude-code) Reviewer Approve. Minor F1: tools/avatars/eye.mjs takes the Z letters from avatars/meiji/source/stationmaster-parts.jpg without an existsSync check. Minor F2: tools/robot.mjs reorders sources by mutating the found entry. Live: installed, the Kolega row in Herdr shows the helmet with the eye (shot 2026-12-09).
- 2026-12-09 13:39 (spai) done: 0afa5e1 (f0df224), check.sh exit 0 on main, arch ok, reviewer Approve, live shot in Herdr
