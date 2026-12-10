---
type: Todo
title: "Kanban finds no project root for a Windows cwd in a subfolder"
timestamp: 2026-12-09 15:48:52
status: done
source: claude-code
tags: [review, bug, kanban, windows]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Kanban nenalézá kořen projektu pro Windows cwd v podsložce"
done_evidence: "2510253 (b3d0359), bash tools/check.sh exit 0, arch from main ok, install ok, herdr status [], reviewer Approve"
---

# SPAI-088: Kanban finds no project root for a Windows cwd in a subfolder

x Kanban finds no project root for a Windows cwd in a subfolder @velin-herdr :review:bug:kanban:windows:

mods/velin-kanban/features/board/loader.js:79 walks up with lastIndexOf("/"), :55 splits the name on "/"; Windows cwd uses backslashes (D:\01_programovani\velin-herdr\mods cuts to ...\mod, walk stops). Fix: normalise to "/" first as sameFolder in shared/tasks.js does. Test.

## Log
- 2026-12-10 21:36 (claude-code) Review minor (not filed): a UNC path walks to // and / (one harmless extra probe). Not checked live from a subfolder terminal.
- 2026-12-10 21:36 (spai) done: 2510253 (b3d0359), bash tools/check.sh exit 0, arch from main ok, install ok, herdr status [], reviewer Approve
