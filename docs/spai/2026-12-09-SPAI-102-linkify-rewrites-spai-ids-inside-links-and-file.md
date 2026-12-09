---
type: Todo
title: "linkify rewrites SPAI ids inside links and file names"
timestamp: 2026-12-09 15:49:42
status: todo
source: claude-code
tags: [review, bug, kanban]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "linkify přepisuje SPAI ID uvnitř odkazů a názvů souborů"
---

# SPAI-102: linkify rewrites SPAI ids inside links and file names

. linkify rewrites SPAI ids inside links and file names !low @velin-herdr :review:bug:kanban:

shared/spai-text.js:20-27: [SPAI-001](https://x/SPAI-002) and docs/spai/...-SPAI-001-move.md get mangled. Fix: skip existing markdown links, require (?<![\w/-]) before the id. Test.
