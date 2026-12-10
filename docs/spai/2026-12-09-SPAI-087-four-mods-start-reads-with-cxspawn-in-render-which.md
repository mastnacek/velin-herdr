---
type: Todo
title: "Four mods start reads with cx.spawn in render, which never runs; add an arch rule"
timestamp: 2026-12-09 15:48:48
status: done
source: claude-code
tags: [review, bug, mods, gate]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Čtyři mody začínají čtení pomocí cx.spawn v renderu, což se nikdy nespustí; přidejte pravidlo arch."
done_evidence: "6424595 (34bd68d), bash tools/check.sh exit 0, arch from main ok, R7 red on main (4 mods) and clean on the branch, install ok, herdr status [], reviewer Approve"
---

# SPAI-087: Four mods start reads with cx.spawn in render, which never runs; add an arch rule

x Four mods start reads with cx.spawn in render, which never runs; add an arch rule @velin-herdr :review:bug:mods:gate:

From kolega insight SPAI-129 @jaroslav. velin-side/main.js:85, velin-sessions/main.js:374-377 (reading stays true forever), velin-pane/main.js:97, velin-projects/main.js:66 (settings change not applied). Fix: set a flag in render, do the work from an init timer or watch loop. Add an arch.test rule that flags cx.spawn( / cx.timer inside a render( body, with a violating fixture.

## Log
- 2026-12-10 21:51 (claude-code) Review minors (not filed): velin-projects sets its look baseline on the first 1 s tick, so a change in the first second is taken as baseline; velin-sessions marks a new session as tried only after the first await, so a read over 1 s can start a duplicate; velin-side repeats init's readAll once on the first tick. Not checked live: side panel after an agent switch, git chip at turn end, a Nastavení change with a fixed theme.
- 2026-12-10 21:51 (spai) done: 6424595 (34bd68d), bash tools/check.sh exit 0, arch from main ok, R7 red on main (4 mods) and clean on the branch, install ok, herdr status [], reviewer Approve
