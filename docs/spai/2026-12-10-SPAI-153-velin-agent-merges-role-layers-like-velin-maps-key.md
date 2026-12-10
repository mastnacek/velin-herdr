---
type: Todo
title: "velin-agent merges role layers like Velín: maps key by key"
timestamp: 2026-12-10 16:07:25
status: done
source: claude-code
tags: [agent, roles]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "velin-agent merges role layers like Velín: maps key by key"
done_evidence: "8a06c3a (4e27697), bash tools/check.sh exit 0, arch from main ok, red verified on main, reviewer Approve"
---

# SPAI-153: velin-agent merges role layers like Velín: maps key by key

x velin-agent merges role layers like Velín: maps key by key !medium @velin-herdr :agent:roles:

Reported by the notes-port orchestrator 2026-12-10. agent/project-layer.mjs merge() replaces a role field whole, so a project file with coder plugins {"ibm-lsp@ibm-lsp-local": true} drops the ~25 false entries of the user layer and every globally enabled plugin loads in the coder. Velín's Java (LayerFiles.merge, LayerFiles.java:108) merges maps recursively key by key and replaces lists (tools) and scalars whole. Fix: the same recursive map merge in merge() for every layer (bundled < repo < user < project), keeping the existing rule that null removes a role or field; test with a plugins map and an env map split across two layers, and that a list (tools) still replaces.

## Původní znění

velin-agent merges role layers like Velín: maps key by key

## Log
- 2026-12-10 16:15 (claude-code) Review minors (not filed): a null inside a nested map whose base layer has no such map is kept, not removed (deep() returns over as is); untouched roles are now shared by reference with the lower layer, safe today (the only in-place edit is on the user file object).
- 2026-12-10 16:15 (spai) done: 8a06c3a (4e27697), bash tools/check.sh exit 0, arch from main ok, red verified on main, reviewer Approve
