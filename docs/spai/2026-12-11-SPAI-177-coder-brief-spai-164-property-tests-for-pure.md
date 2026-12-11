---
type: Todo
title: "Coder brief SPAI-164: property tests for pure functions in model/ and shared/"
timestamp: 2026-12-11 19:51:24
status: done
source: claude-code
tags: [agent, coder, test]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro SPAI-164: property testy pro čisté funkce v model/ a shared/"
done_evidence: "check.sh exit 0, mutation proof, review 1 findings fixed"
---

# SPAI-177: Coder brief SPAI-164: property tests for pure functions in model/ and shared/

x Coder brief SPAI-164: property tests for pure functions in model/ and shared/ @velin-herdr :agent:coder:test:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-property-tests (your cwd)
ALLOWED_PATHS: new tools/property.test.mjs and new tools/property-gen.mjs (a small seeded generator), tools/arch-exceptions.txt (only to lower a limit); production code only if a property finds a real bug: then stop and report it first (BLOCKED with the failing input), do not fix it in this task
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh green (no ./install.sh, no screenshots); the new test must stay under 10 s (the gate runs tests in parallel, the slowest sets the time)
HARD_CONSTRAINTS: no new dependency (plain Node, a seeded PRNG such as mulberry32 with a fixed seed and an env override PROPERTY_SEED, so a failure prints its seed and input and is reproducible); line at most 140 chars, file at most 400 lines; tests import the modules directly (pure functions only, no herdr imports); never write into gate logs; comments in English; no git write commands; end every background shell before the final report.
Goal: read SPAI-164 (idea from Lauren Tan's video, 2026-12-11). Random inputs against rules that must always hold. Properties (about 1000 cases each):
1. shared/centre.js centred(spec, vp): width/height resolved (share <= 1 times the viewport, else px); at.x and at.y >= 0 always; when the popup fits, it lies fully inside the viewport and is centred within 1 px.
2. shared/spai-text.js split and linkify: never throw for any string (unicode, SPAI ids, brackets, URLs, empty); linkify leaves the visible text unchanged (joining the text of its parts gives the input back, if that is its contract: read the code first and state the contract you test).
3. mods/velin-kanban/model/board.js: column(status) is always one of FLOW, SIDE or OTHER; wrap(text, width, max) never throws, returns at most max lines, no line longer than width unless a single word is longer (state what the code really promises); matches/columns never throw on random items with random filters; every item ends up in exactly one column.
4. mods/velin-kanban/model/root.js ancestors and projectName: never throw for random paths (Windows and POSIX forms, trailing slashes); ancestors ends at the root and is strictly shorter at each step.
5. Any other pure model/ function you find with a clear contract (list which ones you covered and which you skipped and why).
Report: properties, cases, seed, time of the test, any property that failed (with seed and input), gate last lines. Commit proposal: "✅ test(model): property tests for pure functions (SPAI-164)"

## Log
- 2026-12-11 20:07 (claude-code) Merged after fixes of F1, F2, F4, F5 (mutation proof: identity linkify and file-ignoring nextSettings fail); tests only, so no re-review. 12 properties x 1000 cases, ~70 ms.
- 2026-12-11 20:07 (spai) done: check.sh exit 0, mutation proof, review 1 findings fixed
