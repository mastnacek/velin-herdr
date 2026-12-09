---
type: Todo
title: "no-spawn hook: let read-only commands that quote hc run or ask for --help pass"
timestamp: 2026-12-09 10:47:35
status: done
source: claude-code
tags: [agent, coder, orchestration, bug]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "no-spawn hook: nechat projít příkazy pouze pro čtení, které citují hc nebo vyžadují --help"
done_evidence: "5fe8171 (898e21d), check.sh exit 0 on main after both merges, arch ok, red run confirmed, reviewer Approve"
---

# SPAI-069: no-spawn hook: let read-only commands that quote hc run or ask for --help pass

x no-spawn hook: let read-only commands that quote hc run or ask for --help pass @velin-herdr :agent:coder:orchestration:bug:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/no-spawn-read
ALLOWED_PATHS: agent/velin-agent.mjs (only the no-spawn hook section, around line 675-700), tools/hooks.test.mjs, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS:
- A second coder works in parallel on the agent wait call around line 402-411 of agent/velin-agent.mjs: do not touch that part.
- agent/velin-agent.mjs must not get longer (it is at its line limit).
- Every command that the existing tests deny stays denied.
- Do not change agent/bundled or the Velín repo (agent-no-spawn.sh is Velín's).
- No git write commands, no claude -p, no SPAI writes.

Context (SPAI-014; point 1 fixed in 31a860b): the hook `velin-agent hook no-spawn` (NO_SPAWN_AGENT and NO_SPAWN_HC in agent/velin-agent.mjs) gives two false denies to read-only commands:
(a) rg 'hc run' docs and grep "hc keys" file: a quote counts as a delimiter before hc, so the quoted text is taken as a command.
(b) hc run --help, hc label --help, velin-agent agent start --help (insight SPAI-100 @jaroslav): asking for help is read-only.
A false deny only; this is a guard against mistakes, not a security boundary.

Steps:
1. In tools/hooks.test.mjs add the failing cases first and keep the red output: (a) and (b) above are allowed; the existing deny cases still deny.
2. Fix it in the two regexes or their test: a quote is no longer a delimiter before hc; a matching command whose verb is followed by --help or -h is allowed.
3. Run the gate.

Report: the red test output from step 1, the diff summary, the gate output tail, anything you skipped.
Commit proposal: 🐛 fix(agent): no-spawn lets quoted hc text and --help pass (SPAI-014)

## Log
- 2026-12-09 10:59 (claude-code) Reviewer Approve; Minor F1: with quotes no longer a delimiter, bash -c "hc run x" passes (accepted trade-off per brief, guard against mistakes only).
- 2026-12-09 10:59 (spai) done: 5fe8171 (898e21d), check.sh exit 0 on main after both merges, arch ok, red run confirmed, reviewer Approve
