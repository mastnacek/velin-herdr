---
type: Todo
title: "agent start --notify blocked: BLOCKED lines and focus, no DONE lines"
timestamp: 2026-12-07 22:50:52
status: done
source: claude-code
tags: [orchestration]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "agent start --notify zablokováno: BLOCKED řádky a focus, žádné DONE řádky"
done_evidence: "b834f37 (SPAI-039)"
---

# SPAI-035: agent start --notify blocked: BLOCKED lines and focus, no DONE lines

x agent start --notify blocked: BLOCKED lines and focus, no DONE lines !low @velin-herdr :orchestration:

parent-watch.mjs types a DONE line into the orchestrator after each finished turn of a child. When the orchestrator waits for and reads the agent itself (agent wait / hc wait + agent read), the DONE line arrives later and costs a full turn that only says nothing is new (seen five times on 2026-12-07; home note SPAI-086 @jaroslav). --notify none would also drop the BLOCKED line and the focus of the waiting terminal (focusTerminal runs only inside the c.notify branch, SPAI-031). Add --notify blocked: BLOCKED lines and focusTerminal stay, DONE lines are skipped. Store it the way --notify none is stored today (hc get .notify).

## Log
- 2026-12-08 08:01 (spai) done: b834f37 (SPAI-039)
