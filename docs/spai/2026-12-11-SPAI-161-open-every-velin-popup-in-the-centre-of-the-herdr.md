---
type: Todo
title: "Open every Velin popup in the centre of the Herdr window"
timestamp: 2026-12-11 08:19:53
status: done
source: claude-code
tags: [agent, coder, mods]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Otevřít každé vyskakovací okno Velin na středu okna Herdr"
done_evidence: "025cd8e, check.sh exit 0, install ok, status errors []"
---

# SPAI-161: Open every Velin popup in the centre of the Herdr window

x Open every Velin popup in the centre of the Herdr window @velin-herdr :agent:coder:mods:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-centre (your cwd)
ALLOWED_PATHS: shared/ (new file for the helper), mods/velin-centre/, mods/velin-sessions/, mods/velin-pane/, mods/velin-weather/, mods/velin-insights/, shared/insights.js, tools/insights.test.mjs (only to drop or adapt cases of code you remove), a new tools/<name>.test.mjs, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh green; ./install.sh --no-switch; herdr-app status | jq -c .errors prints []
HARD_CONSTRAINTS: line at most 140 chars, file at most 400 lines (arch R1, R2); no hex colours in mods; no work started from render (arch R7); comments in English, UI texts in Czech; no git write commands; end every background shell before the final report.

Goal (user decision 2026-12-11): every popup the Velin mods open (openOverlay kind "popup") appears in the centre of the Herdr window, not at the pointer. Dialogs (velin-confirm, velin-settings) are already centred; leave them.

Verified by the orchestrator in the running Herdr: the gpui global `globalThis.window.viewport_size()` returns the window size in px ({width:1920,height:1032}), and openOverlay({kind:"popup", width:w, height:h, at:{x:(W-w)/2, y:(H-h)/2}}) opens the popup centred. Note: the mods import `window` from "herdr", which shadows the gpui global, so use `globalThis.window`. See docs/herdr/gpui-kit.d.ts (Window.viewport_size) and docs/herdr/herdr.d.ts (OverlaySpec.at, width/height: px or a share of the window up to 1).

Steps:
1. Add a pure helper in shared/ (e.g. shared/centre.js) that takes an overlay spec with width and height (px, or a share <= 1 of the window) and the viewport size, and returns the spec with kind "popup", resolved width/height and a centred `at` (clamped to >= 0). Keep the viewport read in one small wrapper so the pure part is testable. Add a node test in a new tools/<name>.test.mjs (px, share, viewport smaller than the popup).
2. Use it at every popup call site: mods/velin-centre/features/weather/weather.js (both, hover and click), mods/velin-pane/main.js (velin-task), mods/velin-sessions/main.js (hover() popup at ~146, velin-history ~201, velin-task ~288, "+" menu ~390). Give each call the size its mod.json "overlay" declares (velin-weather 380x420, velin-task 520x0.6, velin-history 640x0.7, velin-insights 520x0.6, "+" menu 300x450), since `at` needs it. Grep mods/ and shared/ for any other kind:"popup" and cover it too.
3. Hover popups (weather chip, Kolega insights on a session row) must no longer close when the pointer leaves the row/chip and the popup: once open they stay until Esc or a click beside them (Herdr closes popups on both). Remove the away-close polling in mods/velin-weather/main.js and mods/velin-insights/main.js and what only served it (shouldClose in shared/insights.js and its test cases, the velin.weather.hover / velin.hover.row shared flags if nothing else reads them). Keep the guard that stops a second popup opening while one is open (velin.hover.open / the weather OPEN flag) and make sure it is cleared when the popup closes by Esc or click beside (use the mod's close(cx) if needed). Opening still happens after the pointer rests on the row/chip as today.
4. Run the gate, install, and take two screenshots (herdr-app shot "$TEMP/claude/centre.png", twice) with the weather popup opened from the palette (herdr-app do mod.open --name velin-weather opens it as a dialog, so instead state in the report which popups you could not open from the CLI).

Report: files changed, the helper's signature, test output, gate output, status errors, which popups you verified on screen and which not.
Commit proposal: "✨ feat(mods): popups open in the centre of the window, hover popups stay until Esc"

## Log
- 2026-12-11 08:52 (claude-code) Reviewer approved 10932b2 (no findings >= 80). Minor: mods/velin-sessions/main.js:304 has two chained .when statements on one line with trailing whitespace (pre-existing). Not checked on screen by the orchestrator: hover popups (weather chip, Kolega row) cannot be opened from the CLI; the user checks them.
- 2026-12-11 08:52 (spai) done: 025cd8e, check.sh exit 0, install ok, status errors []
- 2026-12-11 08:54 (claude-code) User confirmed on screen 2026-12-11: weather popup opens centred.
