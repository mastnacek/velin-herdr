---
type: Todo
title: "repo-guard gate-files: match gate paths case-insensitively on Windows"
timestamp: 2026-12-09 09:08:05
status: done
source: claude-code
tags: [hooks, gate]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "repo-guard gate-files: porovnávat cesty brány (gate paths) na Windows bez ohledu na velikost písmen"
done_evidence: "SPAI-064 c463233"
---

# SPAI-062: repo-guard gate-files: match gate paths case-insensitively on Windows

x repo-guard gate-files: match gate paths case-insensitively on Windows !low @velin-herdr :hooks:gate:

Review finding F1 of SPAI-061 (commit 67dbaed): the gate path match in .claude/hooks/repo-guard.mjs is case-sensitive, the Windows filesystem is not. A coder Edit on Tools/check.sh or .Claude/settings.json passes. Fix: lowercase rel for the gated tests, keep the original for the allow-list lookup and the message; add the case to tools/repo-guard.test.mjs.

## Log
- 2026-12-09 09:57 (spai) done: SPAI-064 c463233
