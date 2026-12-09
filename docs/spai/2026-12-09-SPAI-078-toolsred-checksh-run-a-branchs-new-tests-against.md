---
type: Todo
title: "tools/red-check.sh: run a branch's new tests against main to prove they fail before the fix"
timestamp: 2026-12-09 14:42:55
status: todo
source: claude-code
tags: [orchestration, test]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "tools/red-check.sh: spusťte nové testy větve proti main, abyste ověřili, že před opravou selžou"
---

# SPAI-078: tools/red-check.sh: run a branch's new tests against main to prove they fail before the fix

. tools/red-check.sh: run a branch's new tests against main to prove they fail before the fix !low @velin-herdr :orchestration:test:

Insight SPAI-124 @jaroslav: the orchestrator writes the red-run check by hand for every task; in SPAI-075 it exported only some folders of main, without package.json (type module), and the test failed for an unrelated reason, so the check proved nothing.

## Plan
- [ ] tools/red-check.sh <worktree>: export the whole main tree (git archive main) into a temp folder, copy in the tests the branch adds or changes (git diff --name-only main...HEAD -- 'tools/*.test.mjs'), run each with node, print per test "red" (fails) or "green" (passes) and the first error line.
- [ ] Exit code: 0 when every new or changed test is red on main, 1 otherwise; the temp folder is removed.
- [ ] A short test with a fake repo, and the orchestration docs (CLAUDE.md, After DONE step 2) name the script.
