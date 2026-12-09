---
type: Todo
title: "Agent tab naming retry is untested and can delay a start by 20 s"
timestamp: 2026-12-09 16:57:13
status: todo
source: claude-code
tags: [review, agent]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Opakování pojmenování karty agenta není otestováno a může zpozdit start o 20 s"
---

# SPAI-124: Agent tab naming retry is untested and can delay a start by 20 s

. Agent tab naming retry is untested and can delay a start by 20 s !low @velin-herdr :review:agent:

From the SPAI-122 review (minor, confidence 80). agent/place.mjs nameTab retries tab.rename 40 x 500 ms; only the no-label case is tested. If the rename keeps failing, the agent start reply waits about 20 s. Fix: fewer tries, inject the spawn function and test the loop. Also still unverified live: a start while the window shows another project.
