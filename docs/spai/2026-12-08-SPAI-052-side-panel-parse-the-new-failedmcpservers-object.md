---
type: Todo
title: "Side panel: parse the new failedMcpServers object format"
timestamp: 2026-12-08 12:45:57
status: done
source: claude-code
tags: [agent, coder, side, bug]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Sidebar: zpracovat nový formát objektu failedMcpServers"
done_evidence: "732a8ef, tools/check.sh ok, install ok, status errors []"
---

# SPAI-052: Side panel: parse the new failedMcpServers object format

x Side panel: parse the new failedMcpServers object format @velin-herdr :agent:coder:side:bug:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/mcp-failed-format
ALLOWED_PATHS: mods/velin-side/features/sidepanel/model/transcript.js, tools/transcript.test.mjs (new)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (must pass)
HARD_CONSTRAINTS: no git write commands; no other files; keep the existing behaviour for the old string format; comments in English.

## Problem
Claude Code now writes failed MCP servers in the deferred_tools_delta attachment as objects:
"failedMcpServers":[{"name":"cc-agent-watchdog","errorCode":"TOOLS_LIST_FAILED"}]
Before, it wrote plain names (strings). view() in model/transcript.js passes each entry to key(), which calls name.replace and throws
"TypeError: name.replace is not a function". SessionReader catches it, so the side panel gets no transcript data at all (no MCP, skills, actions).
Every recent session has such failures, so the panel is broken everywhere. pendingMcpServers may have the same shape.

## Steps
1. Write tools/transcript.test.mjs first (style of the other tools/*.test.mjs, node:test or plain asserts as they do). It feeds fresh()/feed()/view()
   a small JSONL with a deferred_tools_delta attachment whose failedMcpServers and pendingMcpServers hold objects {name, errorCode}, plus one
   with plain strings. Expect view() not to throw, the servers listed in mcp with state failed/pending, and the names as given. Run it and keep the red output.
2. Fix model/transcript.js: accept both a string and an object with name, for failed and pending (normalise once where they are read).
3. Run the test (green) and the gate.

## Report
The red output of step 1, the diff summary, the green test and gate output.

## Commit proposal
🐛 fix(side): read failed MCP servers in Claude Code's new object format

## Log
- 2026-12-08 13:14 (spai) done: 732a8ef, tools/check.sh ok, install ok, status errors []
