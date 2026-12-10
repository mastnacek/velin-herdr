---
type: Todo
title: "no-code-edit lets the orchestrator make small edits"
timestamp: 2026-12-10 14:44:23
status: todo
source: claude-code
tags: [hooks]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "no-code-edit umožňuje orchestrátoru provádět drobné úpravy"
---

# SPAI-145: no-code-edit lets the orchestrator make small edits

. no-code-edit lets the orchestrator make small edits !high @velin-herdr :hooks:

User decision 2026-12-10 (after the claude.dev post 'Unhobbling agent harnesses'): the orchestrator may make trivial code changes itself (a few lines, no new logic); CLAUDE.md and both orchestrator.md copies say so. .claude/hooks/repo-guard.mjs no-code-edit still denies every orchestrator Edit/Write of code paths.
Fix: no-code-edit allows an orchestrator Edit (and MultiEdit) whose old_string and new_string each have at most 5 lines; Write and NotebookEdit of code paths and larger edits stay denied, with a reason that names the limit. Tests in a new test file (small edit allowed, 6-line edit denied, Write denied, coder/tester unaffected).
