---
type: Todo
title: "Weather place choice can be lost in cache write races"
timestamp: 2026-12-10 09:13:05
status: todo
source: claude-code
tags: [review, weather]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Výběr místa pro počasí se může ztratit při souběžných zápisech do cache"
---

# SPAI-135: Weather place choice can be lost in cache write races

. Weather place choice can be lost in cache write races !low @velin-herdr :review:weather:

From the SPAI-133 review (3 minors, windows of milliseconds). shared/weather.js:160-176: choosePlace and load read, modify and write the cache file without a lock, so a chip refresh can restore the old place or drop a new entry. mods/velin-weather/main.js:26-30: w pressed before init's chosenPlace read resolves is overwritten. main.js:143-152: two quick w presses race their choosePlace writes. Fix: one in-module promise queue around read/modify/write; skip init's assignment when a w already ran.
