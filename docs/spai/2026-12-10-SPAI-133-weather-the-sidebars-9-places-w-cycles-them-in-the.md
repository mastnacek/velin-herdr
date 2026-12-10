---
type: Todo
title: "Weather: the sidebar's 9 places, w cycles them in the popup"
timestamp: 2026-12-10 08:12:54
status: done
source: claude-code
tags: [feature, weather]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Počasí: 9 míst v sidebar, w je cykluje ve vyskakovacím okně"
done_evidence: "b1e65ff (2a0bb62), bash tools/check.sh exit 0, arch from main ok, red verified, live popup snapshots after two fix rounds, reviewer Approve"
---

# SPAI-133: Weather: the sidebar's 9 places, w cycles them in the popup

x Weather: the sidebar's 9 places, w cycles them in the popup @velin-herdr :feature:weather:

User request 2026-12-10. The pi-herdr-sidebar TUI had 9 places (weather_live.rs:48-103) and the key w to move to the next one; SPAI-126 shipped only the Nastavení place. Bring back the 9 places and w, remember the choice, and show the chosen place in the tab-bar chip.

## Log
- 2026-12-10 09:13 (spai) done: b1e65ff (2a0bb62), bash tools/check.sh exit 0, arch from main ok, red verified, live popup snapshots after two fix rounds, reviewer Approve
