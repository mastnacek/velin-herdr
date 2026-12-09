---
type: Todo
title: "Watchers lose DONE, BLOCKED and INSIGHT lines when hc send fails"
timestamp: 2026-12-09 15:49:13
status: todo
source: claude-code
tags: [review, bug, agent]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Watchers ztrácejí řádky DONE, BLOCKED a INSIGHT, když selže odeslání hc"
---

# SPAI-093: Watchers lose DONE, BLOCKED and INSIGHT lines when hc send fails

. Watchers lose DONE, BLOCKED and INSIGHT lines when hc send fails @velin-herdr :review:bug:agent:

parent-watch.mjs:173-174 clears lines without checking the hc send status; kolega-watch.mjs:91-98,132-136 saves cursors and clears pending before the result. Fix: clear or save only on status 0.
