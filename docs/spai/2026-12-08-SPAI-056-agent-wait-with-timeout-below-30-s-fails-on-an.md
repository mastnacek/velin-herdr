---
type: Todo
title: "agent wait with --timeout below 30 s fails on an already idle agent"
timestamp: 2026-12-08 15:00:36
status: done
source: claude-code
tags: [orchestration, bug]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "agent čekající s --timeout pod 30 s selže u již nečinného agenta"
done_evidence: "SPAI-070 af508fe"
---

# SPAI-056: agent wait with --timeout below 30 s fails on an already idle agent

x agent wait with --timeout below 30 s fails on an already idle agent !low @velin-herdr :orchestration:bug:

Review finding F1 of SPAI-032 (commit 10cde7f): waitStep returns idle for an agent that never works only after graceMs (30 s). With --timeout 10000 on an idle agent, wait now fails with timeout where it used to return idle. Fix: cap graceMs by the timeout (e.g. Math.min(30000, timeout / 2)) or document it.

## Log
- 2026-12-09 10:59 (spai) done: SPAI-070 af508fe
