---
type: Todo
title: "Show the SPAI task of an agent in its session row, with the record in a hover popup"
timestamp: 2026-12-07 18:11:36
status: todo
source: claude-code
tags: [migration, ui]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Zobrazit úlohu SPAI agenta v řádku jeho sezení, se záznamem v hover popupu"
---

# SPAI-016: Show the SPAI task of an agent in its session row, with the record in a hover popup

. Show the SPAI task of an agent in its session row, with the record in a hover popup !medium @velin-herdr :migration:ui:

SPAI-001, the tasks slice of Velín. An agent started with `--task` carries the hc labels velin.task and velin.project. Its row in the session list shows `SPAI-012 · title`; the pointer resting 400 ms on the row opens a popup with the record (id, status chip, title, project, body, the last three log entries), refreshed every 2 s while open; the line is hidden when the task is done or cancelled. Not included: opening the card in the Kanban, "send to session" from the Kanban.
