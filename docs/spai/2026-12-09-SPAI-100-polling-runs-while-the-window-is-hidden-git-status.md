---
type: Todo
title: "Polling runs while the window is hidden, git status per pane"
timestamp: 2026-12-09 15:49:36
status: todo
source: claude-code
tags: [review, perf, mods]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Dotazování běží, i když je okno skryté, git status pro každý panel"
---

# SPAI-100: Polling runs while the window is hidden, git status per pane

. Polling runs while the window is hidden, git status per pane @velin-herdr :review:perf:mods:

velin-side notifies every 1 s (main.js:49), velin-sessions spai list every 8 s and spai show per task every 15 s (:95,:97), velin-pane git status every 5 s per pane copy (:36). Fix: skip when window()?.visible === false; share git status per cwd.
