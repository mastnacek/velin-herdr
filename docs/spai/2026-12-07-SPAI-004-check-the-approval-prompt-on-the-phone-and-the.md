---
type: Todo
title: "Check the approval prompt on the phone and the refusal"
timestamp: 2026-12-07 17:37:51
status: todo
source: claude-code
tags: [user, orchestration]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Zkontrolujte schvalovací výzvu v telefonu a zamítnutí"
---

# SPAI-004: Check the approval prompt on the phone and the refusal

. Check the approval prompt on the phone and the refusal @velin-herdr :user:orchestration:

The hook `velin-agent hook approve` makes Claude Code ask in the orchestrator terminal before `velin-agent agent start|send`. The agent may not answer it, so the person must check it: (1) with Remote Control from the phone the prompt shows and Yes starts the agent, (2) No refuses and the orchestrator does not retry unchanged. Only Yes in the terminal was tested.
