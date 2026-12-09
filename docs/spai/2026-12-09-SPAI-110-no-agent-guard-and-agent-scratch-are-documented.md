---
type: Todo
title: "NO_AGENT_GUARD and AGENT_SCRATCH are documented but cannot be set"
timestamp: 2026-12-09 15:50:10
status: todo
source: claude-code
tags: [review, docs, agent]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "NO_AGENT_GUARD a AGENT_SCRATCH jsou zdokumentovány, ale nelze je nastavit"
---

# SPAI-110: NO_AGENT_GUARD and AGENT_SCRATCH are documented but cannot be set

. NO_AGENT_GUARD and AGENT_SCRATCH are documented but cannot be set !low @velin-herdr :review:docs:agent:

agent-no-spawn.sh:13-15 and velin-agent.mjs:224,368: hc terminals do not inherit velin-agent's env, so the documented switches never reach the agent. Fix: pass them as launch arguments or delete the docs.
