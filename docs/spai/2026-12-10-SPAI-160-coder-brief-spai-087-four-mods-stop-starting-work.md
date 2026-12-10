---
type: Todo
title: "Coder brief SPAI-087: four mods stop starting work from render, and the gate catches it"
timestamp: 2026-12-10 21:43:20
status: done
source: claude-code
tags: [agent, coder, mods, gate]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro SPAI-087: čtyři modifikace zastavují zahájení práce z renderu a brána to zachytí"
done_evidence: "6424595 (34bd68d), bash tools/check.sh exit 0, arch from main ok, R7 red on main (4 mods) and clean on the branch, install ok, herdr status [], reviewer Approve"
---

# SPAI-160: Coder brief SPAI-087: four mods stop starting work from render, and the gate catches it

x Coder brief SPAI-087: four mods stop starting work from render, and the gate catches it @velin-herdr :agent:coder:mods:gate:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-087
ALLOWED_PATHS: mods/velin-side/main.js, mods/velin-sessions/main.js, mods/velin-pane/main.js, mods/velin-projects/main.js, tools/arch.test.mjs (listed in .claude/allow-gate by the orchestrator), tools/arch-render.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh, then ./install.sh --no-switch and herdr-app status | jq -c .errors must print []
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2; mods/velin-sessions/main.js has R1=401 and R2=13, velin-pane R2=7, velin-projects R2=1: none may grow; do not delete comments to make room). Every existing arch rule and test keeps its behaviour. Herdr pitfalls from AGENTS.md. No new dependencies. End every background shell before the final report. No git writes, no spai, no claude -p.

Problem (SPAI-087): Herdr never runs a cx.spawn (or a timer) created in a mod's render (AGENTS.md, "Záludnosti Herdru"). Four mods still do it:
- mods/velin-side/main.js:85: render calls this.readAll(cx) when the shown agent changes, so after switching agents the side panel stays stale until a watch event or the 15 s fallback.
- mods/velin-sessions/main.js:374-377: render starts readAll for a new session and a cx.spawn that resets this.reading; the reset never runs, so reading stays true and the "new session: read once" branch is dead after its first use.
- mods/velin-pane/main.js:97: the forced git read when a turn ends is started from render, so the git chip waits for the 5 s timer.
- mods/velin-projects/main.js:66: a settings change (wallpaper, opacity, place) is applied by a cx.spawn in render, so with a fixed theme it is applied only after a restart.
Event handlers inside render (on_click and similar, with their own cx) are fine and stay.

Steps:
1. Tests first in tools/arch-render.test.mjs for a new arch rule R7 in tools/arch.test.mjs ("cx.spawn or cx.timer called with render's own cx inside a render method"): run check() on fixtures with a render method that calls cx.spawn, one that calls cx.timer.after, one that calls a helper method passing render's cx which then spawns (flag it at least when the helper is in the same class and called with cx from render, or document what the rule does not see), and allowed: an on_click((_e, cx) => cx.spawn(...)) handler inside render, a spawn in init, a spawn in a timer callback. Run it red and keep the output.
2. Implement R7 in tools/arch.test.mjs (text-based like the other rules; a shortcut comment stating its limits).
3. Fix the four mods without spawning from render: render only records what changed (a field), and work starts from a timer or a watch loop created in init (velin-side: the existing init timers notice a changed shown agent; velin-sessions: a new session is read by an init timer, and reading is reset where the read ends; velin-pane: the turn-end forced read is picked up by its init timer; velin-projects: an init timer of about 1 s compares the look and calls apply()). Keep each mod's behaviour otherwise.
4. Run the new test, all tests and the GATE; R7 must report no violation in the repo after step 3 (no new arch exception).

Report: the red output of step 1, the diff summary per file, the green tests and GATE output, what R7 cannot see, and what you could not verify (the orchestrator checks the side panel, git chip and Nastavení change live).
Commit proposal: 🐛 fix(mods): no work started from render; arch rule R7 catches it (SPAI-087)

## Log
- 2026-12-10 21:51 (spai) done: 6424595 (34bd68d), bash tools/check.sh exit 0, arch from main ok, R7 red on main (4 mods) and clean on the branch, install ok, herdr status [], reviewer Approve
