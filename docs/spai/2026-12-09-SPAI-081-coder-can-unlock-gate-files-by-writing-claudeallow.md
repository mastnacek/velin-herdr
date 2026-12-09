---
type: Todo
title: "Coder can unlock gate files by writing .claude/allow-gate through Bash"
timestamp: 2026-12-09 15:48:25
status: cancelled
source: claude-code
tags: [review, security, guard]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'z'
lang: en
title_cs: "Coder může odemknout soubory brány napsáním .claude/allow-gate přes Bash"
---

# SPAI-081: Coder can unlock gate files by writing .claude/allow-gate through Bash

z Coder can unlock gate files by writing .claude/allow-gate through Bash !high @velin-herdr :review:security:guard:

repo-guard.mjs:84 protects .claude/allow-gate only from Edit/Write; `echo tools/check.sh >> .claude/allow-gate` unlocks it, and the file is gitignored so the diff never shows it. Fix: keep allow-gate outside the worktree (e.g. ~/.cache/velin-herdr/allow-gate/<task>), written only by the orchestrator.

## Log
- 2026-12-09 16:17 (claude-code) Folded into SPAI-076 (user decision 2026-12-09): moving allow-gate out of the worktree does not help, the coder's Bash can write anywhere; the shell-edit check of SPAI-076 covers it, and the orchestrator's diff check from main sees every gate-file change.
