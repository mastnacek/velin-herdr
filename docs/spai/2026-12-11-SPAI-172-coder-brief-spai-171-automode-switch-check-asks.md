---
type: Todo
title: "Coder brief SPAI-171: automode switch check asks only for a real velin-agent automode on|off"
timestamp: 2026-12-11 14:18:01
status: done
source: claude-code
tags: [agent, coder, bug]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro kodéra SPAI-171: kontrola přepínače automode vyžaduje pouze skutečný automode on|off pro velin-agent"
done_evidence: "merge of d2eceff, check.sh exit 0, arch ok, probes 17/17"
---

# SPAI-172: Coder brief SPAI-171: automode switch check asks only for a real velin-agent automode on|off

x Coder brief SPAI-171: automode switch check asks only for a real velin-agent automode on|off @velin-herdr :agent:coder:bug:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-automode-ask (your cwd)
ALLOWED_PATHS: agent/automode.mjs, tools/automode.test.mjs (your own file from SPAI-166 is on main now: it is a gate file, the orchestrator lists it in .claude/allow-gate), new tools/automode-switch.test.mjs, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh green (no ./install.sh, no screenshots)
HARD_CONSTRAINTS: line at most 140 chars, file at most 400 lines; agent/velin-agent.mjs must not change; never write into gate logs or fake gate output; comments in English; no git write commands; end every background shell before the final report.
Goal: read SPAI-171. agent/automode.mjs line 37 SWITCH asks when the line merely contains the velin word, 'automode' and a bare on/off anywhere. Replace it: split the line into segments (; && || | & newline), tokenize each like judge() in velin-agent.mjs; ask only when a segment's program is the velin program (velin, velin-agent, .mjs/.cmd, node <path>/velin-agent.mjs, after env/VAR= wrappers) and the next words are automode and on or off (options like --project may stand between or after). A segment that cannot be read with certainty (substitution, variable as a word) and that contains the velin word together with automode and on/off in that segment still asks. Text inside a quoted argument of another command (a message of agent send, a spai log text, an echo) never asks.
Tests (new file): free: velin-agent agent send x "please run velin-agent automode on"; spai log SPAI-1 "Automode ON"; velin-agent agent start c --message "x" (with automode text in an earlier segment: spai log SPAI-1 "Automode ON for velin-herdr"; velin-agent agent start c); echo automode on. Ask: every switch form already in tools/automode.test.mjs, velin-agent automode on --project D:/x, cd D:/x && velin-agent automode off, X=automode; velin-agent $X on. Commit proposal: "🐛 fix(agent): automode switch check asks only for a real switch (SPAI-171)"

## Log
- 2026-12-11 14:54 (claude-code) Merged after review 2 Approve (d2eceff). Minor F4 not fixed: on/off through stdin (xargs) is not seen (text guard, SPAI-182).
- 2026-12-11 14:54 (spai) done: merge of d2eceff, check.sh exit 0, arch ok, probes 17/17
