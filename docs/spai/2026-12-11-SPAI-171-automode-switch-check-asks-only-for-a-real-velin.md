---
type: Todo
title: "Automode switch check asks only for a real velin-agent automode on|off"
timestamp: 2026-12-11 13:51:24
status: done
source: claude-code
tags: [agent, bug]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Kontrola přepínače automode vyžaduje pouze skutečný velin-agent automode on|off"
done_evidence: "SPAI-172"
---

# SPAI-171: Automode switch check asks only for a real velin-agent automode on|off

x Automode switch check asks only for a real velin-agent automode on|off @velin-herdr :agent:bug:

The approve hook (agent/automode.mjs early(), from SPAI-166) asks whenever one command line contains the velin program word, 'automode' and a bare on/off anywhere. In automode the user got the prompt twice on 2026-12-11 for commands that only mention it: a velin-agent agent send whose message text said 'velin-agent automode on', and a chain 'spai log ... "Automode ON ..."; ... velin-agent agent start ...'. Fix: tokenize each segment of the line; ask only when a segment runs the velin program (any spelling judge() knows) with the subcommand automode followed by on or off; a line that cannot be read and has that shape in one segment still asks. Tests: both false positives above are free, the real forms from tools/automode.test.mjs still ask.

## Log
- 2026-12-11 14:54 (spai) done: SPAI-172
