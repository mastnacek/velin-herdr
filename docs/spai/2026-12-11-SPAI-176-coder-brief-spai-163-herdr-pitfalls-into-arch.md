---
type: Todo
title: "Coder brief SPAI-163: Herdr pitfalls into arch rules, line width for .sh hooks"
timestamp: 2026-12-11 19:39:01
status: done
source: claude-code
tags: [agent, coder, gate, arch]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro SPAI-163: Převést úskalí Herdr do pravidel architektury, šířka řádku pro .sh hooky"
done_evidence: "58b57ca, check.sh exit 0, review Approve"
---

# SPAI-176: Coder brief SPAI-163: Herdr pitfalls into arch rules, line width for .sh hooks

x Coder brief SPAI-163: Herdr pitfalls into arch rules, line width for .sh hooks @velin-herdr :agent:coder:gate:arch:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-arch-pitfalls (your cwd)
ALLOWED_PATHS: tools/arch.test.mjs (listed in .claude/allow-gate), tools/arch-exceptions.txt (new lines only for violations that exist on main today, each with the count found; existing numbers may only go down), new tools/arch-pitfalls.test.mjs, mods/ and shared/ only to fix a violation where the fix is one obvious line (otherwise add an exception)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh green (no ./install.sh, no screenshots)
HARD_CONSTRAINTS: line at most 140 chars, file at most 400 lines (tools/arch.test.mjs is 247 now: if a rule does not fit, put its detector in a new module tools/arch-<name>.mjs that arch.test.mjs imports); every new rule goes through the existing exceptions mechanism (R<n> per file, may only go down); never write into gate logs; comments in English; no git write commands; end every background shell before the final report.
Goal: read SPAI-163 and its log. Move AGENTS.md 'Zaludnosti Herdru' items that code can detect into the gate (R6 already covers h_flex/v_flex/InputState from gpui-base; R7 covers work from render). New rules, numbered after R7:
- R8: InputState.new( or EditorState.new( outside an init method of the view class (Herdr: only in init).
- R9: readTextFile( with a second argument that is the literal undefined (Herdr: never returns).
- R10: .child(null) or .child(undefined) literal.
- R11: in mods/ and shared/ an openOverlay( whose argument object literally contains kind: "popup" (popups go through popup() of shared/centre.js, SPAI-161).
- R2 (140 characters per line) also for agent/bundled/roles/.claude/hooks/*.sh and .githooks/* (existing long lines become exceptions; the scan of .sh skips nothing else).
Steps:
1. Implement the detectors (simple text/regex on code with comments and strings stripped, like R3-R6; say in a comment what each one misses).
2. tools/arch-pitfalls.test.mjs: for each rule a planted violation in a temp fixture is found (right rule, right line) and a near-miss is not (e.g. InputState.new inside init, readTextFile(p) and readTextFile(p, "utf8"), .child(x), openOverlay(popup({...})), a 140-char .sh line).
3. Run node tools/arch.test.mjs on the repo; add exceptions for what main has today (report the list) or fix one-line cases.
Report: rules, test output, the exceptions you added and why, gate last lines. Commit proposal: "✅ test(arch): Herdr pitfalls R8-R11 and line width of hooks in the gate (SPAI-163)"

## Log
- 2026-12-11 19:42 (claude-code) Automode decision 2026-12-11 on the coder's BLOCKED (ratchet rejects new R2 pairs for the hook files): shorten the five long lines instead (agent-no-spawn.sh 599, kolega-guard.sh 429, orchestrator-only-git.sh 573, reviewer-guard.sh 263, .githooks/commit-msg 8), no new exceptions, no ratchet change, no red merge. ALLOWED_PATHS extended to those five files, behaviour must stay identical.
- 2026-12-11 19:49 (claude-code) Merged 58b57ca after review Approve. Minor F1 not fixed: methods() params pattern fails on a default argument with parentheses (init(_p, cx = make())) and would flag a correct init. Hook lines ported to Velin; AGENTS.md pitfalls shortened to a pointer at the gate rules.
- 2026-12-11 19:49 (spai) done: 58b57ca, check.sh exit 0, review Approve
