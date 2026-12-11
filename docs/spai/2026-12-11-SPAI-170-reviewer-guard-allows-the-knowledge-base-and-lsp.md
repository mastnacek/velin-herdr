---
type: Todo
title: "Reviewer guard allows the knowledge base and LSP (SPAI-169)"
timestamp: 2026-12-11 13:45:47
status: done
source: claude-code
tags: [agent, coder, security, guard]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Reviewer guard umožňuje bázi znalostí a LSP (SPAI-169)"
done_evidence: "d96fb06, check.sh exit 0, live probes"
---

# SPAI-170: Reviewer guard allows the knowledge base and LSP (SPAI-169)

x Reviewer guard allows the knowledge base and LSP (SPAI-169) @velin-herdr :agent:coder:security:guard:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-reviewer-kb (your cwd)
ALLOWED_PATHS: agent/bundled/roles/.claude/hooks/reviewer-guard.sh, new tools/guard-reviewer-kb.test.mjs, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh green (no ./install.sh, no screenshots: the orchestrator installs after the merge)
HARD_CONSTRAINTS: line at most 140 chars, JS file at most 400 lines; do not edit existing tests; never write into gate logs or fake gate output; comments in English; no git write commands; end every background shell before the final report.
Goal: read SPAI-169 (spai show SPAI-169 --project D:/01_programovani/velin-herdr --json). For CC_ROLE=reviewer allow exactly the tool names mcp__knowledge-base__kb_search, mcp__knowledge-base__kb_read_source, mcp__knowledge-base__kb_list_collections and LSP (exact string match on tool_name in decide(), no prefix or pattern); every other mcp__* and every other tool stays denied as today; Bash rules unchanged.
Steps:
1. In reviewer-guard.sh decide() add the exact allowlist; update the header comment (the 'everything else' line) and the ALLOWED text.
2. tools/guard-reviewer-kb.test.mjs (feeds the hook JSON like tools/guard-sed.test.mjs, never runs a tool): the four names allowed for reviewer; denied: mcp__knowledge-base__kb_write, mcp__knowledge-base__kb_search_x, mcp__knowledge-base-x__kb_search, mcp__knowledge-base__KB_SEARCH, MCP__knowledge-base__kb_search, lsp, mcp__serena__find_symbol, WebFetch, Write; an existing Bash allow and deny still behave as before.
3. bash tools/check.sh.
Report: the change, test output, gate last lines. Commit proposal: "🔒 feat(hooks): reviewer may use the knowledge base and LSP (SPAI-169)"

## Log
- 2026-12-11 14:19 (claude-code) Merged d96fb06. Review: F1 (ALLOWED line over 140 chars) fixed; formatting only, so no re-review (my diff and length check). F2 minor: pre-existing 228-char line, goes to SPAI-163.
- 2026-12-11 14:19 (spai) done: d96fb06, check.sh exit 0, live probes
