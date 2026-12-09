---
type: Todo
title: "Insights popup and seen list: stale body and wiped seen file"
timestamp: 2026-12-09 15:49:44
status: todo
source: claude-code
tags: [review, bug, insights]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Vyskakovací okno s přehledy a seznam zobrazených: zastaralý obsah a vymazaný soubor zobrazených"
---

# SPAI-103: Insights popup and seen list: stale body and wiped seen file

. Insights popup and seen list: stale body and wiped seen file !low @velin-herdr :review:bug:insights:

mods/velin-insights/main.js:78-81 loadBody sets body without checking openId (A's body shows under B). shared/insights.js:83-86 markSeen writes {} over a corrupt kolega-seen.json, losing all projects. Fix: check openId; do not write after a parse failure of a non-empty file.
