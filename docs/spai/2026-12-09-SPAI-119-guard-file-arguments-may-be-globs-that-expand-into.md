---
type: Todo
title: "Guard file arguments may be globs that expand into option-like file names"
timestamp: 2026-12-09 16:12:32
status: done
source: claude-code
tags: [review, security, guard]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Argumenty souboru guard mohou být glob výrazy, které se rozbalují do názvů souborů podobných volbám"
done_evidence: "fixed in SPAI-162, merge 0a7e779"
---

# SPAI-119: Guard file arguments may be globs that expand into option-like file names

x Guard file arguments may be globs that expand into option-like file names !low @velin-herdr :review:security:guard:

From the SPAI-080 review (minor, confidence 40). reviewer-guard and kolega-guard allow a bare * or ? in file arguments. A coder can plant a file named -e or -i on its branch; the reviewer runs in that worktree, so `sed -n 1p *` passes the guard and the shell expands it into a sed option. Same gap for the other allowed commands. Related: SPAI-086 (reviewer runs code the coder controls). Fix: reject glob metacharacters (* ? [) in file arguments, or require each path to contain a /. Test with a fixture file named -e.

## Log
- 2026-12-11 12:00 (spai) done: fixed in SPAI-162, merge 0a7e779
