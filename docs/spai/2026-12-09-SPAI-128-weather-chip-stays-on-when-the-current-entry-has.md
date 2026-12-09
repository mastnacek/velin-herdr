---
type: Todo
title: "Weather chip stays on ... when the current entry has no temperature"
timestamp: 2026-12-09 21:17:55
status: todo
source: claude-code
tags: [review, weather]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Čip počasí zůstává zobrazen, i když aktuální záznam nemá teplotu"
---

# SPAI-128: Weather chip stays on ... when the current entry has no temperature

. Weather chip stays on ... when the current entry has no temperature !low @velin-herdr :review:weather:

From the SPAI-126 review (minor). mods/velin-centre/features/weather/weather.js:56: parse() gives current null when the latest past entry lacks air_temperature; the chip then shows ... forever instead of the dim dash. Also unverified live: the 400 ms hover open and the close when the pointer leaves.
