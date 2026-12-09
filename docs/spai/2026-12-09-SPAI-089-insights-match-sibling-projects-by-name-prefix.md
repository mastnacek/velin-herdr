---
type: Todo
title: "Insights match sibling projects by name prefix"
timestamp: 2026-12-09 15:48:55
status: todo
source: claude-code
tags: [review, bug, insights]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Insights odpovídají sourozeneckým projektům podle prefixu názvu"
---

# SPAI-089: Insights match sibling projects by name prefix

. Insights match sibling projects by name prefix @velin-herdr :review:bug:insights:

shared/insights.js:16 regex `${m}(?![A-Za-z0-9])` lets "-" follow, so project velin also counts velin-herdr notes, and a home cwd counts all projects. Fix: (?![A-Za-z0-9-]). Test.
