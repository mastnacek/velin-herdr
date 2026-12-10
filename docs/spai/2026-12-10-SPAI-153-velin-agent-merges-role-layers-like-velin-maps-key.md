---
type: Todo
title: "velin-agent merges role layers like Velín: maps key by key"
timestamp: 2026-12-10 16:07:25
status: todo
source: claude-code
tags: [agent, roles]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "velin-agent merges role layers like Velín: maps key by key"
---

# SPAI-153: velin-agent merges role layers like Velín: maps key by key

. velin-agent merges role layers like Velín: maps key by key !medium @velin-herdr :agent:roles:

Reported by the notes-port orchestrator 2026-12-10. agent/project-layer.mjs merge() replaces a role field whole, so a project file with coder plugins {"ibm-lsp@ibm-lsp-local": true} drops the ~25 false entries of the user layer and every globally enabled plugin loads in the coder. Velín's Java (LayerFiles.merge, LayerFiles.java:108) merges maps recursively key by key and replaces lists (tools) and scalars whole. Fix: the same recursive map merge in merge() for every layer (bundled < repo < user < project), keeping the existing rule that null removes a role or field; test with a plugins map and an env map split across two layers, and that a list (tools) still replaces.

## Původní znění

velin-agent merges role layers like Velín: maps key by key
