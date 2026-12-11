---
type: Todo
title: "Live checks of an unmerged branch run in a separate Herdr window"
timestamp: 2026-12-10 09:42:04
status: todo
source: claude-code
tags: [tools, install]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Živé kontroly nepropojené větve běží v samostatném okně Herdr"
---

# SPAI-136: Live checks of an unmerged branch run in a separate Herdr window

. Live checks of an unmerged branch run in a separate Herdr window !medium @velin-herdr :tools:install:

From kolega insight SPAI-143 @jaroslav. For SPAI-122, 126 and 133 the orchestrator installed unmerged branches into the user's ~/.config/herdr-app and opened popups over the project the user was working in. Herdr reads HERDR_APP_HOME as its config folder, and herdr-app shot/status/do talk to the window of that folder (docs/herdr/AGENTS.md:76, herdr.d.ts:21).
## Plan
- [ ] Verify by hand that a second herdr-app with HERDR_APP_HOME=<scratch> runs beside the user's window, and what it shares (core terminals, keys).
- [ ] install.sh --home <dir>: installs mods, layout, themes and agent into that folder instead of ~/.config/herdr-app, never touching the user home (a test checks the user home is unchanged).
- [ ] tools/probe-window.sh <worktree>: installs the branch into a scratch home, starts herdr-app with it, waits for the first frame, prints its status errors, and closes it on exit; shots via HERDR_APP_HOME.
- [ ] CLAUDE.md after-DONE step: live checks of a branch use it; the user's app gets only merged code.

## Log
- 2026-12-11 13:34 (claude-code) Raised by Kolega insight SPAI-193 @jaroslav (2026-12-11): coders no longer install from worktrees, so this is the way to preview an unmerged branch.
