---
type: Todo
title: "Reviewer and kolega sed rule allows -e and -i (writes files, runs commands)"
timestamp: 2026-12-09 15:48:14
status: todo
source: claude-code
tags: [review, security, guard]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Reviewer a kolega sed rule povoluje -e a -i (zapisuje soubory, spouští příkazy)"
---

# SPAI-080: Reviewer and kolega sed rule allows -e and -i (writes files, runs commands)

. Reviewer and kolega sed rule allows -e and -i (writes files, runs commands) !high @velin-herdr :review:security:guard:

reviewer-guard.sh:167 chk_sed and kolega-guard.sh chk_sed check only args[0..1]. `sed -n 1p -e '1e touch x' f` and `sed -n 1p -i f` are allowed; GNU sed `e` runs a shell. Fix: after `-n <Np>` allow only non-option arguments (and the path check for kolega). Add hook tests with both cases.
