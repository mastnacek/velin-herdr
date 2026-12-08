---
type: Todo
title: "Brief: the approval hook must not take agent/ in a path for the agent subcommand"
timestamp: 2026-12-08 07:29:37
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: schvalovací hook nesmí v cestě pro podpříkaz agenta obsahovat agent/"
done_evidence: "1af015b, tools/check.sh ok, installed hook silent on the original command"
---

# SPAI-038: Brief: the approval hook must not take agent/ in a path for the agent subcommand

x Brief: the approval hook must not take agent/ in a path for the agent subcommand @velin-herdr :agent:coder:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/hook-agent-word
ALLOWED_PATHS: agent/velin-agent.mjs, tools/hooks.test.mjs
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh exits 0 (syntax, all tools/*.test.mjs, tools/arch.test.mjs)
HARD_CONSTRAINTS: no git write commands; do not start agents; do not run install.sh; comments in English; no other files; if a pinned count in tools/arch-exceptions.txt must change, stop and report instead.

Context: follow-up of SPAI-036. VELIN_AGENT in agent/velin-agent.mjs is VELIN_PROGRAM + agent\b. In the line 'for f in agent/velin-agent.mjs agent/kolega-watch.mjs; do cmp $f x; done' the program word velin-agent.mjs is followed by a space and the path agent/kolega-watch.mjs; agent\b matches before the slash, the line is gated, the tokenizer gives up on $ and ; and the user is asked (reproduced with the installed hook on 2026-12-08).

Steps:
1. Add to tools/hooks.test.mjs, approve must pass silently: 'for f in agent/velin-agent.mjs agent/kolega-watch.mjs; do cmp $f x; done' and 'diff agent/velin-agent.mjs agent/watch-lib.mjs | head'. No-spawn must allow both. Run tools/hooks.test.mjs and keep the red output.
2. Fix: agent counts only as a whole word followed by whitespace, a quote or the end of the line (e.g. agent(?=["'\s]|$)), in VELIN_AGENT and wherever the same word follows VELIN_PROGRAM. Every existing case stays green (the ask cases with st""art and velin-""agent, the separator cases).
3. Run the gate.

Report: the red output of step 1, the diff, the gate output.
Commit proposal: 🐛 fix(agent): agent/ in a path is not the agent subcommand (approval hook, follow-up of SPAI-036)

## Log
- 2026-12-08 07:50 (spai) done: 1af015b, tools/check.sh ok, installed hook silent on the original command
