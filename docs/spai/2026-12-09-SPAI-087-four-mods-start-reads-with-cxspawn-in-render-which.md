---
type: Todo
title: "Four mods start reads with cx.spawn in render, which never runs; add an arch rule"
timestamp: 2026-12-09 15:48:48
status: todo
source: claude-code
tags: [review, bug, mods, gate]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Čtyři mody začínají čtení pomocí cx.spawn v renderu, což se nikdy nespustí; přidejte pravidlo arch."
---

# SPAI-087: Four mods start reads with cx.spawn in render, which never runs; add an arch rule

. Four mods start reads with cx.spawn in render, which never runs; add an arch rule @velin-herdr :review:bug:mods:gate:

From kolega insight SPAI-129 @jaroslav. velin-side/main.js:85, velin-sessions/main.js:374-377 (reading stays true forever), velin-pane/main.js:97, velin-projects/main.js:66 (settings change not applied). Fix: set a flag in render, do the work from an init timer or watch loop. Add an arch.test rule that flags cx.spawn( / cx.timer inside a render( body, with a violating fixture.
