---
type: Todo
title: "Agents page can save one role's prompt into another and drops unsaved edits"
timestamp: 2026-12-09 15:49:05
status: todo
source: claude-code
tags: [review, bug, agents]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Stránka agentů může uložit prompt jedné role do druhé a zahodí neuložené úpravy"
---

# SPAI-091: Agents page can save one role's prompt into another and drops unsaved edits

. Agents page can save one role's prompt into another and drops unsaved edits @velin-herdr :review:bug:agents:

mods/velin-agents/main.js:76-90 select() does not check this.selected after await; a late answer for role A fills the editor while B is shown, Save writes A's text into B. :93-103 every field write reloads the prompt and resets dirty, losing unsaved prompt edits. Fix: return if selected changed after each await; write() reloads roles and fill() only.
