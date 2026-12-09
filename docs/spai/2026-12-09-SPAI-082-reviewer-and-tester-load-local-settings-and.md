---
type: Todo
title: "Reviewer and tester load local settings and prompts a coder left in the worktree"
timestamp: 2026-12-09 15:48:30
status: todo
source: claude-code
tags: [review, security, guard]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Recenzent a tester načtou lokální nastavení a prompty, které kodér zanechal ve worktree"
---

# SPAI-082: Reviewer and tester load local settings and prompts a coder left in the worktree

. Reviewer and tester load local settings and prompts a coder left in the worktree !high @velin-herdr :review:security:guard:

<wt>/.claude/settings.local.json is ignored by git (global ignore), so a coder can drop env (NO_REVIEWER_GUARD=1), hooks or allow rules there unseen; reviewer/tester started in <wt> load it. velin-agent.mjs:178-179 also appends <cwd>/prompts/<role>.local.md to the system prompt. Fix: refuse to start reviewer/tester when <wt>/.claude/settings.local.json exists; read *.local.md only from the main repo.
