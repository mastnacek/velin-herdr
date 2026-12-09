---
type: Todo
title: "Pre-commit checks the working tree and the ratchet skips silently"
timestamp: 2026-12-09 15:50:14
status: todo
source: claude-code
tags: [review, gate]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Pre-commit kontroluje pracovní strom a ratchet přeskakuje potichu"
---

# SPAI-111: Pre-commit checks the working tree and the ratchet skips silently

. Pre-commit checks the working tree and the ratchet skips silently !low @velin-herdr :review:gate:

.githooks/pre-commit:6 tests the working tree, not the index. tools/arch.test.mjs:137-147,172 prints ratchet skipped and passes when git, main or the base is missing. Fix: check a checkout-index copy; add --require-base that fails, use it in the orchestrator's run from main.
