---
type: Todo
title: "Weather: current icon in the centre tab bar, multi-day forecast popup on hover and ctrl-shift-y"
timestamp: 2026-12-09 17:00:43
status: done
source: claude-code
tags: [feature, weather]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Počasí: aktuální ikona v prostřední liště karet, vícedenní předpověď ve vyskakovacím okně při najetí myší a pomocí ctrl-shift-y"
done_evidence: "350cfeb (c0f32f5), bash tools/check.sh exit 0, arch from main ok, live: met.no cache, chip, popup snapshots, reviewer Approve; ctrl-shift-y in keys.json"
---

# SPAI-126: Weather: current icon in the centre tab bar, multi-day forecast popup on hover and ctrl-shift-y

x Weather: current icon in the centre tab bar, multi-day forecast popup on hover and ctrl-shift-y @velin-herdr :feature:weather:

User request 2026-12-09. Port of the forecast of pi-herdr-sidebar (D:/01_programovani/herdr/plugins/pi-herdr-sidebar: src/slices/telemetry/yr_api.rs, weather_live.rs, src/slices/view/weather_ui.rs). Data: api.met.no locationforecast 2.0 compact, identifying User-Agent required. Place: location() of shared/settings.js (the sun place), no presets. Icon with current temperature in mods/velin-centre after the Agenti tab; a 400 ms hover opens a popup with up to 10 days; shortcut ctrl-shift-y (free in the user's keys.json) toggles it.

## Log
- 2026-12-09 21:17 (spai) done: 350cfeb (c0f32f5), bash tools/check.sh exit 0, arch from main ok, live: met.no cache, chip, popup snapshots, reviewer Approve; ctrl-shift-y in keys.json
