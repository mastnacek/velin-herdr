---
type: Todo
title: "Warn when agent/bundled differs from the Velin repo copy"
timestamp: 2026-12-09 16:13:58
status: todo
source: claude-code
tags: [agent, roles, hooks]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Upozornit, když se agent/bundled liší od kopie v repozitáři Velin"
---

# SPAI-120: Warn when agent/bundled differs from the Velin repo copy

. Warn when agent/bundled differs from the Velin repo copy @velin-herdr :agent:roles:hooks:

From kolega insight SPAI-132 @jaroslav. Live agents load roles.json, prompts, hooks and scripts from the Velin repo (<velinRepo>/src/main/resources) when velinRepo is set; agent/bundled is the shipped copy. A fix on one side only goes unnoticed: on 2026-12-09 kolega-guard.sh and reviewer-guard.sh differ (SPAI-080 fix, Velin port is SPAI-104 @velin) and prompts/orchestrator.md differs from earlier drift.
Plan:
- [ ] A small check (node, under tools/) that, when velinRepo is set (settings.json velinRepo, else VELIN_REPO), lists every file of agent/bundled that differs from or is missing in the Velin copy; line endings ignored.
- [ ] install.sh and tools/check.sh print its list as a WARNING and never fail on it (machine-dependent; would block every commit until Velin catches up).
- [ ] A test with two fixture folders (same, one changed file, one missing file).
- [ ] Decide what to do with the orchestrator.md drift (which side is right).
