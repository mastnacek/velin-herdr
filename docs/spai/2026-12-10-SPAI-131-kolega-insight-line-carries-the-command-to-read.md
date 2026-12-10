---
type: Todo
title: "Kolega INSIGHT line carries the command to read the record"
timestamp: 2026-12-10 07:36:05
status: todo
source: claude-code
tags: [agent, kolega]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Kolega INSIGHT line nese příkaz ke čtení záznamu"
---

# SPAI-131: Kolega INSIGHT line carries the command to read the record

. Kolega INSIGHT line carries the command to read the record !low @velin-herdr :agent:kolega:

From kolega insight SPAI-139 @jaroslav. agent/kolega-watch.mjs:51 sends INSIGHT SPAI-NNN @<user>: <title>; the record lives in the home backlog, and the orchestrator once looked for it in the project backlog (SPAI-130 @jaroslav).
Fix: append the full read command to the line, e.g. INSIGHT SPAI-NNN @<user>: <title> (spai show SPAI-NNN --project <HOME> --json), with a test of the line format. After the merge the orchestrator deletes the @projekt sentence from CLAUDE.md.

## Log
- 2026-12-10 07:39 (claude-code) Kolega insight SPAI-140 @jaroslav: ids are per backlog, so SPAI-129..131 exist both @jaroslav (insights) and @velin-herdr (tasks). The --project in the INSIGHT line makes each line unambiguous.
