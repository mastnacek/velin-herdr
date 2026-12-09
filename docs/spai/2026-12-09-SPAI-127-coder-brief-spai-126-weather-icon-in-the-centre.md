---
type: Todo
title: "Coder brief SPAI-126: weather icon in the centre tab bar with a multi-day forecast popup"
timestamp: 2026-12-09 17:01:27
status: done
source: claude-code
tags: [agent, coder, weather]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro kodéra SPAI-126: ikona počasí v prostředním panelu karet s vyskakovacím oknem vícedenní předpovědi"
done_evidence: "350cfeb (c0f32f5), bash tools/check.sh exit 0, arch from main ok, live: met.no cache, chip, popup snapshots, reviewer Approve; ctrl-shift-y in keys.json"
---

# SPAI-127: Coder brief SPAI-126: weather icon in the centre tab bar with a multi-day forecast popup

x Coder brief SPAI-126: weather icon in the centre tab bar with a multi-day forecast popup !high @velin-herdr :agent:coder:weather:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-126
ALLOWED_PATHS: shared/weather.js (new), shared/icons/ (new icons only), mods/velin-weather/ (new mod), mods/velin-centre/main.js, mods/velin-centre/features/weather/ (new), tools/weather.test.mjs (new), README.md and AGENTS.md (structure list and one short section), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh, then ./install.sh --no-switch and herdr-app status | jq -c .errors must print []
HARD_CONSTRAINTS: code rules: a line at most 140 characters, a file at most 400 lines, no hex colours in mods (theme() names with a fallback, e.g. t.velin_warn ?? t.blocked), h_flex/v_flex from "gpui-base". Herdr pitfalls from AGENTS.md: no cx.spawn and no timer created in render (start them in init), never readTextFile(path, undefined), never child(null), no setShared on a timer. Network only to api.met.no; tests never use the network (use a small inline sample payload). No new dependencies. Comments in English, UI texts in Czech. Do not touch the user's ~/.config/herdr-app/keys.json (the orchestrator adds the shortcut). No git writes, no spai, no claude -p.

Goal (SPAI-126): port the multi-day forecast of the herdr TUI plugin pi-herdr-sidebar (read D:/01_programovani/herdr/plugins/pi-herdr-sidebar/src/slices/telemetry/yr_api.rs, weather_live.rs and src/slices/view/weather_ui.rs) into Velín for Herdr: a current-weather icon in the centre tab bar right after the Agenti tab (mods/velin-centre/main.js, TABS), and a popup with the forecast that opens when the pointer rests 400 ms on that icon, and also from the palette and a shortcut.

Steps:
1. Tests first: tools/weather.test.mjs for the pure parts of shared/weather.js, on a small inline sample of the locationforecast 2.0 compact JSON spanning three local days. Cover: grouping by LOCAL date (use JS local time, not the TUI's fixed UTC+2), min/max temperature, precipitation (sum next_1_hours amounts; use next_6_hours only for entries without next_1_hours, so the late 6-hour blocks are not double-counted), the day symbol (next_12_hours symbol of the entry nearest local noon, else next_6_hours/next_1_hours), current = latest entry not in the future, at most 10 days from today, Czech weekday, temperature text with a real minus sign and no -0°, and the symbol mapping. Run it red and keep the output.
2. shared/weather.js:
   - fetchForecast({lat, lon}): GET https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=<4 decimals>&lon=<4 decimals> with header User-Agent "velin-herdr/0.1 github.com/mastnacek/velin-herdr" via fetch (Herdr global, docs/herdr/gpui-kit.d.ts fetch); if fetch fails or answers 403, fall back to exec("curl", ["-s", "-m", "8", "-A", UA, url]) (herdr exec, docs/herdr/herdr.d.ts).
   - Cache: ${appHome()}/velin/weather-cache.json with {lat, lon, fetched_at, body}; fresh for 30 minutes; on a network error use the cached body for the same place and mark it stale; error texts as in the TUI ("yr.no nedostupné", "nečitelná odpověď yr.no", "prázdná předpověď").
   - parse(body, now) returning {updated, current: {temp, symbol, icon, wind, humidity}, days: [{date, weekday, min, max, precip, symbol, icon, today}]}.
   - Symbol mapping as the TUI's symbol_to_icon (yr_api.rs:122-169): the same emoji (day/night), but a theme colour NAME instead of RGB.
   - Place: location() from shared/settings.js; the place label from PLACES (or "Vlastní místo").
3. Icon in mods/velin-centre (put the logic in mods/velin-centre/features/weather/, keep main.js a wiring file): after the Agenti tab, a chip with the current symbol emoji and temperature (e.g. "⛅ 4°"), tooltip-free; while loading "…", on an error a dim "–". The data is read in init and refreshed by a timer from init every 5 minutes (fetching only when the cache is older than 30 minutes) and only while window()?.visible is not false. Hover: the pattern of velin-sessions (main.js:135-145, hover()) and velin-insights (main.js:40-53): after the pointer rests 400 ms open openOverlay({mod: "velin-weather", kind: "popup", props: {hover: true}}); use your own shared keys (e.g. "velin.weather.hover" set only when the hover state changes, "velin.weather.open"). A click on the chip opens the popup too.
4. New mod mods/velin-weather (place "none", overlay about 380 x 360, palette entry {"title": "Předpověď počasí", "command": "mod.open", "args": {"name": "velin-weather"}, "words": "pocasi predpoved weather yr"}): header with the place and "aktualizováno HH:MM" (stale: say so in velin_warn), then one row per day in the TUI's layout (weather_ui.rs day_row): weekday (today bold), date d.m., min … max with temperature colours from theme names, precipitation only when >= 0.2 mm with a decimal comma, the icon last. Under the days one line with the current wind and humidity. Esc closes it (as mods/velin-task does: focus its handle in init, closeOverlay(props().overlay)). Opened by hover it closes when the pointer is over neither the chip nor the popup (velin-insights' 150 ms timer and shouldClose). It reads the cache and fetches only when it is stale.
5. README.md: one short section (what it shows, data source api.met.no / MET Norway, the place comes from Nastavení, the shortcut ctrl-shift-y = mod.open velin-weather). AGENTS.md: add mods/velin-weather and shared/weather.js to the structure list.
6. Run the test (green) and the GATE. Do not take screenshots and do not call herdr-app do: the orchestrator checks it in the running Herdr.

Report: the red output of step 1, the files and what each does, the green test and GATE output, the fetch/curl choice you made and why, and what you could not verify (the live fetch and the look are checked by the orchestrator).
Commit proposal: ✨ feat(weather): current weather in the tab bar and a multi-day forecast popup (SPAI-126)

## Log
- 2026-12-09 21:17 (spai) done: 350cfeb (c0f32f5), bash tools/check.sh exit 0, arch from main ok, live: met.no cache, chip, popup snapshots, reviewer Approve; ctrl-shift-y in keys.json
