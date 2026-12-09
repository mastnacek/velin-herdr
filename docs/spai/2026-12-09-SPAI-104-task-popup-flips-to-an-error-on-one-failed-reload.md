---
type: Todo
title: "Task popup flips to an error on one failed reload"
timestamp: 2026-12-09 15:49:47
status: todo
source: claude-code
tags: [review, bug, task]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Vyskakovací okno úkolu se při jednom neúspěšném znovunačtení přepne na chybu"
---

# SPAI-104: Task popup flips to an error on one failed reload

. Task popup flips to an error on one failed reload !low @velin-herdr :review:bug:task:

mods/velin-task/main.js:44-46 sets task = null when one spai show fails (lock, timeout). Fix: keep the last good record and show the error beside it.
