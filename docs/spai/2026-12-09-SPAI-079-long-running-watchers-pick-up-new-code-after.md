---
type: Todo
title: "Long-running watchers pick up new code after install.sh"
timestamp: 2026-12-09 14:46:37
status: todo
source: claude-code
tags: [orchestration, bug]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Dlouhotrvající watchery zachytí nový kód po install.sh"
---

# SPAI-079: Long-running watchers pick up new code after install.sh

. Long-running watchers pick up new code after install.sh !low @velin-herdr :orchestration:bug:

Insight SPAI-125 @jaroslav: install.sh copies agent/*.mjs to ~/.config/herdr-app/velin/agent/, but a running kolega-watch.mjs (and parent-watch.mjs) keeps the old code until it is restarted. SPAI-075 was closed while its watcher change was not active; the orchestrator restarted the watcher by hand (pid 43452 -> 37596, same arguments, the Kolega kept running).

## Plan
- [ ] Either install.sh restarts the running watchers whose file changed (same arguments, their pid files, cursors kept), or each watcher re-executes itself when its own file changes (check the file's mtime in its loop).
- [ ] A test for the decision (which watcher restarts), without killing real processes.
- [ ] The orchestration docs (CLAUDE.md, After DONE) say: after install, a change to a long-running helper is live only once it has restarted; check it before closing the task.
