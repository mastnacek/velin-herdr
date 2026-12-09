---
type: Todo
title: "agent start fails when the agent ends before its first message, and keeps its last screen"
timestamp: 2026-12-09 14:42:48
status: todo
source: claude-code
tags: [orchestration, bug]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "spuštění agenta selže, pokud agent skončí před svou první zprávou a ponechá si svou poslední obrazovku"
---

# SPAI-077: agent start fails when the agent ends before its first message, and keeps its last screen

. agent start fails when the agent ends before its first message, and keeps its last screen !low @velin-herdr :orchestration:bug:

Insight SPAI-122 @jaroslav: reviewer t61 (SPAI-074) ended by itself after 27 s at turn 0 (exit 0, no transcript). agent start still returned ok:true with sent:false, state:"ended" (agent/velin-agent.mjs around line 387-396), the error showed only in the next agent wait, and the screen with the cause was gone (hc read is empty after the end).

## Plan
- [ ] When the agent ends (or blocks) before the first message is delivered, agent start returns ok:false with a code (e.g. "ended_early") and the last screen lines, read while the terminal still lives.
- [ ] A test for the decision (pure part), like tools/wait.test.mjs.
