---
type: Todo
title: "Avatar work files tracked in git (13 MB)"
timestamp: 2026-12-09 15:50:28
status: todo
source: claude-code
tags: [review, repo]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Pracovní soubory avatarů sledované v git (13 MB)"
---

# SPAI-115: Avatar work files tracked in git (13 MB)

. Avatar work files tracked in git (13 MB) !low @velin-herdr :review:repo:

avatars/*/wip/** (GIFs, previews, attempts) are 13 MB of the 19 MB avatars/; sheets also duplicated in mods/velin-sessions/features/avatar/sheets. Fix: git rm -r --cached avatars/*/wip, ignore avatars/**/wip/, git gc. History keeps the blobs unless rewritten.
