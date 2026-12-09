---
type: Todo
title: "Agent sessions load about 72k tokens of tools, skills and MCP they never use"
timestamp: 2026-12-08 10:42:51
status: done
source: claude-code
tags: [orchestration, tokens]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Sezení agenta načítají přibližně 72k tokenů nástrojů, dovedností a MCP, které nikdy nepoužijí"
done_evidence: "SPAI-063 8778819; coder first call 73.7k -> 38.8k"
---

# SPAI-047: Agent sessions load about 72k tokens of tools, skills and MCP they never use

x Agent sessions load about 72k tokens of tools, skills and MCP they never use @velin-herdr :orchestration:tokens:

A coder session uses about 71.7k tokens before its first action and no MCP in 93 turns (home note SPAI-092 @jaroslav; the orchestrator about 51.7k, SPAI-059 @jaroslav). velin-agent launch already writes per-role settings with enabledPlugins (agent/velin-agent.mjs around line 186).
## Plan
- [ ] Measure what a coder, tester and reviewer session loads (first-turn baseline from the transcript).
- [ ] Define per role which plugins and MCP servers it keeps (e.g. no Chrome, claude-resources, Antigravity, Notes or Runpod skills for coder, tester, reviewer).
- [ ] Apply it in the role settings that velin-agent launch writes; keep the user's own session untouched.
- [ ] Measure again and record the saving.

## Log
- 2026-12-08 20:34 (claude-code) Kolega INSIGHT SPAI-103 @jaroslav, verified from the transcript of advisor t4d (2026-12-08): first API call 177,685 input tokens, 5 calls in the session, 0 MCP tool calls. Far above the ~72k measured for coder sessions; find what the advisor start adds (role prompt, skills list, MCP tool schemas, SessionStart hook output) before fixing.
- 2026-12-09 09:23 (claude-code) Probes 2026-12-09 (claude -p, haiku, repo cwd, coder rules+settings, 'Reply OK', input=input+cache_creation+cache_read): A coder as launched 60,955; B noMcp 46,203; C all plugins off 53,937; D noMcp+no plugins 41,389; E --tools Read,Grep,Glob,Bash,Edit,Write 159,851; F D+tools 23,966; G tools+noMcp 26,564; H tools+ToolSearch 41,888. Cost: MCP 14.7k, plugins 7.0k, full built-in tool set 17.4k. Trap: --tools without ToolSearch loads every MCP schema in full (+99k) - explains advisor 177,685 (tools list, no noMcp). Transcripts: coder sonnet 71.4-73.7k, reviewer 36.9-38.5k, 0 MCP and 0 Skill calls in agent sessions. Raw: scratchpad probe-*.json.
- 2026-12-09 09:37 (claude-code) Applied via velin-agent roles set (~/.velin/roles.json): coder and tester noMcp, tools Read,Grep,Glob,Bash,PowerShell,Edit,Write,Skill, all plugins off (coder keeps ponytail); advisor noMcp, plugins off. Measured with velin-agent argv + claude -p 'Reply OK': coder sonnet 38,802 (was 71.4-73.7k in transcripts, -47%), tester haiku 35,545.
- 2026-12-09 09:37 (spai) done: SPAI-063 8778819; coder first call 73.7k -> 38.8k
- 2026-12-09 09:57 (claude-code) Real coder session (SPAI-064, Herdr, sonnet) first call 53,079, reviewer 38,733. Extra ~14k vs claude -p probe: the Skill tool brings a 63-skill listing (29.6k chars: user skills, ponytail, design, anthropic-skills, built-ins) plus ponytail's SessionStart text. Probe with -p did not show the listing.
- 2026-12-09 09:58 (claude-code) Correction (insight SPAI-108 @jaroslav): the done evidence '73.7k -> 38.8k' came from a claude -p probe; the first real coder session starts at 53.1k (-28%). Measure real sessions, not -p probes.
- 2026-12-09 10:35 (claude-code) After claudeMd false and no Skill tool: real coder session (SPAI-066, sonnet) first call 36,153, was 71.4-73.7k (-51%).
