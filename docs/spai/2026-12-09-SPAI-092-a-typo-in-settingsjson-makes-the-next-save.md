---
type: Todo
title: "A typo in settings.json makes the next save overwrite it with defaults"
timestamp: 2026-12-09 15:49:08
status: done
source: claude-code
tags: [review, bug, settings]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Překlep v settings.json způsobí, že jej příští uložení přepíše výchozím nastavením"
done_evidence: "ed533bb (382e7ab), bash tools/check.sh exit 0, arch from main ok, install ok, herdr status [], reviewer Approve"
---

# SPAI-092: A typo in settings.json makes the next save overwrite it with defaults

x A typo in settings.json makes the next save overwrite it with defaults @velin-herdr :review:bug:settings:

shared/settings.js:53-61 load() swallows a parse error, settings() returns DEFAULTS, the next save writes DEFAULTS+patch over the user's file. Only velin-projects calls load(). Lat/lon save on every keystroke in parallel (velin-settings/main.js:36-44), an older retry can win; empty field saves 0. Fix: refuse to save after a failed parse, load() in velin-settings init, serialise saves, ignore empty numbers.

## Log
- 2026-12-10 19:58 (claude-code) Review minor (not filed): when the read itself throws twice (file over 1 MiB, locked) save() returns false without an error line; the compare-and-swap still keeps the file. Dialog error line not checked live (needs a broken settings.json; no separate Herdr window yet).
- 2026-12-10 19:58 (spai) done: ed533bb (382e7ab), bash tools/check.sh exit 0, arch from main ok, install ok, herdr status [], reviewer Approve
