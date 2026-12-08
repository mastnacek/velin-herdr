---
type: Todo
title: "Brief: the station master avatar (Meiji set) from six key poses, and the setting Postavy"
timestamp: 2026-12-08 08:53:02
status: done
source: claude-code
tags: [agent, coder, ui]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručný popis: avatar přednosty stanice (sada Meiji) ze šesti klíčových póz a nastavení Postavy"
done_evidence: "a310254, check.sh ok, install OK, station master live in the session list (avatars=meiji)"
---

# SPAI-042: Brief: the station master avatar (Meiji set) from six key poses, and the setting Postavy

x Brief: the station master avatar (Meiji set) from six key poses, and the setting Postavy @velin-herdr :agent:coder:ui:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/meiji-avatars
ALLOWED_PATHS: avatars/meiji/ (new), tools/avatars/ (new), tools/robot.mjs, tools/avatars.test.mjs (new), mods/velin-sessions/features/avatar/ (robot.js, model/, sheets/ as generated), mods/velin-sessions/main.js, shared/settings.js, mods/velin-settings/main.js, tools/arch-exceptions.txt (only the R1 counts of the generated sheets.js and of mods/velin-sessions/main.js, by exactly the lines added; say so)
SCRATCH: WORKDIR/.claude/tmp
GATE: node tools/avatars/build.mjs writes the sheet; node tools/robot.mjs regenerates sheets.js; bash tools/check.sh exits 0
HARD_CONSTRAINTS: no git write commands; do not start agents; do not run install.sh (the orchestrator installs and checks the look on a screenshot); Node and ImageMagick (magick) only, as tools/robot.mjs uses; colours in mods only from theme(); comments in English, UI texts in Czech; no other files.

Context: the user approved the look of an original station master (Meiji railway, around 1900) for the orchestrator's avatar. The source is a generated sheet (12 poses on grey, 1376x768 JPG); the orchestrator cut its top row into six key poses at one common scale:
- source sheet: C:/Users/jaroslav/AppData/Local/Temp/claude/s/041765747284/scratchpad/agy-img/generated-sheet.jpg
- the cutting script: C:/Users/jaroslav/AppData/Local/Temp/claude/s/041765747284/scratchpad/cut-poses.sh (crop ranges 0:235 235:480 480:760 755:925 900:1165 1160:1376, y 0-384, flood-fill the grey corners with fuzz 8 %, scale 18.75 %, bottom-centred on 80x72, 40 colours)
- its result: .../agy-img/sm-v1-1x.png (480x72: idle, think, blocked, done, error, sleep)
Known flaws to clean: the sparkle of the done pose leaks into the error cell, a few stray pixels beside poses 3-5.
Velín's robots: 80x72 cells, 20 columns, 10 fps; sequence names of D:/01_programovani/velin/src/main/resources/icons/robot_sheet.json. tools/robot.mjs copies Velín's sheets into mods/velin-sessions/features/avatar/sheets/ (scaled x0.75) and writes sheets.js; features/avatar/robot.js picks a sheet with sheetOf(role) ('' = default, used for the orchestrator) and plays 'idle' for any sequence a sheet lacks (has()).

Steps:
1. Copy the source sheet into avatars/meiji/source/stationmaster-sheet.jpg. Write tools/avatars/build.mjs (Node + magick): cut the six key poses as cut-poses.sh does, remove the known stray pixels and the leaked sparkle, save them as avatars/meiji/orchestrator/<idle|think|blocked|done|error|sleep>.png (80x72, transparent).
2. Same script: build avatars/meiji/meiji_orchestrator_sheet.png and .json (cell [80,72], cols 20, fps 10) with the sequences idle 40, think 24, blocked 24, done 24, error 24, sleep 32, all loops, from the key poses with small motions only: a 1-px breathing bob of everything above the belt (idle, think, done), the blocked pose bobbing faster, sleep slower; effects already in the pose (zzz, cloud, sparkle) may blink or rise by a pixel. No new drawing. Other sequences are left out on purpose (the avatar falls back to idle).
3. tools/robot.mjs: also read avatars/meiji/meiji_<role>_sheet.json and write them as a second set next to SHEETS, e.g. export const SETS = { meiji: { orchestrator: {...} } }, same scaling; SHEETS stay as they are.
4. features/avatar/robot.js: sheetOf(role, set): the role's sheet in the chosen set, else today's robot sheet (a role the set has no figure for keeps its robot). Unit-test the rule in tools/avatars.test.mjs (style of the other tests).
5. Setting avatars: 'robot' (default) | 'meiji' in shared/settings.js DEFAULTS. Settings dialog, section ROBOT: a row Postavy with the choices Roboti / Venkov (Meidži), like the other choice rows; help: Vzhled postav v seznamu sezení; role bez postavy v sadě zůstane robotem. The session list passes the set to the avatar and switches live when the setting changes.
6. Write a preview of every sequence (frames side by side, x4) to SCRATCH/meiji-preview.png. Run the gate.

Report: the preview path, the cleanup you did, the diff of the JS files, the gate output, NOT VERIFIED (the look in Herdr).
Commit proposal: ✨ feat(avatar): Meiji set with the station master, setting Postavy

## Log
- 2026-12-08 09:30 (spai) done: a310254, check.sh ok, install OK, station master live in the session list (avatars=meiji)
