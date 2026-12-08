---
type: Todo
title: "Brief: Meiji countryside avatars, the station master for the orchestrator, and a setting to choose the avatar set"
timestamp: 2026-12-08 08:14:01
status: cancelled
source: claude-code
tags: [agent, coder, ui]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'z'
lang: en
title_cs: "Stručný popis: Avataři z venkova éry Meidži, přednosta stanice pro orchestrátor a nastavení pro výběr sady avatarů"
---

# SPAI-041: Brief: Meiji countryside avatars, the station master for the orchestrator, and a setting to choose the avatar set

z Brief: Meiji countryside avatars, the station master for the orchestrator, and a setting to choose the avatar set @velin-herdr :agent:coder:ui:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/meiji-avatars
ALLOWED_PATHS: tools/avatars/ (new), avatars/meiji/ (new), tools/robot.mjs, mods/velin-sessions/features/avatar/ (robot.js, model/, sheets/ as generated), mods/velin-sessions/main.js, shared/settings.js, mods/velin-settings/main.js, tools/arch-exceptions.txt (only the R1 counts of generated sheets.js and of mods/velin-sessions/main.js, by exactly the lines added)
SCRATCH: WORKDIR/.claude/tmp
GATE: python tools/avatars/stationmaster.py writes the sheet; node tools/robot.mjs regenerates sheets.js; bash tools/check.sh exits 0
HARD_CONSTRAINTS: no git write commands; do not start agents; do not run install.sh (the orchestrator installs and checks the look); Python 3 stdlib only (like Velín's tools/robots), Node and ImageMagick (magick) as tools/robot.mjs already uses; colours in mods only from theme(); the sprite palette is the artwork's own (like Velín's robots); original artwork only, no copy of any game or existing character; comments in English, UI texts in Czech; no other files.

Context: the user's Herdr wallpaper shows a Japanese house with a tree (Osaka jade). They want avatars from the Japanese countryside around 1890-1910 (late Meiji), one figure per role, and a setting that switches between Velín's robots and the new set. First figure: the orchestrator as the station master of a small rural railway halt. Velín's robots are drawn by Python scripts: D:/01_programovani/velin/tools/robots/welder.py (canvas Pix, palette letters, legs, arms with ik, sheet writer write_sheet, preview, ascii_frame, cli), master.py and the others build on it. Their sheets are 80 x 72 px cells, 20 columns, 10 fps, with the sequences of D:/01_programovani/velin/src/main/resources/icons/robot_sheet.json: idle 40, event 24, read 30, think 24, blocked 24, done 24, error 24, sleep 32, wake 17 (once), ride 77 (once), talk 16, glasses_on 29 (once), read_g 30, glasses_off 29 (once). tools/robot.mjs copies Velín's sheets into mods/velin-sessions/features/avatar/sheets/ scaled x0.75 and writes sheets.js (role -> sheet, '' = default, used for the orchestrator); features/avatar/robot.js picks the sheet with sheetOf(role).

The station master (late Meiji railway uniform: dark indigo tunic with brass buttons, a peaked cap with a red band, white gloves, a pocket watch on a chain, a red and a green signal flag, a whistle; jade, indigo, persimmon and straw tones that sit well on the wallpaper; readable at 60 x 54 px):
- idle: stands at ease, breathes, the flags furled under the arm, a glance along the track now and then.
- event: waves the green flag (a train may go).
- read: reads the timetable board / a paper timetable.
- think: checks the pocket watch, taps it.
- blocked (waits for the user's approval): holds the red flag up and blows the whistle.
- done: lowers the flag and gives a small bow.
- error: drops a flag, startled, picks it up.
- sleep: dozes sitting on the platform bench, cap tipped, zzz.
- wake: wakes with a start, straightens the cap (once).
- ride: rides across on a Meiji-era bicycle (once, leaves and returns like the robot's ride).
- talk: speaks / calls out, hand at the mouth.
- glasses_on / read_g / glasses_off: puts on round spectacles, reads the ledger, takes them off.
Same sequence names and frame counts as robot_sheet.json, so the avatar slice needs no special case.

Steps:
1. Read welder.py and master.py. Write tools/avatars/meiji.py: the shared canvas, palette, sheet writer, --preview and --ascii (copy what you need from welder.py; this repo must not import from the Velín repo). Write tools/avatars/stationmaster.py on it. It writes avatars/meiji/meiji_orchestrator_sheet.png and .json (cell [80,72], cols 20, fps 10, the sequences above). Write a preview contact sheet to SCRATCH/stationmaster-preview.png.
2. tools/robot.mjs: also read avatars/meiji/meiji_<role>_sheet.json and write them as a second set, e.g. export const SETS = { meiji: { orchestrator: {...} } } next to SHEETS (SHEETS unchanged for the robots), same scaling.
3. features/avatar/robot.js: sheetOf(role, set): the sheet of the role in the chosen set, else the robot sheet as today (a role the set has no figure for keeps its robot). Unit-test that rule in tools/ (a new tools/avatars.test.mjs, style of the others).
4. Setting avatars: 'robot' (default) | 'meiji' in shared/settings.js DEFAULTS. Settings dialog, section ROBOT: a row Postavy with the choices Roboti / Venkov (Meidži), as the other choice rows; help: Vzhled postav v seznamu sezení; postava, kterou sada nemá, zůstane robotem. The session list (mods/velin-sessions) passes the set to the avatar and switches live when the setting changes.
5. Run the gate.

Report: the preview path, a short description per sequence, the diff of the JS files, the gate output, NOT VERIFIED (the look in Herdr: the orchestrator installs and checks it on a screenshot).
Commit proposal: ✨ feat(avatar): Meiji countryside set with the station master, setting Postavy

## Log
- 2026-12-08 08:17 (claude-code) Cancelled before start: the user draws the avatar assets themselves (2026-12-08). A new brief will wire the set and the setting Postavy around the user's frames.
