---
type: Todo
title: "Brief: focus the terminal that waits for the user's approval"
timestamp: 2026-12-07 21:24:23
status: done
source: claude-code
tags: [agent, coder, ui, orchestration]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: zaměřte terminál, který čeká na schválení uživatelem"
done_evidence: "d6d9ee5, node --check OK, install check OK, status errors [], dialog row checked on a screenshot; case B not seen live"
---

# SPAI-031: Brief: focus the terminal that waits for the user's approval

x Brief: focus the terminal that waits for the user's approval @velin-herdr :agent:coder:ui:orchestration:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/focus-approval
ALLOWED_PATHS: agent/velin-agent.mjs, agent/parent-watch.mjs, agent/watch-lib.mjs, shared/settings.js, mods/velin-settings/main.js
SCRATCH: WORKDIR/.claude/tmp
GATE: node --check on every changed .mjs/.js file; the hook test of step 5 prints the ask JSON exactly as before
HARD_CONSTRAINTS: no git write commands; do not run install.sh (the orchestrator installs); do not start agents (no hc run, no velin-agent agent start); comments in English, UI text in Czech; colours only from the theme; no other files.

Goal: when Velín waits for the user's approval, Herdr shows that terminal, so the user does not have to hunt for the tab. A setting turns it off (default on).

Two moments:
A. The orchestrator's own prompt: approveHook() in agent/velin-agent.mjs answers permissionDecision ask. Right before it writes the answer, focus the orchestrator's own terminal (process.env.HC_TERMINAL_ID).
B. An agent goes blocked: agent/parent-watch.mjs pushes a BLOCKED <name> line when a child turns blocked. At that moment focus that child's terminal (t.address).

Steps:
1. Find the exact syntax of the Herdr command: herdr-app commands lists pane.focus (Focus a pane (or the pane showing a terminal)). Model the call on the existing herdr-app do terminal.keep --terminal <address> call in velin-agent.mjs. Try it once by hand on your own terminal (HC_TERMINAL_ID) and keep the output.
2. Add one small helper that runs herdr-app do pane.focus for a terminal, synchronous, windowsHide, ignoring every failure (no app running, unknown terminal): focusing is a convenience and must never break the hook or the watcher. Put it where both callers can import it (watch-lib.mjs is imported by parent-watch.mjs; check what velin-agent.mjs already imports from it before adding a new module).
3. Setting focusOnApproval: add it to DEFAULTS in shared/settings.js (true, one-line comment). The agent scripts read it from ~/.config/herdr-app/velin/settings.json the way velinRepo() in velin-agent.mjs reads that file; a missing key means true.
4. Settings dialog (mods/velin-settings/main.js): one toggle row next to the existing ones, modelled on the Plynulý robot row (row(...) + toggle(...) + save({...})). Label: Ukázat schvalování; help: Když agent nebo orchestrátor čeká na schválení, Herdr přepne na jeho terminál.
5. Hook test: echo '{"tool_input":{"command":"velin-agent agent start x --role coder"},"cwd":"D:/01_programovani/velin-herdr"}' | node agent/velin-agent.mjs hook approve. It must print the same ask JSON as before your change, and focus your terminal. With focusOnApproval false in the settings file it must not call herdr-app (restore the file afterwards exactly as it was). A command that is not gated (git status) must neither print nor focus.
6. Case B cannot be tested without starting an agent: do not start one. Read the code path and say so in the report.

Report: the diff, the output of steps 1 and 5, what is NOT VERIFIED (case B live, the dialog look).
Commit proposal: ✨ feat(agent): show the terminal that waits for the user's approval (focusOnApproval)

## Log
- 2026-12-07 22:49 (spai) done: d6d9ee5, node --check OK, install check OK, status errors [], dialog row checked on a screenshot; case B not seen live
- 2026-12-07 22:51 (claude-code) Case A confirmed live by the user on 2026-12-07: the approval prompt of the tester start switched Herdr to the orchestrator's tab. Case B (an agent that blocks) still not seen live.
