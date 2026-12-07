---
type: Todo
title: "Brief: carry out SPAI-009 and SPAI-012"
timestamp: 2026-12-07 18:01:37
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: proveďte SPAI-009 a SPAI-012"
done_evidence: "brief of SPAI-009 and SPAI-012, carried out in c9c0ef4"
---

# SPAI-013: Brief: carry out SPAI-009 and SPAI-012

x Brief: carry out SPAI-009 and SPAI-012 @velin-herdr :agent:coder:

Brief of the coder for SPAI-009 (a coder must not start agents) and SPAI-012 (the role from the hc label). Two independent parts in two commits worth of change; do Part A first.
BRIEF (coder)
WORKDIR=D:/01_programovani/velin-herdr/.claude/worktrees/spai-009 (branch agent/spai-009)
ALLOWED_PATHS: Part A: agent/velin-agent.mjs. Part B: shared/roles.js, mods/velin-sessions/main.js, tools/roles.test.mjs (new). README.md only the sentence about the robot by role. Nothing else.
SCRATCH=WORKDIR/.claude/tmp
GATE: node --check agent/*.mjs and node --check mods/velin-sessions/main.js shared/roles.js; node tools/roles.test.mjs; node tools/insights.test.mjs; the hook cases of Part A run for real (piped to the hook, no agent started).
HARD_CONSTRAINTS: run velin-agent only as node WORKDIR/agent/velin-agent.mjs. Do NOT run ./install.sh, do not touch ~/.config/herdr-app. No git write commands, no spai write, no claude -p. You may not start, send to, label or kill any agent or terminal: no velin-agent agent start|send|stop|end and no hc run|send|keys|kill|rm|label (the orchestrator does the live checks; that is what Part A enforces). Comments in English, texts shown to the person in Czech.
PART A (SPAI-009): the guard agent-no-spawn of the Velín repo only knows the program `velin` (`velin agent start|send|stop|end`), so `velin-agent agent ...`, `node .../velin-agent.mjs agent ...` and `hc run|send|...` pass for a coder or tester (verified: only `velin agent start x` and `claude -p` are denied).
A1. Add a hook `hook no-spawn` to agent/velin-agent.mjs (next to `hook approve`, same dispatch): a PreToolUse hook that reads the call on stdin and, for Bash and PowerShell commands, prints a deny decision {"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"<one Czech sentence: agents do not start or drive other agents, the orchestrator does>"}} when the raw line matches: the program word velin-agent, velin-agent.mjs or velin followed within 60 characters by `agent` and one of start|send|stop|end; or `hc` followed by run|send|keys|kill|interrupt|rm|label|keep|attach|put|exec. Reading stays allowed: velin-agent agent list|read|wait, hc ls|get|read|templates. No output = allow. NO_AGENT_GUARD=1 in the environment of the hook turns it off (like the bundled guard). Comment honestly in English that it is a guard against mistakes, not a security boundary (obfuscation passes).
A2. In plan() register it for every role that is NOT the orchestrator: a PreToolUse entry matcher "Bash|PowerShell", command `node "<ME>" hook no-spawn`, next to the role's other hooks. The orchestrator must not get it.
A3. Real checks: pipe Bash call JSON to `node WORKDIR/agent/velin-agent.mjs hook no-spawn`: DENY for: velin-agent agent start x --role coder; velin-agent agent send t hi; velin-agent agent stop t; velin-agent agent end t; node D:/x/agent/velin-agent.mjs agent start x --role coder; velin agent start x; hc run --bg --name x claude; hc send t hi; hc kill x; hc label t a=b. ALLOW (no output) for: velin-agent agent list; velin-agent agent read t; velin-agent agent wait t --until idle; hc ls --json; hc get t --json; ls -la; git status; node --check agent/velin-agent.mjs. And `node WORKDIR/agent/velin-agent.mjs argv coder` and `argv tester`: the settings file named in the argv has the no-spawn hook; `argv orchestrator` has not.
PART B (SPAI-012): shared/roles.js roleOf(names, first) reads the role from the tab or pane name only.
B1. Give roleOf a third argument `label` (the value of the hc label velin.role, may be undefined): a label naming a known role (a key of ROLES, not "other") wins; else the old rule (a role word in the names, else orchestrator for the first agent, else other).
B2. In mods/velin-sessions/main.js row(): pass the label, read from terminals() (the entry of the agent's address; `labels` is an object, e.g. labels["velin.role"]). If the entries of terminals() carry no `labels` field, STOP and report that; do not invent another source.
B3. tools/roles.test.mjs (plain node assert, import roleOf from ../shared/roles.js): label tester with name tp-task = tester; label coder with name kolega-x = coder (the label wins); unknown label ignored (name rule applies); label other ignored; no label and name coder-1 = coder; first agent without label or role word = orchestrator; otherwise other. In README.md change only the sentence that says the robot follows the role named in the tab name: it follows the hc label velin.role, else the name.
REPORT: changed files, the output of every check of A3 and of the tests, anything you could not do (say it plainly if B2 stopped). Do not commit; propose the commits: feat(agent): the no-spawn guard for every role but the orchestrator; feat(sessions): the role from the hc label velin.role.
DONE when A3 shows every case as stated, both tests pass and node --check passes.

## Log
- 2026-12-07 18:08 (spai) done: brief of SPAI-009 and SPAI-012, carried out in c9c0ef4
