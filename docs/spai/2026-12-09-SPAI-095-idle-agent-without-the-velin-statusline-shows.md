---
type: Todo
title: "Idle agent without the velin statusline shows SPOUSTI SE forever"
timestamp: 2026-12-09 15:49:21
status: todo
source: claude-code
tags: [review, bug, sessions]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Nečinný agent bez statusline velin ukazuje SPOUSTI SE donekonečna"
---

# SPAI-095: Idle agent without the velin statusline shows SPOUSTI SE forever

. Idle agent without the velin statusline shows SPOUSTI SE forever @velin-herdr :review:bug:sessions:

mods/velin-sessions/main.js:226 and shared/agent.js:17 treat agent + no status + idle as starting. codex, pi or Claude Code without the statusline stay starting. Fix: starting only for a short time after agent.since, or only for claude-code.
