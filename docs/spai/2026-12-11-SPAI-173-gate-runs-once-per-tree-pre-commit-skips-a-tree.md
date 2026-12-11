---
type: Todo
title: "Gate runs once per tree: pre-commit skips a tree that already passed, tests run in parallel"
timestamp: 2026-12-11 14:18:46
status: done
source: claude-code
tags: [gate]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Brána se spouští jednou pro každý strom: pre-commit přeskočí strom, který již prošel, testy běží paralelně"
done_evidence: "SPAI-174"
---

# SPAI-173: Gate runs once per tree: pre-commit skips a tree that already passed, tests run in parallel

x Gate runs once per tree: pre-commit skips a tree that already passed, tests run in parallel !medium @velin-herdr :gate:

Kolega insight SPAI-196 @jaroslav: tools/check.sh (over 10 minutes now) runs three times per task: the coder, the orchestrator (needed: the coder's log is never evidence) and the pre-commit hook on the same tree. Decision 2026-12-11 (automode): keep the coder's and the orchestrator's run, make the third free without skipping the hook: check.sh, when green, writes the staged tree id (git write-tree of the index it checked, plus a hash of tools/ and .githooks/) to .git/velin-gate-ok; the pre-commit hook compares and skips the rerun only on an exact match, else runs the gate as today. The stamp lives in .git (agents cannot write there through the guards; a forged stamp would still need the orchestrator's own run). Also: run the tools/*.test.mjs files in parallel (a few at a time) and measure which test takes longest (guard-probes spawns bash and python hundreds of times). Report the old and new times.

## Log
- 2026-12-11 15:12 (spai) done: SPAI-174
