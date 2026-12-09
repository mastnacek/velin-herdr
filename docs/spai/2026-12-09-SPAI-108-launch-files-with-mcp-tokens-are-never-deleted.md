---
type: Todo
title: "Launch files with MCP tokens are never deleted"
timestamp: 2026-12-09 15:50:04
status: todo
source: claude-code
tags: [review, security, agent]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Spouštěcí soubory s tokeny MCP se nikdy nemažou"
---

# SPAI-108: Launch files with MCP tokens are never deleted

. Launch files with MCP tokens are never deleted !low @velin-herdr :review:security:agent:

velin-agent.mjs:216-218 writes rules, settings and mcp (with tokens) to ~/.cache/velin-herdr/launch; chmod 0o600 does nothing on Windows and the files pile up. Fix: delete them after spawnSync returns.
