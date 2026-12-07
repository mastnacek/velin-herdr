---
type: Todo
title: "agent wait returns idle before a freshly started agent's first turn begins"
timestamp: 2026-12-07 21:25:35
status: todo
source: claude-code
tags: [bug, orchestration]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "agent wait vrací idle předtím, než začne první tah čerstvě spuštěného agenta"
---

# SPAI-032: agent wait returns idle before a freshly started agent's first turn begins

. agent wait returns idle before a freshly started agent's first turn begins !medium @velin-herdr :bug:orchestration:

agent/velin-agent.mjs (agent wait) sleeps a fixed 1.5 s, then takes idle as the end of the turn. A freshly started agent has not begun its first turn by then, so wait returns at once and agent read is empty (seen twice on 2026-12-07 with reviewer-spai-003; home note SPAI-083 @jaroslav). Fix: return idle/done only after working was seen once since the call, with a cap (about 30 s) for an agent that is already idle. Workaround: hc wait <address>.
