---
type: Todo
title: "Mod caches grow without pruning"
timestamp: 2026-12-09 15:49:39
status: todo
source: claude-code
tags: [review, perf, mods]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Mod cache roste bez promazávání"
---

# SPAI-101: Mod caches grow without pruning

. Mod caches grow without pruning !low @velin-herdr :review:perf:mods:

SessionReader.bySession, GitReader.state, Sessions.status/raw/hook/rawHook, TaskCache.map and the insights memo keep entries for gone terminals. Fix: prune keys missing from agents(), as avatar.keep does.
