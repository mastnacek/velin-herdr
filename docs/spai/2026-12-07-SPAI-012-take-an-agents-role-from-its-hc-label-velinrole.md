---
type: Todo
title: "Take an agent's role from its hc label velin.role (robot, colour)"
timestamp: 2026-12-07 18:00:42
status: done
source: claude-code
tags: [ui, orchestration]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Převezměte roli agenta z jeho hc štítku velin.role (robot, barva)"
done_evidence: "c9c0ef4 merge; live: tp-task (label velin.role=tester) shows the tester role and robot in the session list"
---

# SPAI-012: Take an agent's role from its hc label velin.role (robot, colour)

x Take an agent's role from its hc label velin.role (robot, colour) !medium @velin-herdr :ui:orchestration:

The session list reads the role from the tab or pane name (roleOf), so an agent named tp-task is "other" and gets the default robot. `agent start` already stores the label velin.role=<role>. Use that label first, the name second.

## Log
- 2026-12-07 18:08 (spai) done: c9c0ef4 merge; live: tp-task (label velin.role=tester) shows the tester role and robot in the session list
