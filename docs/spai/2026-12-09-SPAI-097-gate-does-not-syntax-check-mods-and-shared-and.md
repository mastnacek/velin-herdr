---
type: Todo
title: "Gate does not syntax-check mods and shared, and skips contrast"
timestamp: 2026-12-09 15:49:27
status: todo
source: claude-code
tags: [review, gate]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Brána neprovádí syntaktickou kontrolu u mods a shared a přeskakuje kontrast"
---

# SPAI-097: Gate does not syntax-check mods and shared, and skips contrast

. Gate does not syntax-check mods and shared, and skips contrast @velin-herdr :review:gate:

tools/check.sh:6 checks only agent/*.mjs and tools/*.mjs; mods/**, shared/*.js, tools/avatars, repo-guard.mjs, claude/*.sh are skipped. contrast.mjs is not in check.sh, and .githooks/pre-commit:7 leaves out tools/colour.mjs. Nothing checks themes/velin-*.json still matches tools/themes.mjs. Fix: node --check every .js, bash -n on .sh, run contrast, compare generated themes.
