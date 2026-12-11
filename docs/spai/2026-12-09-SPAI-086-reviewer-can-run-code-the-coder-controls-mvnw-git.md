---
type: Todo
title: "Reviewer can run code the coder controls (mvnw, git diff drivers)"
timestamp: 2026-12-09 15:48:45
status: done
source: claude-code
tags: [review, security, guard]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Recenzent může spustit kód, který coder ovládá (mvnw, git diff drivery)"
done_evidence: "fixed in SPAI-162, merge 0a7e779"
---

# SPAI-086: Reviewer can run code the coder controls (mvnw, git diff drivers)

x Reviewer can run code the coder controls (mvnw, git diff drivers) @velin-herdr :review:security:guard:

reviewer-guard.sh:195 allows ./mvnw, which in <wt> is the coder's file (this is a JS repo). git diff/show/log honour .gitattributes diff drivers and textconv set via git config, which agents may change. Fix: drop the mvnw rule here, force --no-ext-diff --no-textconv on git calls, deny git config to agents.

## Log
- 2026-12-11 12:00 (spai) done: fixed in SPAI-162, merge 0a7e779
