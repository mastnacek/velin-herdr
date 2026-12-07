---
type: Todo
title: "Move the history, notify and tasks slices of Velín into Herdr"
timestamp: 2026-12-07 17:37:00
status: working
source: claude-code
tags: [migration, orchestration]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '/'
lang: en
title_cs: "Move the history, notify and tasks slices of Velín into Herdr"
---

# SPAI-001: Move the history, notify and tasks slices of Velín into Herdr

/ Move the history, notify and tasks slices of Velín into Herdr !medium @velin-herdr :migration:orchestration:

Plan step 7. Velín has features `history`, `notify` and `tasks` (docs/slices/*.md in the Velín repo). Port one by one what the daily work lacks; the SPAI tasks already go through `spai`. Decide per slice whether Herdr already does it (toasts, sounds) before writing anything.

## Původní znění

Move the history, notify and tasks slices of Velín into Herdr

## Log
- 2026-12-07 18:10 (claude-code) Decision per slice (2026-12-07): notify is skipped, Herdr already posts a toast and plays a sound when an agent needs the person or finished while they were away. tasks goes to SPAI-015, history to the next record after it. This record stays open until both are done.
