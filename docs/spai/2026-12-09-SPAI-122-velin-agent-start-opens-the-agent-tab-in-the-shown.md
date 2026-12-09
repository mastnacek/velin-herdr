---
type: Todo
title: "velin-agent start opens the agent tab in the shown project, not the starter's"
timestamp: 2026-12-09 16:43:44
status: done
source: claude-code
tags: [bug, agent]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "velin-agent start otevře kartu agenta v zobrazeném projektu, nikoliv v projektu spouštěče"
done_evidence: "1e98d75 (a6529a8), bash tools/check.sh exit 0, arch from main ok, live probe velin-herdr / probe-122b, reviewer Approve"
---

# SPAI-122: velin-agent start opens the agent tab in the shown project, not the starter's

x velin-agent start opens the agent tab in the shown project, not the starter's !high @velin-herdr :bug:agent:

`agent start` places the new terminal with herdr-app do terminal.keep --place tab (agent/velin-agent.mjs:378), which puts the tab in whichever project the window shows at that moment. 2026-12-09: reviewer-076, started by the velin-herdr orchestrator (t65) while the user looked at dejaview, landed in dejaview / reviewer-076. Herdr docs (docs/herdr/AGENTS.md:146-156): a terminal started with labels herdr.space=<id> and herdr.tab=<id> shows up there; an unknown tab id becomes a new tab. The starter's labels carry its herdr.space (hc get t65).

## Log
- 2026-12-09 16:47 (claude-code) Same finding from kolega insight SPAI-134 @jaroslav.
- 2026-12-09 16:57 (spai) done: 1e98d75 (a6529a8), bash tools/check.sh exit 0, arch from main ok, live probe velin-herdr / probe-122b, reviewer Approve
