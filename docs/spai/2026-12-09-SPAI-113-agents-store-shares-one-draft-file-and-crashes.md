---
type: Todo
title: "Agents store shares one draft file and crashes without user_file"
timestamp: 2026-12-09 15:50:21
status: todo
source: claude-code
tags: [review, bug, agents]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Agenti sdílejí jeden koncept souboru a padají bez user_file"
---

# SPAI-113: Agents store shares one draft file and crashes without user_file

. Agents store shares one draft file and crashes without user_file !low @velin-herdr :review:bug:agents:

mods/velin-agents/features/store.js:21-27 Diff and Save share prompt-draft.md; a CAS rejection throws out of write() with no message. main.js:180 userFile.replace crashes render when roles show has no user_file. Fix: file per call, try/catch returning {ok:false,error}, (userFile ?? "").
