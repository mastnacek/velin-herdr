---
type: Todo
title: "Handlers reuse a stale render cx (task popup links, kanban user filter)"
timestamp: 2026-12-09 15:49:17
status: todo
source: claude-code
tags: [review, bug, mods]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Handlery znovu používají zastaralý render cx (odkazy v task popupu, kanban uživatelský filtr)"
---

# SPAI-094: Handlers reuse a stale render cx (task popup links, kanban user filter)

. Handlers reuse a stale render cx (task popup links, kanban user filter) @velin-herdr :review:bug:mods:

mods/velin-task/main.js:98 onLink calls follow(..., cx) with the render cx; clicking a SPAI link throws a stale-context error. mods/velin-kanban/main.js:117-118 toggleUser and refresh do the same. Fix: use the handler's own cx (on_link_click((url, cx) => ...)) or init's AsyncContext.
