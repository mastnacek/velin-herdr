---
type: Todo
title: "The orchestrator does not learn that an agent started with --notify blocked finished while it is idle"
timestamp: 2026-12-08 11:51:51
status: todo
source: claude-code
tags: [orchestration, bug]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Orchestrator se nedozví, že agent spuštěný s --notify blokovaným dokončením skončil, zatímco je nečinný"
---

# SPAI-050: The orchestrator does not learn that an agent started with --notify blocked finished while it is idle

. The orchestrator does not learn that an agent started with --notify blocked finished while it is idle @velin-herdr :orchestration:bug:

Kolega insight SPAI-091 @jaroslav. Since SPAI-035, agents the orchestrator waits on run with --notify blocked: no DONE line. When the orchestrator ends its turn while a coder or reviewer still runs, nothing wakes it; the user has to ask "Is it finished?" (twice on 2026-12-08). The old DONE lines (SPAI-086 @jaroslav) arrived late and cost a turn each.
Goal: wake an idle orchestrator once per agent finish, but skip the notice when the orchestrator already read that agent after it finished.
## Plan
- [ ] Find where velin-agent / the hc watcher decides to send DONE (velin.notify label)
- [ ] Send DONE for notify=blocked only when no agent read/wait of that agent happened after the finish
- [ ] Verify live in Herdr: orchestrator idle, coder finishes, exactly one DONE line
