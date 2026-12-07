---
type: Idea
title: "Remove the dependency on the Velín repo and ~/.velin (plan steps 8 and 10)"
timestamp: 2026-12-07 17:38:18
status: idea
source: claude-code
tags: [migration, orchestration]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '?'
lang: en
title_cs: "Remove the dependency on the Velín repo and ~/.velin (plan steps 8 and 10)"
---

# SPAI-006: Remove the dependency on the Velín repo and ~/.velin (plan steps 8 and 10)

? Remove the dependency on the Velín repo and ~/.velin (plan steps 8 and 10) @velin-herdr :migration:orchestration:

When the daily work no longer needs Velín: move the user roles and prompts, the cursors and the seen file from ~/.velin to ~/.config/herdr-app/velin, drop the velinRepo override and the version folders in ~/.velin/roles. Keep both compatible until Velín is switched off.

## Původní znění

Remove the dependency on the Velín repo and ~/.velin (plan steps 8 and 10)
