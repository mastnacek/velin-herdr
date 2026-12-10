---
type: Todo
title: "no-shell-edit misses computed write names and other fs writers"
timestamp: 2026-12-10 15:54:58
status: todo
source: claude-code
tags: [review, hooks]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "no-shell-edit postrádá vypočtené názvy zápisů a další zapisovače do fs"
---

# SPAI-152: no-shell-edit misses computed write names and other fs writers

. no-shell-edit misses computed write names and other fs writers !low @velin-herdr :review:hooks:

From the SPAI-150 review (minor, also on main before). require('fs')['write'+'FileSync']('mods/x.js','x') matches no write name, so the inline check finds no write call and allows it; copyFileSync, renameSync, cpSync and rmSync are not write names either. A mistake guard, not a boundary: fix only if it shows up in practice (e.g. treat any inline fs call with a repo path literal as a write).
