---
type: Todo
title: "Brief: agent start --notify blocked, BLOCKED lines and focus without DONE lines"
timestamp: 2026-12-08 07:56:20
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: spuštění agenta --notify zablokováno, zablokované řádky a zaměření bez hotových řádků"
done_evidence: "b834f37, tools/check.sh ok, install OK, status errors []"
---

# SPAI-039: Brief: agent start --notify blocked, BLOCKED lines and focus without DONE lines

x Brief: agent start --notify blocked, BLOCKED lines and focus without DONE lines @velin-herdr :agent:coder:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/notify-blocked
ALLOWED_PATHS: agent/velin-agent.mjs, agent/parent-watch.mjs, agent/watch-lib.mjs, agent/control-prompt.md, tools/notify.test.mjs (new), tools/arch-exceptions.txt (only the R1 count of agent/velin-agent.mjs, see constraints)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh exits 0
HARD_CONSTRAINTS: no git write commands; do not start agents (no velin-agent agent start, no hc run); do not run install.sh; comments in English, texts typed to the parent stay as they are; no other files. agent/velin-agent.mjs is over the 400-line limit: change it by as few lines as possible; you may raise its pinned R1 count in tools/arch-exceptions.txt by exactly the lines you add (say so in the report), nothing else in that file.

Context (SPAI-035): parent-watch.mjs types 'DONE <name>: ...' into the orchestrator after every finished turn of a child. The orchestrator waits for and reads its agents itself (hc wait, agent read), so each DONE line arrives late and costs a whole turn that only says nothing is new (about ten turns on 2026-12-07/08). --notify none is no answer: it also drops the BLOCKED line and the focus of the waiting terminal (focusTerminal runs only inside the c.notify branch, SPAI-031), and it passes --no-notify to hc.

Wanted: a third mode --notify blocked. The child still gets BLOCKED lines and focusTerminal; DONE lines are skipped. hc's own '<hc>NAME exited ...</hc>' notice stays (do not pass --no-notify for blocked). parent (the default) and none behave exactly as today.

Steps:
1. Put the decision in one small pure function in agent/watch-lib.mjs, e.g. note(mode, prev, state) returning 'done', 'blocked' or null, used by parent-watch.mjs. Write tools/notify.test.mjs for it first (style of the other tools/*.test.mjs): parent gives done and blocked, blocked gives only blocked, none gives nothing; the transitions as parent-watch treats them today (working -> idle|done is a finished turn, any -> blocked from a non-blocked state). Keep its red output.
2. velin-agent.mjs agent start: accept --notify parent|blocked|none (refuse anything else with code bad_args), store the mode as the hc label velin.notify=<mode> for blocked, keep --no-notify for none.
3. parent-watch.mjs: read the mode of a child once, when it first sees it (hc get, as notifies() does today: the label velin.notify, else notify false means none, else parent), and use the function from step 1. Focus stays tied to the BLOCKED line.
4. Update the usage line in the header of velin-agent.mjs and in agent/control-prompt.md: --notify parent|blocked|none, one line on what blocked does.
5. Run the gate.

Report: the red output of step 1, the diff, the gate output, NOT VERIFIED (a live child with --notify blocked cannot be started by you).
Commit proposal: ✨ feat(agent): --notify blocked, BLOCKED lines and focus without DONE lines (SPAI-035)

## Log
- 2026-12-08 08:01 (spai) done: b834f37, tools/check.sh ok, install OK, status errors []
