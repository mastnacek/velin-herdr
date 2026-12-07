---
type: Idea
title: "A smoke suite tools/smoke.sh for the layout and the agent flow"
timestamp: 2026-12-07 17:58:54
status: idea
source: claude-code
tags: [testing, orchestration]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '?'
lang: en
title_cs: "Smoke testovací sada tools/smoke.sh pro layout a tok agenta"
---

# SPAI-010: A smoke suite tools/smoke.sh for the layout and the agent flow

? A smoke suite tools/smoke.sh for the layout and the agent flow @velin-herdr :testing:orchestration:

Three layers: static (install --no-switch, errors empty, contrast, node tests), layout (herdr-app ls and status, shot plus OCR of the tabs and the session header, panel show and hide), agent flow with real hc and haiku (DONE, BLOCKED by the trust dialog, notify none, --message, --task labels, hook matrix of tools hook-matrix, kolega INSIGHT) with a trap that removes every smoke- terminal. The orchestrator runs it; a coder and a tester must not start agents.
