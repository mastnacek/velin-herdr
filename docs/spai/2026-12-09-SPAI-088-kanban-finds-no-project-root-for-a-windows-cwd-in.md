---
type: Todo
title: "Kanban finds no project root for a Windows cwd in a subfolder"
timestamp: 2026-12-09 15:48:52
status: todo
source: claude-code
tags: [review, bug, kanban, windows]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Kanban nenalézá kořen projektu pro Windows cwd v podsložce"
---

# SPAI-088: Kanban finds no project root for a Windows cwd in a subfolder

. Kanban finds no project root for a Windows cwd in a subfolder @velin-herdr :review:bug:kanban:windows:

mods/velin-kanban/features/board/loader.js:79 walks up with lastIndexOf("/"), :55 splits the name on "/"; Windows cwd uses backslashes (D:\01_programovani\velin-herdr\mods cuts to ...\mod, walk stops). Fix: normalise to "/" first as sameFolder in shared/tasks.js does. Test.
