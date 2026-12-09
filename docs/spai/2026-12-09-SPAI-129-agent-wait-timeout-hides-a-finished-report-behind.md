---
type: Todo
title: "Agent wait timeout hides a finished report behind a live shell"
timestamp: 2026-12-09 21:19:03
status: todo
source: claude-code
tags: [agent]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Časový limit čekání agenta skryje dokončený report za živým shellem"
---

# SPAI-129: Agent wait timeout hides a finished report behind a live shell

. Agent wait timeout hides a finished report behind a live shell !medium @velin-herdr :agent:

From kolega insight SPAI-138 @jaroslav. coder-126 finished its report, but a leftover background shell kept hc status working (msg "1 shell still running"); three waits of 595 s timed out before the orchestrator read the report.
Fix: on timeout, agent wait (agent/wait.mjs, velin-agent.mjs) adds to its error JSON the hc status msg and the first 300 characters of the agent's last answer (as agent read gives it), so a report waiting behind a live shell is visible at once. Test with a stubbed hc reply.
