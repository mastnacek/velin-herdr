---
type: Todo
title: "Brief: code checks for Velín's rules (VSA, file and line length, theme colours) with a pre-commit hook"
timestamp: 2026-12-07 23:01:28
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Brief: code checks for Velín's rules (VSA, file and line length, theme colours) with a pre-commit hook"
done_evidence: "6abff0c, tools/check.sh exit 0, arch: ok, pre-commit blocks a hex probe (exit 1)"
---

# SPAI-037: Brief: code checks for Velín's rules (VSA, file and line length, theme colours) with a pre-commit hook

x Brief: code checks for Velín's rules (VSA, file and line length, theme colours) with a pre-commit hook @velin-herdr :agent:coder:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/arch-checks
ALLOWED_PATHS: tools/arch.test.mjs (new), tools/arch-exceptions.txt (new), tools/check.sh (new), .githooks/pre-commit (new)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh exits 0; node tools/arch.test.mjs exits 0
HARD_CONSTRAINTS: no git write commands and no git config (the orchestrator enables the hook); do not change any source file to make a rule pass (existing violations go to the exceptions file); do not run install.sh; do not start agents; comments in English; no other files.

Context: Velín checks its architecture on every build (D:/01_programovani/velin/src/test/java/cz/velin/ArchitectureTest.java, exceptions in static-exceptions.txt / slice-exceptions.txt). Port the idea to this repo, in the style of the other tools/*.test.mjs (plain node, node:assert, no dependencies). Read AGENTS.md (Struktura, Pravidla, Záludnosti) first.

Scope: the .js and .mjs files under mods/, shared/, agent/ (not agent/bundled/) and tools/.

Rules (each violation is one line '<path>:<line>: <rule>: <what>'):
R1 length: a file has at most 400 lines.
R2 width: a line has at most 140 characters.
R3 slice: a file in mods/<mod>/features/<slice>/ imports nothing from another slice (a relative import that resolves into mods/<mod>/features/<other>/). Its own slice, the mod's model/, shared/ and the Herdr modules are fine.
R4 pure model: a file in a model/ folder (mods/*/model/, mods/*/features/*/model/) imports none of herdr, gpui-kit, gpui-base.
R5 colours: no hex colour literal (#rgb, #rrggbb, #rrggbbaa) in mods/ or shared/ code; comments do not count (strip them first, as ArchitectureTest.strip does).
R6 gpui-base: h_flex, v_flex, TextView, Input, InputState, Editor, EditorState are imported from gpui-base, never from gpui-kit.

Steps:
1. Write tools/arch.test.mjs with the six rules. It prints every violation and fails when any is not excused.
2. tools/arch-exceptions.txt: one excuse per line '<path> <rule>  # reason', blank lines and # comments allowed. Run the test, then add every violation found today, with a true reason (e.g. sheets.js is generated sprite data; PALETTE in velin-agents/model/form.js is Velín's RoleForm palette, the user picks a colour by value). Where the reason is just that the file is old and long, write 'existing, to split later'. A stale excuse (a line that excuses nothing any more) fails the test too, so the list only shrinks.
3. Prove each rule fires: for R1..R6 create a small bad file in SCRATCH-free way (a temporary file inside the scanned tree, removed afterwards) or give the scanner a root parameter so a fixture folder in SCRATCH can be checked. Keep the red output of each rule in the report. Leave no fixture behind in the tree.
4. tools/check.sh (bash, set -euo pipefail): node --check on every agent/*.mjs and tools/*.mjs, then every tools/*.test.mjs; prints one line per step and exits non-zero on the first failure.
5. .githooks/pre-commit (bash): runs tools/check.sh from the repo root (git rev-parse --show-toplevel), so a commit with a violation stops. Executable bit in the file mode is set by the orchestrator.

Report: the violations found today and the excuses you wrote, the red output per rule from step 3, the green output of the gate, anything NOT VERIFIED.
Commit proposal: ✅ test(arch): Velín's code rules as a test and a pre-commit hook (VSA, length, width, colours)

## Původní znění

Brief: code checks for Velín's rules (VSA, file and line length, theme colours) with a pre-commit hook

## Log
- 2026-12-08 07:24 (spai) done: 6abff0c, tools/check.sh exit 0, arch: ok, pre-commit blocks a hex probe (exit 1)
