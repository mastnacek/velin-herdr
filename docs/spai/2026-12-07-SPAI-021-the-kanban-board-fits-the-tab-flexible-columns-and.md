---
type: Todo
title: "The Kanban board fits the tab: flexible columns and collapsible empty columns"
timestamp: 2026-12-07 18:54:55
status: done
source: claude-code
tags: [ui]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Kanban nástěnka se hodí na kartu: flexibilní sloupce a sbalitelné prázdné sloupce"
done_evidence: "7a8f99a merge of agent/spai-021 (review Approve, live: empty columns collapse, others share the width, install errors empty)"
---

# SPAI-021: The Kanban board fits the tab: flexible columns and collapsible empty columns

x The Kanban board fits the tab: flexible columns and collapsible empty columns !medium @velin-herdr :ui:

The six to eight columns of the SPAI Kanban have a fixed width (COL_W 236, flex_none) and do not fit the tab; the scrollbar at the bottom is easy to miss. Make the columns share the width (flex with a minimum), and collapse a column without cards (Inbox 0, Čeká 0) to a narrow strip with its colour bar, count and name in a tooltip; a click expands it, a chevron collapses a non-empty one; the choice is kept per column.

## Log
- 2026-12-07 19:30 (spai) done: 7a8f99a merge of agent/spai-021 (review Approve, live: empty columns collapse, others share the width, install errors empty)
