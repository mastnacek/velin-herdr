---
type: Todo
title: "Check that the agent-no-spawn guard applies to coders and testers in velin-agent"
timestamp: 2026-12-07 17:58:50
status: done
source: claude-code
tags: [orchestration, bug]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zkontrolujte, zda se ochrana agent-no-spawn vztahuje na kodéry a testery v velin-agent"
done_evidence: "c9c0ef4 merge of agent/spai-009; live: a tester ran agent list and was denied agent start by the hook, no terminal created"
---

# SPAI-009: Check that the agent-no-spawn guard applies to coders and testers in velin-agent

x Check that the agent-no-spawn guard applies to coders and testers in velin-agent !medium @velin-herdr :orchestration:bug:

Velín forbids an agent of a role to start agents (hook agent-no-spawn, tool Agent disallowed): only the orchestrator starts agents and runs live scenarios. In SPAI-002 the coder started test terminals itself (my brief asked for it), so the guard may not apply here. Check which hooks and disallowed tools velin-agent really gives to a coder, tester and reviewer (argv of `velin-agent argv coder`), and fix it so a coder cannot run `velin-agent agent start|send`. Live scenarios with agents belong to the orchestrator.

## Log
- 2026-12-07 18:08 (spai) done: c9c0ef4 merge of agent/spai-009; live: a tester ran agent list and was denied agent start by the hook, no terminal created
