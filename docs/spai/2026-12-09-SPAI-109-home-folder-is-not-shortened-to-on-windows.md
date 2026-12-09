---
type: Todo
title: "Home folder is not shortened to ~ on Windows"
timestamp: 2026-12-09 15:50:07
status: todo
source: claude-code
tags: [review, bug, windows]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Domovská složka se ve Windows nezkracuje na ~"
---

# SPAI-109: Home folder is not shortened to ~ on Windows

. Home folder is not shortened to ~ on Windows !low @velin-herdr :review:bug:windows:

mods/velin-pane/main.js:27, mods/velin-sessions/main.js:319 test cwd.startsWith(h + "/"); Windows home uses backslashes. Fix: accept both separators.
