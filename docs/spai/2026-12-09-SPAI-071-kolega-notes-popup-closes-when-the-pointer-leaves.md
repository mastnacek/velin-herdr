---
type: Todo
title: "Kolega notes popup closes when the pointer leaves the row and the popup"
timestamp: 2026-12-09 11:11:01
status: done
source: claude-code
tags: [agent, coder, ui, kolega]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Popup v poznámkách kolegy se zavře, když ukazatel opustí řádek a popup"
done_evidence: "b9c7fc9 merged; superseded by SPAI-161 (025cd8e)"
---

# SPAI-071: Kolega notes popup closes when the pointer leaves the row and the popup

x Kolega notes popup closes when the pointer leaves the row and the popup @velin-herdr :agent:coder:ui:kolega:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/kolega-leave
ALLOWED_PATHS: mods/velin-sessions/main.js (only the hover method and the Kolega row's on_hover), mods/velin-insights/main.js, shared/insights.js (only for a pure helper), tools/insights.test.mjs, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS:
- Port Velín's rule faithfully (source of truth): Velín features/kolega/KolegaHover.java and shared/ui/HoverPopup.java (in D:/01_programovani/velin/src/main/java/cz/velin): the popup closes by itself when the pointer is away from both the Kolega row (the anchor) and the popup, checked every 150 ms (HoverPopup.away, poll).
- Keep what works today: open after 400 ms on the row, Esc closes, a click beside it closes, a click on a note opens its text, the 8 s reload (SPAI-066).
- The pointer moving from the row into the popup (or back) must not close it.
- Read AGENTS.md "Záludnosti Herdru" first: timers start in init or in an event, not in render; a mod cannot import outside its folder (shared/ code is copied in by install.sh).
- No git write commands, no claude -p, no SPAI writes, no install.sh (the orchestrator installs and checks it in Herdr).

Context (SPAI-007): today the popup (mod velin-insights, opened by velin-sessions hover() with openOverlay kind "popup") closes only with Esc or a click beside it. Herdr API you can use (docs/herdr/herdr.d.ts, docs/herdr/gpui-kit.d.ts): openOverlay returns the overlay id; closeOverlay(id); on_hover(handler(hovered, cx)) reports entry and exit; shared(key) and setShared(key, value) pass a value between mods.

Steps:
1. Put the close decision in a pure helper (e.g. in shared/insights.js: given row-hovered, popup-hovered and the time since both became false, close or not) and test it first in tools/insights.test.mjs; keep the red output.
2. Wire it: the row's hover and the popup root's hover report their state; a timer (150 ms, started in an event or init, stopped when the popup is closed) closes the overlay once the pointer has been away from both.
3. Run the gate.

Report: the red test output from step 1, the diff summary, the gate output tail, how the two mods share the hover state, anything you skipped.
Commit proposal: ✨ feat(kolega): the notes popup closes when the pointer leaves, as in Velín (SPAI-007)

## Log
- 2026-12-09 11:36 (claude-code) Merged b9c7fc9 (ae1b6c9, 5a4a398, f2a1d57). Review: F1 timer after close and F2 setShared every 150 ms (Important, verified), F3 F4 minor, F5 palette popup closing itself (Important, verified), F6 stale flag after crash: all fixed, re-review Approve. Live: palette-opened popup seen at 2 s, gone at 3 s while the user was typing in another space: inconclusive. Hover close not yet tried live.
- 2026-12-11 10:07 (claude-code) Superseded by SPAI-161 (2026-12-11): popups open centred and stay until Esc or a click beside; the pointer-leave close is gone. Closed on user decision.
- 2026-12-11 10:07 (spai) done: b9c7fc9 merged; superseded by SPAI-161 (025cd8e)
