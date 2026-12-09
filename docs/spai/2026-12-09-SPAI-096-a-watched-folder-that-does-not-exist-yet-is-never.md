---
type: Todo
title: "A watched folder that does not exist yet is never watched"
timestamp: 2026-12-09 15:49:25
status: todo
source: claude-code
tags: [review, bug, mods]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Sledovaná složka, která ještě neexistuje, není nikdy sledována"
---

# SPAI-096: A watched folder that does not exist yet is never watched

. A watched folder that does not exist yet is never watched @velin-herdr :review:bug:mods:

mods/velin-sessions/main.js:81, mods/velin-side/main.js:35,43: catch on watchFolder returns and the loop ends. ~/.cache/velin-herdr/tool/ is created lazily by the hook. Fix: sleep and retry, or create the folder first. Check in live Herdr.
