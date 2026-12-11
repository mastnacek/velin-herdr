---
type: Todo
title: "No hook stops agents writing SPAI through Bash"
timestamp: 2026-12-09 15:48:39
status: done
source: claude-code
tags: [review, security, guard]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Žádný hook nezastaví agenty v zápisu SPAI přes Bash"
done_evidence: "fixed in SPAI-162, merge 0a7e779"
---

# SPAI-085: No hook stops agents writing SPAI through Bash

x No hook stops agents writing SPAI through Bash @velin-herdr :review:security:guard:

CLAUDE.md says hooks stop agents writing SPAI, but only Edit of docs/spai is blocked. spai add|set|done|delete|log through Bash is allowed for coder/tester/advisor/maintainer. Fix: deny spai write subcommands in agent-no-spawn (reads like show/list stay allowed). Test.

## Log
- 2026-12-11 12:00 (spai) done: fixed in SPAI-162, merge 0a7e779
