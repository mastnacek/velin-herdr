---
type: Todo
title: "Property tests for pure functions in model/ and shared/"
timestamp: 2026-12-11 10:23:54
status: todo
source: claude-code
tags: [test]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Property testy pro čisté funkce v model/ a shared/"
---

# SPAI-164: Property tests for pure functions in model/ and shared/

. Property tests for pure functions in model/ and shared/ !low @velin-herdr :test:

Random-input tests in plain Node (no new dependency, a small seeded generator), idea from the video of 2026-12-11. Properties: shared/centre.js centred() keeps the popup inside the window when it fits and at >= 0 always; Kanban split/linkify and statusColor never throw and return the expected type for any string; other pure model/ functions as found. Related: SPAI-112 (weak tests).
