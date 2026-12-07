---
type: Todo
title: "Link an agent to its SPAI task in velin-agent (--task, --project)"
timestamp: 2026-12-07 17:37:18
status: todo
source: claude-code
tags: [orchestration]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Propojte agenta s jeho úkolem SPAI ve velin-agent (--task, --project)"
---

# SPAI-002: Link an agent to its SPAI task in velin-agent (--task, --project)

. Link an agent to its SPAI task in velin-agent (--task, --project) !medium @velin-herdr :orchestration:

Velín's `agent start --task SPAI-NNN --project <repo>` gives the agent a task link; a later `send` that names that id then needs no new approval, and the orchestrator state flow (working, done) hangs on it. `velin-agent` accepts and ignores both options today. Store the link with the terminal (hc label) and make the approval hook and the notes use it.
