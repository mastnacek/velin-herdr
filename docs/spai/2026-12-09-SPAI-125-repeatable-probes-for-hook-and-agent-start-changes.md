---
type: Todo
title: "Repeatable probes for hook and agent-start changes"
timestamp: 2026-12-09 16:58:16
status: todo
source: claude-code
tags: [tools, agent, hooks]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Opakovatelné sondy pro změny v hooku a startu agenta"
---

# SPAI-125: Repeatable probes for hook and agent-start changes

. Repeatable probes for hook and agent-start changes !medium @velin-herdr :tools:agent:hooks:

From kolega insight SPAI-137 @jaroslav. Twice a green gate and an approving review missed a behaviour bug that only the orchestrator's hand-written run found (SPAI-076: false denies of ordinary commands; SPAI-122: new agent tab named 4). The gate tests pure functions only.
## Plan
- [ ] tools/probe-hook.mjs <hook> <check> --role <r> <table>: feeds a hook each command of a table (one per line, expected allow or deny) and prints a result table; exit 1 on a mismatch. Works for .claude/hooks/repo-guard.mjs and the bundled role hooks.
- [ ] A table of ordinary coder and tester commands (grep with > in quotes, rg with <>, node -p with =>, python reading a file, bash tools/check.sh > .claude/tmp/x) kept in tools/, run for every hook change.
- [ ] tools/probe-start.sh: starts a Haiku tester with no message through a given velin-agent.mjs, prints its where and labels, ends it. Not part of check.sh (needs a running Herdr and costs tokens).
- [ ] CLAUDE.md after-DONE step: run them for changes to hooks or agent start and give the output to the reviewer.
