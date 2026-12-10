---
type: Todo
title: "Active tab gets an accent border in the project bar and the centre tabs"
timestamp: 2026-12-10 09:42:11
status: todo
source: claude-code
tags: [ui]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Aktivní karta má zvýrazněný okraj v panelu projektu a v prostředních kartách"
---

# SPAI-137: Active tab gets an accent border in the project bar and the centre tabs

. Active tab gets an accent border in the project bar and the centre tabs @velin-herdr :ui:

User decision 2026-12-10: the active project tab (mods/velin-projects) is hard to tell apart in the light theme (only the surface fill and bold text). Mark it with a 1 px border in the theme accent colour, and do the same for the active centre tab (Chat, SPAI Kanban, Agenti in mods/velin-centre). Panel toggles and full screen stay as they are.
