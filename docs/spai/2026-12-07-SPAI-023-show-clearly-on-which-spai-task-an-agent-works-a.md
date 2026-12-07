---
type: Todo
title: "Show clearly on which SPAI task an agent works: a chip in its row, in the pane header and a session badge on the Kanban card"
timestamp: 2026-12-07 19:43:54
status: done
source: claude-code
tags: [ui, orchestration]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Jasně zobrazit, na kterém úkolu SPAI agent pracuje: čip v jeho řádku, v záhlaví podokna a odznak sezení na kartě Kanban"
done_evidence: "bb6d552 merge of agent/task-chip (review Needs fixes then fixed: badge colour, header shrink, hidden-window timers; live: chip in row and header, Kanban badges, install errors empty)"
---

# SPAI-023: Show clearly on which SPAI task an agent works: a chip in its row, in the pane header and a session badge on the Kanban card

x Show clearly on which SPAI task an agent works: a chip in its row, in the pane header and a session badge on the Kanban card !medium @velin-herdr :ui:orchestration:

Today the task is one small muted line under the name in the session list. Make it unmistakable in three places: the row (a status-coloured chip with the id, the title in the normal text colour), the header above the chat (the same chip, a click opens the record), and the Kanban card of the task (a badge with the name of the session that works on it, a click shows that session).

## Log
- 2026-12-07 20:10 (spai) done: bb6d552 merge of agent/task-chip (review Needs fixes then fixed: badge colour, header shrink, hidden-window timers; live: chip in row and header, Kanban badges, install errors empty)
