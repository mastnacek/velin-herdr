---
type: Todo
title: "Coder can unlock gate files by writing .claude/allow-gate through Bash"
timestamp: 2026-12-09 15:48:25
status: todo
source: claude-code
tags: [review, security, guard]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Coder může odemknout soubory brány napsáním .claude/allow-gate přes Bash"
---

# SPAI-081: Coder can unlock gate files by writing .claude/allow-gate through Bash

. Coder can unlock gate files by writing .claude/allow-gate through Bash !high @velin-herdr :review:security:guard:

repo-guard.mjs:84 protects .claude/allow-gate only from Edit/Write; `echo tools/check.sh >> .claude/allow-gate` unlocks it, and the file is gitignored so the diff never shows it. Fix: keep allow-gate outside the worktree (e.g. ~/.cache/velin-herdr/allow-gate/<task>), written only by the orchestrator.
