---
type: Todo
title: "reviewer-guard allows the knowledge base and LSP for reviewers"
timestamp: 2026-12-11 12:50:53
status: done
source: claude-code
tags: [security, guard, review]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "reviewer-guard umožňuje bázi znalostí a LSP pro recenzenty"
done_evidence: "d96fb06 (SPAI-170); Velin port after its tests"
---

# SPAI-169: reviewer-guard allows the knowledge base and LSP for reviewers

x reviewer-guard allows the knowledge base and LSP for reviewers !medium @velin-herdr :security:guard:review:

Request from the notes-port orchestrator on the user's word (2026-12-11, insight SPAI-190 @jaroslav): the notes-port reviewer needs the knowledge base and ibm-lsp for context; the notes-port roles file already grants them, but agent/bundled/roles/.claude/hooks/reviewer-guard.sh denies mcp__* and LSP, so the reviewer's first kb_search was refused.
Change: for CC_ROLE=reviewer allow exactly the tools mcp__knowledge-base__kb_search, mcp__knowledge-base__kb_read_source, mcp__knowledge-base__kb_list_collections and LSP (all read-only); every other mcp__* stays denied. Update the header comment and the ALLOWED text. Tests for allow and deny (also a look-alike name such as mcp__knowledge-base__kb_write or mcp__knowledge-base-x__kb_search).
Affects reviewers in every project; port to Velin like SPAI-162.

## Log
- 2026-12-11 13:46 (claude-code) Automode ON 2026-12-11: brief SPAI-170 written and started without prior user approval (automode rule).
- 2026-12-11 14:19 (spai) done: d96fb06 (SPAI-170); Velin port after its tests
