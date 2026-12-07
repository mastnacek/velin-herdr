---
type: Note
title: "The approval hook (velin-agent hook approve) is a guard against an agent that forgets to ask, not a security boundary"
timestamp: 2026-12-07 17:58:57
status: note
source: claude-code
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '-'
lang: en
title_cs: "Schvalovací hook (velin-agent hook approve) je pojistka proti agentovi, který se zapomene zeptat, nikoliv bezpečnostní hranice"
---

# SPAI-011: The approval hook (velin-agent hook approve) is a guard against an agent that forgets to ask, not a security boundary

- The approval hook (velin-agent hook approve) is a guard against an agent that forgets to ask, not a security boundary @velin-herdr

It reads the line with a small tokenizer and asks for everything it cannot read; a line that hides the command behind a shell variable, eval or a script file passes unasked (the comment above GATED says so). Three reviews found and fixed the quoting holes of SPAI-002. A stronger gate would be a Claude Code permission rule (deny plus ask) instead of a hook.
