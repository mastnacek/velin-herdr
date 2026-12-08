---
type: Todo
title: "The orchestrator does not learn that an agent started with --notify blocked finished while it is idle"
timestamp: 2026-12-08 11:51:51
status: done
source: claude-code
tags: [orchestration, bug]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Orchestrator se nedozví, že agent spuštěný s --notify blokovaným dokončením skončil, zatímco je nečinný"
done_evidence: "c9c6b1b, merge 690c74e, bash tools/check.sh exit 0, live DONE line with orchestrator idle"
---

# SPAI-050: The orchestrator does not learn that an agent started with --notify blocked finished while it is idle

x The orchestrator does not learn that an agent started with --notify blocked finished while it is idle @velin-herdr :orchestration:bug:

Kolega insight SPAI-091 @jaroslav. Since SPAI-035, agents the orchestrator waits on run with --notify blocked: no DONE line. When the orchestrator ends its turn while a coder or reviewer still runs, nothing wakes it; the user has to ask "Is it finished?" (twice on 2026-12-08). The old DONE lines (SPAI-086 @jaroslav) arrived late and cost a turn each.
Goal: wake an idle orchestrator once per agent finish, but skip the notice when the orchestrator already read that agent after it finished.
## Plan
- [ ] Find where velin-agent / the hc watcher decides to send DONE (velin.notify label)
- [ ] Send DONE for notify=blocked only when no agent read/wait of that agent happened after the finish
- [ ] Verify live in Herdr: orchestrator idle, coder finishes, exactly one DONE line

## Log
- 2026-12-08 19:23 (claude-code) Coder brief (logged here, not as its own record, as for SPAI-032):
  WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-050 (branch agent/spai-050)
  ALLOWED_PATHS: agent/watch-lib.mjs, agent/parent-watch.mjs, agent/velin-agent.mjs, tools/notify.test.mjs, tools/arch-exceptions.txt (only to lower a limit)
  SCRATCH: WORKDIR/.claude/tmp
  GATE: bash tools/check.sh (green)
  HARD_CONSTRAINTS: no git write commands, no claude -p, no SPAI writes; do not start agents and do not run ./install.sh (the orchestrator runs the live check); comments in English; DONE/BLOCKED line format and the --notify parent|none behaviour unchanged.

  Problem: agents the orchestrator waits on run with --notify blocked, and agent/watch-lib.mjs note() then never returns "done". When the orchestrator ends its turn while such an agent still runs, nothing wakes it after the agent finishes. Goal: with --notify blocked, a finished turn still gives one DONE line, but only when the orchestrator has not already taken the result itself (agent wait or agent read of that agent after the finish).

  Steps:
  1. Reproduction test first in tools/notify.test.mjs: change the expectation for note("blocked", "working", "idle"|"done") to "done" (the old line asserts null). Run it on the current code and keep the red output for the report.
  2. watch-lib.mjs note(): return "done" for mode blocked too. Add a pure helper there, e.g. seenAfter(seenMs, finishedMs) or similar, used by parent-watch to drop a queued DONE.
  3. velin-agent.mjs: `agent wait` (when it returns) and `agent read` write a marker with the time, one file per agent address, under CACHE/seen/<address> (e.g. a JSON {at: Date.now()}). Use the CACHE of watch-lib.mjs so writer and reader agree (velin-agent.mjs has its own CACHE that ignores XDG_CACHE_HOME: import the one from watch-lib.mjs instead).
  4. parent-watch.mjs: for a child with mode blocked, a DONE line remembers its finish time; just before the lines are sent to the parent, drop that child's DONE if its marker is newer than the finish. BLOCKED lines are never dropped. Mode parent keeps today's behaviour (no marker check).
  5. Tests in tools/notify.test.mjs for the helper: marker after finish -> drop; marker before finish or missing -> keep.
  6. Lower tools/arch-exceptions.txt limits only if a file got shorter. Run the gate.

  Report: the red output of step 1, the diff summary, the gate output tail, anything left open.
  Commit proposal: 🐛 fix(agent): tell an idle orchestrator when a --notify blocked agent finishes (SPAI-050)
- 2026-12-08 19:40 (claude-code) Review Approve (reviewer-spai-050); F1+F2 minor filed as their own task. Orchestrator red check on main: AssertionError blocked working->idle. Merged 690c74e, ./install.sh --no-switch exit 0, status errors []. Old parent-watch of t44 stopped so the new code runs. Live check pending.
- 2026-12-08 19:40 (claude-code) Live: orchestrator idle, tester-spai-050 (haiku, --notify blocked) finished; exactly one line DONE tester-spai-050: LIVE-OK arrived. Drop path (read after finish) checked only by the turns of this session: no stray DONE for coder/reviewer waited on with agent wait.
- 2026-12-08 19:40 (spai) done: c9c6b1b, merge 690c74e, bash tools/check.sh exit 0, live DONE line with orchestrator idle
- 2026-12-08 19:41 (claude-code) Correction: the drop path (agent wait/read after the finish suppresses DONE) was NOT checked live. The coder and reviewer of this task ran under the old watcher, so their missing DONE lines prove nothing. Open in SPAI-059.
