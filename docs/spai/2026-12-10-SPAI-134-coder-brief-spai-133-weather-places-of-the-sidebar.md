---
type: Todo
title: "Coder brief SPAI-133: weather places of the sidebar, w cycles them in the forecast popup"
timestamp: 2026-12-10 08:14:01
status: done
source: claude-code
tags: [agent, coder, weather]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro kodéra SPAI-133: místa počasí v sidebar, w je cykluje ve vyskakovacím okně předpovědi"
done_evidence: "b1e65ff (2a0bb62), bash tools/check.sh exit 0, arch from main ok, red verified, live popup snapshots after two fix rounds, reviewer Approve"
---

# SPAI-134: Coder brief SPAI-133: weather places of the sidebar, w cycles them in the forecast popup

x Coder brief SPAI-133: weather places of the sidebar, w cycles them in the forecast popup @velin-herdr :agent:coder:weather:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-133
ALLOWED_PATHS: shared/weather.js, mods/velin-weather/main.js, mods/velin-centre/features/weather/weather.js, tools/weather-places.test.mjs (new), README.md (the weather line), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh, then ./install.sh --no-switch and herdr-app status | jq -c .errors must print []
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2); no hex colours in mods; Herdr pitfalls from AGENTS.md: no cx.spawn and no timer created in render, no setShared on a timer, never child(null). tools/weather.test.mjs is a gate file: do not edit it, put new tests in tools/weather-places.test.mjs. Network only to api.met.no, never in tests. UI texts in Czech. End every background shell before the final report. No git writes, no spai, no claude -p.

Goal (SPAI-133): the pi-herdr-sidebar TUI had 9 places and the key w to move to the next one (D:/01_programovani/herdr/plugins/pi-herdr-sidebar/src/slices/telemetry/weather_live.rs:48-110, src/slices/view/keys/mod.rs:261, src/slices/view/weather_ui.rs:31-39). The current port (SPAI-126) shows only the Nastavení place. Bring the places back.

Steps:
1. Tests first in tools/weather-places.test.mjs for new pure parts of shared/weather.js: PLACES (the 9 places in the TUI order with id, name, lat, lon from lat_x10k/lon_x10k divided by 10000: otovice Otovice u Broumova, spindleruv Špindlerův Mlýn, hradec Hradec Králové, praha Praha, plzen Plzeň, budejovice České Budějovice, brno Brno, zlin Zlín, ostrava Ostrava), placeOf(id) (unknown or missing id: Otovice u Broumova, the TUI default), nextPlace(id) (wraps from Ostrava to Otovice), and the cache lookup per place (see step 2). Run it red and keep the output.
2. shared/weather.js: the cache file keeps one entry per place id plus the chosen id, e.g. {place: "brno", entries: {brno: {lat, lon, fetched_at, body}, ...}}, so switching back to a place fetched in the last 30 minutes needs no new fetch. An old single-entry cache file (today's format) is read as empty, not as an error. load() takes a place from PLACES. Keep the 30-minute freshness and the stale fallback per place. Add chosenPlace() and choosePlace(id) that read and write the chosen id in that file.
3. mods/velin-weather: the header like the TUI's: "Počasí · [i / 9] <place name>" and a dim hint "w další místo". The key w (in the existing on_key_down next to Esc) chooses nextPlace, saves it, shows the new place at once from the cache or with "načítám…" while it fetches, and tells the chip with setShared("velin.weather.place", id) (in the key handler, not a timer).
4. mods/velin-centre/features/weather/weather.js: the chip uses chosenPlace() (read in init) and follows shared "velin.weather.place": its existing init timer, or a light check in a timer started in init, notices a changed id and reloads; it never fetches from render. Its tooltip-free look stays; add the place name to the chip only if it fits in about 12 characters (else the temperature alone).
5. The Nastavení place (shared/settings.js location()) stays for the sun theme only; the weather no longer reads it. README.md: the weather line mentions the 9 places and w.
6. Run the test (green) and the GATE.

Report: the red output of step 1, the files and what changed, the green test and GATE output, and what you could not verify (the orchestrator checks w and the chip live).
Commit proposal: ✨ feat(weather): the sidebar's 9 places, w cycles them (SPAI-133)

## Log
- 2026-12-10 09:13 (spai) done: b1e65ff (2a0bb62), bash tools/check.sh exit 0, arch from main ok, red verified, live popup snapshots after two fix rounds, reviewer Approve
