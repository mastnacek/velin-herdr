---
type: Todo
title: "History offers to resume a live session without the statusline"
timestamp: 2026-12-09 15:49:52
status: todo
source: claude-code
tags: [review, bug, history]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Historie nabízí obnovení živého sezení bez statusline"
---

# SPAI-105: History offers to resume a live session without the statusline

. History offers to resume a live session without the statusline !low @velin-herdr :review:bug:history:

mods/velin-history/main.js:49-51 detects running sessions only by statusline session_id; resuming a live one runs two Claude processes on one transcript. Fix: also read ~/.claude/sessions/<foreground.pid>.json sessionId, as session.js locate does.
