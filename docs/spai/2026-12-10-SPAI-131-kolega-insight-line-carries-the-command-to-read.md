---
type: Todo
title: "Kolega INSIGHT line carries the command to read the record"
timestamp: 2026-12-10 07:36:05
status: done
source: claude-code
tags: [agent, kolega]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Kolega INSIGHT line nese příkaz ke čtení záznamu"
done_evidence: "a1df7e4 (c853839), bash tools/check.sh exit 0, arch from main ok, red verified, reviewer Approve"
---

# SPAI-131: Kolega INSIGHT line carries the command to read the record

x Kolega INSIGHT line carries the command to read the record !low @velin-herdr :agent:kolega:

From kolega insight SPAI-139 @jaroslav. agent/kolega-watch.mjs:51 sends INSIGHT SPAI-NNN @<user>: <title>; the record lives in the home backlog, and the orchestrator once looked for it in the project backlog (SPAI-130 @jaroslav).
Fix: append the full read command to the line, e.g. INSIGHT SPAI-NNN @<user>: <title> (spai show SPAI-NNN --project <HOME> --json), with a test of the line format. After the merge the orchestrator deletes the @projekt sentence from CLAUDE.md.

## Log
- 2026-12-10 07:39 (claude-code) Kolega insight SPAI-140 @jaroslav: ids are per backlog, so SPAI-129..131 exist both @jaroslav (insights) and @velin-herdr (tasks). The --project in the INSIGHT line makes each line unambiguous.
- 2026-12-10 08:11 (claude-code) Review minor (not filed): the --project path is not quoted; matters only for a home path with a space.
- 2026-12-10 08:11 (spai) done: a1df7e4 (c853839), bash tools/check.sh exit 0, arch from main ok, red verified, reviewer Approve
