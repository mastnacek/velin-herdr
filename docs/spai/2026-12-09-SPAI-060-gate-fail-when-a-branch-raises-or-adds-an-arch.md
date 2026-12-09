---
type: Todo
title: "Gate: fail when a branch raises or adds an arch exception compared with main"
timestamp: 2026-12-09 08:42:20
status: done
source: claude-code
tags: [agent, coder, orchestration, gate]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Brána: selhat, pokud větev vyvolá nebo přidá výjimku arch ve srovnání s main"
done_evidence: "c341b6d, merge, bash tools/check.sh exit 0, manual ratchet check exit 1 on raise"
---

# SPAI-060: Gate: fail when a branch raises or adds an arch exception compared with main

x Gate: fail when a branch raises or adds an arch exception compared with main @velin-herdr :agent:coder:orchestration:gate:

Source: role review 2026-12-08, recommendation 2. Today "exceptions may only go down" lives only in prose (CLAUDE.md, After DONE step 2); a coder can raise a limit in tools/arch-exceptions.txt and the arch check then passes on its own branch.

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/arch-ratchet (branch agent/arch-ratchet)
ALLOWED_PATHS: tools/arch.test.mjs, tools/arch-ratchet.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS: no git write commands, no claude -p, no SPAI writes; do not start agents; comments in English; tools/check.sh, .githooks and .claude stay unchanged; the existing exact-count rule of arch.test.mjs (fewer violations than the number also fails) stays as it is.

Steps:
1. Pure function in tools/arch.test.mjs, e.g. export function ratchet(baseText, currentText) -> list of violations: a line '<path> <rule>=<n>' whose n is higher than in base, or a <path> <rule> pair not present in base. A lower n, a removed line and comment changes are fine. Reuse the existing parsing of the exceptions file.
2. Reproduction test first in tools/arch-ratchet.test.mjs (same style as the other tools/*.test.mjs, run by tools/check.sh): cases raised n -> violation, new pair -> violation, lowered n -> ok, removed line -> ok, comment-only change -> ok. Run it against a ratchet() stub that returns [] and keep the red output for the report.
3. Wire it into the CLI run of tools/arch.test.mjs: base = the file at `git merge-base HEAD main` (git show <base>:tools/arch-exceptions.txt, run in the checked root). On main itself this compares the working file with HEAD, so a raise is caught before a commit too. When git, the main branch or the base file is not available, print one line saying the ratchet was skipped and do not fail. Print each violation as '<path> <rule>: <base n> -> <new n>' (or 'new').
4. Make sure `node tools/arch.test.mjs <wt> <wt>/tools/arch-exceptions.txt` run from the main repo applies the ratchet to <wt> (git -C <root>), because CLAUDE.md After DONE step 2 runs it that way.
5. Run the gate. Show a manual check in the report: raise one number in a scratch copy, the run fails with the message from step 3; lowered, it passes.

Report: red output of step 2, the diff summary, the gate output tail, the manual check of step 5, anything left open.
Commit proposal: ✨ feat(gate): arch exceptions may only go down compared with main

## Log
- 2026-12-09 08:48 (claude-code) Review Approve (reviewer-arch-ratchet), no findings. Orchestrator: red (missing export ratchet on main), check.sh exit 0, main arch check vs worktree ok, manual raise R2 4->5 failed with ratchet line, exit 1.
- 2026-12-09 08:48 (spai) done: c341b6d, merge, bash tools/check.sh exit 0, manual ratchet check exit 1 on raise
