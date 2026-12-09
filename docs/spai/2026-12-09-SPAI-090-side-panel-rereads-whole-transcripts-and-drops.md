---
type: Todo
title: "Side panel rereads whole transcripts and drops reads of other agents"
timestamp: 2026-12-09 15:49:01
status: todo
source: claude-code
tags: [review, perf, side]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Sidebar znovu načítá celé přepisy a zahazuje čtení ostatních agentů"
---

# SPAI-090: Side panel rereads whole transcripts and drops reads of other agents

. Side panel rereads whole transcripts and drops reads of other agents @velin-herdr :review:perf:side:

mods/velin-side/features/sidepanel/session.js:77 reads the full transcript (13-26 MB) on every watch event and the 15 s timer, then slices from offset. :66 one global busy flag drops the read of another agent while one runs. Fix: read from the saved offset or skip when size is unchanged, debounce; busy per session or re-run the latest request.
