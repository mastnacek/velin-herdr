---
type: Todo
title: "Agent sessions load about 72k tokens of tools, skills and MCP they never use"
timestamp: 2026-12-08 10:42:51
status: todo
source: claude-code
tags: [orchestration, tokens]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Sezení agenta načítají přibližně 72k tokenů nástrojů, dovedností a MCP, které nikdy nepoužijí"
---

# SPAI-047: Agent sessions load about 72k tokens of tools, skills and MCP they never use

. Agent sessions load about 72k tokens of tools, skills and MCP they never use @velin-herdr :orchestration:tokens:

A coder session uses about 71.7k tokens before its first action and no MCP in 93 turns (home note SPAI-092 @jaroslav; the orchestrator about 51.7k, SPAI-059 @jaroslav). velin-agent launch already writes per-role settings with enabledPlugins (agent/velin-agent.mjs around line 186).
## Plan
- [ ] Measure what a coder, tester and reviewer session loads (first-turn baseline from the transcript).
- [ ] Define per role which plugins and MCP servers it keeps (e.g. no Chrome, claude-resources, Antigravity, Notes or Runpod skills for coder, tester, reviewer).
- [ ] Apply it in the role settings that velin-agent launch writes; keep the user's own session untouched.
- [ ] Measure again and record the saving.
