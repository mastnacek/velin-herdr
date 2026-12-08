---
type: Todo
title: "install.sh does not copy agent/wait.mjs, so the installed velin-agent fails to start"
timestamp: 2026-12-08 15:01:11
status: todo
source: claude-code
tags: [bug, orchestration]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "install.sh nekopíruje agent/wait.mjs, takže nainstalovaný velin-agent se nespustí"
---

# SPAI-057: install.sh does not copy agent/wait.mjs, so the installed velin-agent fails to start

. install.sh does not copy agent/wait.mjs, so the installed velin-agent fails to start !high @velin-herdr :bug:orchestration:

SPAI-032 added agent/wait.mjs, imported by agent/velin-agent.mjs. install.sh (line 35) copies a fixed list of agent/*.mjs and misses it: velin-agent failed with ERR_MODULE_NOT_FOUND after ./install.sh --no-switch (2026-12-08). Stopgap: the orchestrator copied wait.mjs by hand into ~/.config/herdr-app/velin/agent/. Fix: copy agent/*.mjs (not a fixed list), and add a gate check that every relative import of agent/velin-agent.mjs is installed, so the next new module cannot break it.
