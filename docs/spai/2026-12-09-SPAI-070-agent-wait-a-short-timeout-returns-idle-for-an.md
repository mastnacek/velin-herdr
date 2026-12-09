---
type: Todo
title: "agent wait: a short --timeout returns idle for an agent that is already idle"
timestamp: 2026-12-09 10:52:52
status: done
source: claude-code
tags: [agent, coder, orchestration, bug]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "čekání agenta: krátký --timeout vrátí stav nečinnosti pro agenta, který je již nečinný"
done_evidence: "af508fe (54c734d), check.sh exit 0 on main after both merges, arch ok, red run confirmed, reviewer Approve"
---

# SPAI-070: agent wait: a short --timeout returns idle for an agent that is already idle

x agent wait: a short --timeout returns idle for an agent that is already idle @velin-herdr :agent:coder:orchestration:bug:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/wait-grace
ALLOWED_PATHS: agent/velin-agent.mjs (only the agent wait call of waitStep, around line 402-411), agent/wait.mjs, tools/wait.test.mjs, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS:
- A second coder works in parallel on the no-spawn hook at the end of agent/velin-agent.mjs (around line 675-700): do not touch that part.
- agent/velin-agent.mjs must not get longer (it is at its line limit).
- With the default timeout (30 min) the behaviour stays as today (grace 30 s).
- No git write commands, no claude -p, no SPAI writes.

Context (SPAI-056, review finding F1 of SPAI-032, commit 10cde7f): waitStep (agent/wait.mjs) returns idle for an agent that never starts working only after graceMs (30 s). `agent wait <name> --timeout 10000` on an agent that is already idle therefore fails with code timeout, where it should return idle.

Steps:
1. In tools/wait.test.mjs add the failing case first and keep the red output: with a 10 s timeout, an agent that stays idle and never works returns { done: { ok: true, state: "idle" } } before the timeout.
2. Fix it: the grace period is at most half the timeout, e.g. graceMs = Math.min(30000, timeout / 2), passed from agent wait to waitStep (change the existing call, no new lines in agent/velin-agent.mjs).
3. Run the gate.

Report: the red test output from step 1, the diff summary, the gate output tail, anything you skipped.
Commit proposal: 🐛 fix(agent): a short wait timeout still returns idle for an idle agent (SPAI-056)

## Log
- 2026-12-09 10:59 (spai) done: af508fe (54c734d), check.sh exit 0 on main after both merges, arch ok, red run confirmed, reviewer Approve
