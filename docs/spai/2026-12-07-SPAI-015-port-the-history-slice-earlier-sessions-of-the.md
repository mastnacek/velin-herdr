---
type: Todo
title: "Port the history slice: earlier sessions of the folder and the export of a conversation"
timestamp: 2026-12-07 18:09:56
status: done
source: claude-code
tags: [migration, ui]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Portovat slice historie: dřívější sezení složky a export konverzace"
done_evidence: "2a155b4 merge of agent/history (review Approve, fixes done; live: the list of 14 sessions, kinds, running marked, resume of an old session opened its history, install errors empty)"
---

# SPAI-015: Port the history slice: earlier sessions of the folder and the export of a conversation

x Port the history slice: earlier sessions of the folder and the export of a conversation !low @velin-herdr :migration:ui:

SPAI-001, the history slice of Velín. A picker of the transcripts of the project folder (newest first, first and last message, size, id) in the new-session menu that continues one with claude --resume in a tab of its own; and an export of a session as Markdown. Do it after SPAI-015.

## Log
- 2026-12-07 20:26 (claude-code) Decision 2026-12-07 (the person): history and resuming only, no export of a conversation.
- 2026-12-07 20:54 (spai) done: 2a155b4 merge of agent/history (review Approve, fixes done; live: the list of 14 sessions, kinds, running marked, resume of an old session opened its history, install errors empty)
