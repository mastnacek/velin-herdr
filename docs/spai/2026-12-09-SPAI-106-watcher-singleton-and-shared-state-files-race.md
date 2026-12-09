---
type: Todo
title: "Watcher singleton and shared state files race"
timestamp: 2026-12-09 15:49:54
status: todo
source: claude-code
tags: [review, bug, agent]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Singleton watcher a souběh souborů sdíleného stavu"
---

# SPAI-106: Watcher singleton and shared state files race

. Watcher singleton and shared state files race !low @velin-herdr :review:bug:agent:

watch-lib.mjs:66-73 singleton(): two parallel starts both run (double DONE); a stale pid reused by Windows stops every later watcher. kolega-watch.mjs:38-50,64-65 kolega-reported.json and kolega-cursors.json are rewritten whole by every watcher. Fix: openSync wx lock plus process check; one state file per watcher.
