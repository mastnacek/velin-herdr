---
type: Todo
title: "tools/robot.mjs wipes sheets/ before checking its input and re-encodes the robot PNGs"
timestamp: 2026-12-08 09:30:38
status: todo
source: claude-code
tags: [bug, tools]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "tools/robot.mjs vymaže sheets/ před kontrolou vstupu a znovu zakóduje PNG soubory robotů"
---

# SPAI-043: tools/robot.mjs wipes sheets/ before checking its input and re-encodes the robot PNGs

. tools/robot.mjs wipes sheets/ before checking its input and re-encodes the robot PNGs @velin-herdr :bug:tools:

Review of SPAI-042 (F1): rmSync of mods/velin-sessions/features/avatar/sheets/ runs before the icons folder and its file list are checked; without the argument in a worktree the default ../velin path is missing, readdirSync throws after the folder is wiped (tracked PNGs and sheets.js gone). Every normal run also re-encodes the six tracked robot PNGs (same pixels, new bytes). Fix: validate first, build into a temp folder and swap on success, skip PNGs whose pixels are unchanged. Also F2: 'const SLEEP =[[' lost its space in mods/velin-settings/main.js.
