---
type: Todo
title: "Find why hc does not list the velin-<role> templates"
timestamp: 2026-12-07 17:37:47
status: todo
source: claude-code
tags: [bug, orchestration]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Zjistit, proč hc nevypisuje šablony velin-<role>"
---

# SPAI-003: Find why hc does not list the velin-<role> templates

. Find why hc does not list the velin-<role> templates !medium @velin-herdr :bug:orchestration:

~/.config/herdr-core/templates holds 10 files written by `velin-agent templates`, but `hc templates` returns an empty list, even for a trivial test template, so `hc run velin-coder "task"` and the old `agent start --message` path fail with "not found on PATH". `agent start --message` now starts the agent and types the message once it is idle. Find where the Windows core reads templates from (the core binary names ~/.config/herdr-core/templates) and fix or document it.
