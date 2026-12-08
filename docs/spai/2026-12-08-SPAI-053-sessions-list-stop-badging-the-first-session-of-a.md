---
type: Todo
title: "Sessions list: stop badging the first session of a project as orchestrator by fallback"
timestamp: 2026-12-08 13:42:27
status: done
source: claude-code
tags: [agent, coder, ui, bug]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Seznam sezení: přestaňte označovat první sezení projektu jako orchestrator pomocí fallbacku"
done_evidence: "766f78b (30d5110), check.sh ok, install ok, errors [], live hc label ok, review Approve"
---

# SPAI-053: Sessions list: stop badging the first session of a project as orchestrator by fallback

x Sessions list: stop badging the first session of a project as orchestrator by fallback @velin-herdr :agent:coder:ui:bug:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-roles (your worktree; never touch the main checkout)
ALLOWED_PATHS: shared/roles.js, mods/velin-sessions/main.js, tools/roles.test.mjs, agent/velin-agent.mjs (only the launch path)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (must pass); ./install.sh --no-switch; herdr-app status | jq -c .errors must be []
HARD_CONSTRAINTS: no git write commands, no claude -p, no SPAI writes; no hex colours in mods; follow AGENTS.md (VSA, 400 lines, 140 chars).

Problem (kolega insight SPAI-098 @jaroslav): roleOf in shared/roles.js:20 falls back to "orchestrator" for the first agent tab of a project (first = tab.id === firstAgentTab in mods/velin-sessions/main.js:379). A plain claude session without the role prompt and approval hook then wears the orchestrator badge, and the user believes the role is active.

Goal: the orchestrator badge appears only when the session really is the orchestrator: the hc label velin.role=orchestrator, or the tab/pane name names the role (existing name rule). Everything else falls back to "other".

Steps:
1. Reproduction first: change tools/roles.test.mjs so roleOf(["main"], true) expects "other" (and the toString case too). Run bash tools/check.sh and keep the red output.
2. Remove the first-session fallback from roleOf; drop the now-unused first parameter from roleOf, row() and the firstAgentTab computation in mods/velin-sessions/main.js if nothing else needs them. Update the roleOf doc comment.
3. Check how a real orchestrator is started (agent/velin-agent.mjs launch <role>, the Herdr commands it writes at line ~572). If launch can set the hc label velin.role=<role> on its own terminal (see docs/herdr/AGENTS.md and agent start at line ~366 for how labels are set), do so, so a launched orchestrator keeps its badge. If it cannot, do not invent a mechanism: report it.
4. Run the GATE.

Report: the red and green test output, the diff summary, what step 3 found (label set or not, and why), the gate output.
Commit proposal: 🐛 fix(sessions): badge a session orchestrator only when its label or name says so

## Log
- 2026-12-08 13:56 (spai) done: 766f78b (30d5110), check.sh ok, install ok, errors [], live hc label ok, review Approve
