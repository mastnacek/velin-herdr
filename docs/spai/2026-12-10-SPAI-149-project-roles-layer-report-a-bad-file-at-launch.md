---
type: Todo
title: "Project roles layer: report a bad file at launch, test mainCheckout and projectLayer, drive-letter case"
timestamp: 2026-12-10 15:30:39
status: todo
source: claude-code
tags: [review, agent, roles]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Vrstva rolí projektu: nahlásit chybný soubor při spuštění, otestovat mainCheckout a projectLayer, velikost písmen u označení jednotky disku"
---

# SPAI-149: Project roles layer: report a bad file at launch, test mainCheckout and projectLayer, drive-letter case

. Project roles layer: report a bad file at launch, test mainCheckout and projectLayer, drive-letter case !low @velin-herdr :review:agent:roles:

From the SPAI-147 review (minors). agent/velin-agent.mjs:702 launch and argv drop problems silently (write one stderr line); tools/project-layer.test.mjs has no test for mainCheckout (git worktree add case) or projectLayer (missing, invalid, non-object, valid file in a temp VELIN_HOME); agent/project-layer.mjs hashes the path as git or resolve gives it, so a drive-letter case difference from Velín (d: against D:) gives another key and the file is silently not found: check what Velín writes and uppercase the drive letter if they differ.
