---
type: Todo
title: "Weak tests and untested core modules"
timestamp: 2026-12-09 15:50:17
status: todo
source: claude-code
tags: [review, test]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Slabé testy a netestované základní moduly"
---

# SPAI-112: Weak tests and untested core modules

. Weak tests and untested core modules !low @velin-herdr :review:test:

tools/install.test.mjs:9 passes on any "agent/*.mjs" text; tools/kolega-avatar.test.mjs:72 skips silently without jq. No tests for shared/theme.js (sun to theme), shared/git.js (porcelain parse), kanban sort/filter, velin-agent start/send/wait. Fix: tighten the two tests, add model tests for theme.js and git.js first.
