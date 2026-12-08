---
type: Todo
title: "agent wait returns idle before a freshly started agent's first turn begins"
timestamp: 2026-12-07 21:25:35
status: done
source: claude-code
tags: [bug, orchestration]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "agent wait vrací idle předtím, než začne první tah čerstvě spuštěného agenta"
done_evidence: "10cde7f, merge 99b3e11, bash tools/check.sh exit 0, live wait 31 s idle + fresh reviewer turn"
---

# SPAI-032: agent wait returns idle before a freshly started agent's first turn begins

x agent wait returns idle before a freshly started agent's first turn begins !medium @velin-herdr :bug:orchestration:

agent/velin-agent.mjs (agent wait) sleeps a fixed 1.5 s, then takes idle as the end of the turn. A freshly started agent has not begun its first turn by then, so wait returns at once and agent read is empty (seen twice on 2026-12-07 with reviewer-spai-003; home note SPAI-083 @jaroslav). Fix: return idle/done only after working was seen once since the call, with a cap (about 30 s) for an agent that is already idle. Workaround: hc wait <address>.

## Log
- 2026-12-08 14:49 (claude-code) Coder brief (not a separate record: spai add flagged it as a duplicate of SPAI-032, --force declined):
  WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-032 (branch agent/spai-032)
  ALLOWED_PATHS: agent/velin-agent.mjs, agent/wait.mjs (new), tools/wait.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
  SCRATCH: WORKDIR/.claude/tmp
  GATE: bash tools/check.sh (green)
  HARD_CONSTRAINTS: no git write commands, no claude -p, no SPAI writes; do not start agents; comments in English; keep the JSON reply shape of `agent wait` ({ok, state} / Fail codes approval, ended, timeout) unchanged.

  Problem: `agent wait <name>` (agent/velin-agent.mjs, cmd === "wait", about line 400) sleeps a fixed 1.5 s and then returns as soon as the state is idle or done. A freshly started agent, or one that just got a message, has not begun its turn yet, so wait returns at once and `agent read` is empty.

  Steps:
  1. Put the decision in a new pure module agent/wait.mjs, e.g. `export function waitStep({ until, state, live, sawWorking, elapsedMs, graceMs })` returning one of: { done: {ok, state} }, { fail: [message, code] } or { next: true }. Rules for --until idle: blocked = fail approval (as now); idle/done count as the end of the turn only after working was seen once since the call, OR after graceMs (default 30000) passed without ever seeing working (agent already idle and nothing will start). --until approval and --until ended keep today's behaviour. Not live: as today.
  2. Reproduction test first: tools/wait.test.mjs (same style as the other tools/*.test.mjs, picked up by tools/check.sh) with a case "idle at 2 s, working never seen yet, elapsedMs < grace -> next". Run it against a waitStep that copies today's logic and keep the red output for the report. Then cases: working then idle -> done; idle past grace -> done; blocked -> fail approval; not live with until ended -> done ended; not live otherwise -> fail ended; until approval.
  3. Wire `wait` in velin-agent.mjs to call waitStep in its loop, tracking sawWorking and elapsed; drop the fixed 1.5 s sleep. Poll every 1 s (was 2 s) so a short turn is less likely to be missed. Keep the --timeout handling.
  4. If velin-agent.mjs got shorter, lower its R1 line in tools/arch-exceptions.txt to the new count.
  5. Run the gate.

  Report: the red output of the reproduction test, the diff summary, the gate output tail, anything left open.
  Commit proposal: 🐛 fix(agent): wait for the turn to start before agent wait returns idle (SPAI-032)
- 2026-12-08 15:00 (claude-code) Review Approve (reviewer-spai-032). F1 (short --timeout vs 30 s grace) filed as its own task; F2 (turn shorter than the 1 s poll is caught only by the grace) accepted. Live: wait on an idle agent returned after 31 s; wait on the fresh reviewer returned after its turn ended.
- 2026-12-08 15:00 (spai) done: 10cde7f, merge 99b3e11, bash tools/check.sh exit 0, live wait 31 s idle + fresh reviewer turn
