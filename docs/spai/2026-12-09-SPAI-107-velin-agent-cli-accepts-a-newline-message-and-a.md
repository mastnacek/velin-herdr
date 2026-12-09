---
type: Todo
title: "velin-agent CLI accepts a newline message and a non-numeric timeout"
timestamp: 2026-12-09 15:50:01
status: todo
source: claude-code
tags: [review, bug, agent]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "velin-agent CLI přijímá zprávu s novým řádkem a nečíselný timeout"
---

# SPAI-107: velin-agent CLI accepts a newline message and a non-numeric timeout

. velin-agent CLI accepts a newline message and a non-numeric timeout !low @velin-herdr :review:bug:agent:

velin-agent.mjs:392,398 send and --message do not reject \n (splits into two prompts outside the repo hook). :402 --timeout NaN never times out. Fix: reject \n, validate the number.
