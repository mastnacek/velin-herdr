---
type: Todo
title: "Find why hc does not list the velin-<role> templates"
timestamp: 2026-12-07 17:37:47
status: done
source: claude-code
tags: [bug, orchestration]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zjistit, proč hc nevypisuje šablony velin-<role>"
done_evidence: "6b8d3f3: templates go to %APPDATA%\\herdr-core\\templates on Windows"
---

# SPAI-003: Find why hc does not list the velin-<role> templates

x Find why hc does not list the velin-<role> templates !medium @velin-herdr :bug:orchestration:

~/.config/herdr-core/templates holds 10 files written by `velin-agent templates`, but `hc templates` returns an empty list, even for a trivial test template, so `hc run velin-coder "task"` and the old `agent start --message` path fail with "not found on PATH". `agent start --message` now starts the agent and types the message once it is idle. Find where the Windows core reads templates from (the core binary names ~/.config/herdr-core/templates) and fix or document it.

## Log
- 2026-12-07 21:16 (claude-code) Root cause: on Windows herdr-core 0.1.23 reads templates from %APPDATA%\herdr-core\templates (like its config.toml), not ~/.config/herdr-core/templates. Probe: a file there shows in hc templates at once; no name field needed. velin-agent.mjs:36 writes to ~/.config.
- 2026-12-07 21:19 (spai) done: 6b8d3f3: templates go to %APPDATA%\herdr-core\templates on Windows
