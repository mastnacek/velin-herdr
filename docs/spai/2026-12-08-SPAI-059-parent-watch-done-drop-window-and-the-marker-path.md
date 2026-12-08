---
type: Todo
title: "parent-watch: DONE drop window and the marker path are untested and approximate"
timestamp: 2026-12-08 19:39:59
status: todo
source: claude-code
tags: [orchestration, test]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "parent-watch: HOTOVO drop window a cesta markeru jsou netestované a přibližné"
---

# SPAI-059: parent-watch: DONE drop window and the marker path are untested and approximate

. parent-watch: DONE drop window and the marker path are untested and approximate !low @velin-herdr :orchestration:test:

Review findings F1 and F2 of SPAI-050 (commit c9c6b1b). F1: parent-watch records a blocked child's finish as detection - 2*TICK, so an agent read up to 2 s before the finish drops the final DONE although the final answer was not seen; use the real transition time instead. F2: markSeen and the drop in the parent-watch send loop have no test (only seenAfter); add one with WATCH_HC and XDG_CACHE_HOME.
