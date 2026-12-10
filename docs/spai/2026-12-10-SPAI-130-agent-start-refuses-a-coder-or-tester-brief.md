---
type: Todo
title: "agent start refuses a coder or tester brief without the required header lines"
timestamp: 2026-12-10 07:35:48
status: todo
source: claude-code
tags: [agent]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "agent start odmítá zadání pro kodéra nebo testera bez požadovaných řádků záhlaví"
---

# SPAI-130: agent start refuses a coder or tester brief without the required header lines

. agent start refuses a coder or tester brief without the required header lines !medium @velin-herdr :agent:

From kolega insight SPAI-139 @jaroslav (replace prose rules with checks). Today CLAUDE.md asks the orchestrator to put fixed constants into every brief (WORKDIR, ALLOWED_PATHS, GATE, HARD_CONSTRAINTS with the code limits 140 characters / 400 lines and "end every background shell before the final report"); nothing fails when one is forgotten.
## Plan
- [ ] agent start with --task and --role coder or tester reads the record (spai show already runs there) and refuses with code bad_brief when the body lacks WORKDIR, ALLOWED_PATHS, GATE or HARD_CONSTRAINTS, or HARD_CONSTRAINTS lacks the 140-character / 400-line limits or the background-shell line; the error names what is missing.
- [ ] Pure check function in its own module (velin-agent.mjs is at its R1 limit), with a test.
- [ ] After the merge the orchestrator deletes the matching sentences from CLAUDE.md (SPAI-136, SPAI-138).
