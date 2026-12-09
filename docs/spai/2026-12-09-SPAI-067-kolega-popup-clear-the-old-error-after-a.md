---
type: Todo
title: "Kolega popup: clear the old error after a successful reload"
timestamp: 2026-12-09 10:35:22
status: done
source: claude-code
tags: [ui, kolega]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Kolega popup: vymazat starou chybu po úspěšném znovunačtení"
done_evidence: "SPAI-068 24b28de"
---

# SPAI-067: Kolega popup: clear the old error after a successful reload

x Kolega popup: clear the old error after a successful reload !low @velin-herdr :ui:kolega:

Review finding F1 of SPAI-066 (fe4435e): mods/velin-insights/main.js timer reload never clears this.error. If the first load fails, the error text stays above the notes after a later reload succeeds. Fix: set this.error = "" on a successful reload and count an error change in 'changed'.

## Log
- 2026-12-09 10:44 (spai) done: SPAI-068 24b28de
