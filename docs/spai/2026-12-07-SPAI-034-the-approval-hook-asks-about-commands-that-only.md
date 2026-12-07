---
type: Todo
title: "The approval hook asks about commands that only mention velin-herdr"
timestamp: 2026-12-07 22:49:58
status: done
source: claude-code
tags: [bug, orchestration]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Schvalovací hook se ptá na příkazy, které zmiňují pouze velin-herdr"
done_evidence: "31a860b"
---

# SPAI-034: The approval hook asks about commands that only mention velin-herdr

x The approval hook asks about commands that only mention velin-herdr !medium @velin-herdr :bug:orchestration:

approveHook() in agent/velin-agent.mjs gates every command that matches \bvelin\b, which also hits the path velin-herdr. When such a line holds $, | or ; the tokenizer gives up and the user is asked (seen 2026-12-07 for a read-only sed/grep over a worktree path). Gate only lines that loosely contain agent ... start|send (the GATED or loose pattern), not the bare word velin. Related: SPAI-014 (the no-spawn guard has the same false positive).

## Log
- 2026-12-07 22:59 (spai) done: 31a860b
