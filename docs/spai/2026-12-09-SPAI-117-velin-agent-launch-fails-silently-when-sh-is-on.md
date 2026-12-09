---
type: Todo
title: "velin-agent launch fails silently when sh is on PATH"
timestamp: 2026-12-09 16:05:27
status: todo
source: claude-code
tags: [review, bug, agent, windows]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Spuštění velin-agent selže bez ohlášení, pokud je sh v PATH"
---

# SPAI-117: velin-agent launch fails silently when sh is on PATH

. velin-agent launch fails silently when sh is on PATH @velin-herdr :review:bug:agent:windows:

velin-agent.mjs:81-84 which() returns an MSYS path (/c/Users/.../claude); spawnSync gives ENOENT and launch exits 1 without a message (:244, :714). Works today only because the hc terminal has no sh; launching from Git Bash breaks. Also pathPrepend joins with ":" (:241), which corrupts PATH on Windows. Fix: on win32 skip which or cygpath -w the result, print r.error before exiting, use path.delimiter.
