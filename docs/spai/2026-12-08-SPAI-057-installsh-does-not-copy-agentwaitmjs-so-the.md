---
type: Todo
title: "install.sh does not copy agent/wait.mjs, so the installed velin-agent fails to start"
timestamp: 2026-12-08 15:01:11
status: done
source: claude-code
tags: [bug, orchestration]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "install.sh nekopíruje agent/wait.mjs, takže nainstalovaný velin-agent se nespustí"
done_evidence: "f94f64c, merge e4b4273, bash tools/check.sh exit 0, ./install.sh --no-switch exit 0, velin-agent agent list ok"
---

# SPAI-057: install.sh does not copy agent/wait.mjs, so the installed velin-agent fails to start

x install.sh does not copy agent/wait.mjs, so the installed velin-agent fails to start !high @velin-herdr :bug:orchestration:

SPAI-032 added agent/wait.mjs, imported by agent/velin-agent.mjs. install.sh (line 35) copies a fixed list of agent/*.mjs and misses it: velin-agent failed with ERR_MODULE_NOT_FOUND after ./install.sh --no-switch (2026-12-08). Stopgap: the orchestrator copied wait.mjs by hand into ~/.config/herdr-app/velin/agent/. Fix: copy agent/*.mjs (not a fixed list), and add a gate check that every relative import of agent/velin-agent.mjs is installed, so the next new module cannot break it.

## Log
- 2026-12-08 15:06 (claude-code) Coder brief (logged here, not as its own record, as for SPAI-032):
  WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-057 (branch agent/spai-057)
  ALLOWED_PATHS: install.sh, tools/install.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
  SCRATCH: WORKDIR/.claude/tmp
  GATE: bash tools/check.sh (green)
  HARD_CONSTRAINTS: no git write commands, no claude -p, no SPAI writes; do not start agents; do not run ./install.sh (it changes the live install; the orchestrator runs it); comments in English.

  Problem: install.sh (line 35) copies a fixed list of agent/*.mjs files into ~/.config/herdr-app/velin/agent/. SPAI-032 added agent/wait.mjs (imported by agent/velin-agent.mjs), the list missed it, and the installed velin-agent failed with ERR_MODULE_NOT_FOUND. The line after it runs `velin-agent.mjs templates` and only prints a hint about velinRepo when it fails, so the install still reported success.

  Steps:
  1. Reproduction test first: tools/install.test.mjs (same style as the other tools/*.test.mjs, picked up by tools/check.sh). It reads install.sh and checks that every relative import ("./x.mjs") of every agent/*.mjs file is copied by install.sh (either named, or covered by a glob agent/*.mjs). Run it on the current install.sh and keep the red output for the report.
  2. Fix install.sh: copy "$REPO"/agent/*.mjs (a glob) plus agent/control-prompt.md instead of the fixed list. Keep the chmod, the launchers and the rest unchanged.
  3. Make a failed `velin-agent.mjs templates` stop the install with a non-zero exit and print node's error (do not hide stderr), so a broken install is not reported as "Installed.". Keep the velinRepo hint in the message.
  4. Run the gate.

  Report: the red output of the reproduction test, the diff summary, the gate output tail, anything left open.
  Commit proposal: 🐛 fix(install): copy every agent module and fail when velin-agent cannot start (SPAI-057)
- 2026-12-08 15:17 (claude-code) Review Approve (reviewer-spai-057); minor F1 filed as its own task. Live: ./install.sh --no-switch exit 0, herdr-app status errors [], installed velin-agent agent list ok.
- 2026-12-08 15:17 (spai) done: f94f64c, merge e4b4273, bash tools/check.sh exit 0, ./install.sh --no-switch exit 0, velin-agent agent list ok
- 2026-12-08 15:17 (claude-code) Kolega INSIGHT (SPAI-102 @jaroslav): the red reproduction run was only the coder's claim. Orchestrator re-ran tools/install.test.mjs against install.sh of a523047 (git archive into scratch): AssertionError [ERR_ASSERTION]: install.sh does not copy: wait.mjs. Red confirmed.
