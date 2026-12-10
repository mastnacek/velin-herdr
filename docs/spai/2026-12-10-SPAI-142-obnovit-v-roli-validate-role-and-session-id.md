---
type: Todo
title: "Obnovit v roli: validate role and session id, recheck before typing"
timestamp: 2026-12-10 13:27:39
status: todo
source: claude-code
tags: [review, agent, security]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Obnovit v roli: validovat roli a session id, znovu zkontrolovat před psaním"
---

# SPAI-142: Obnovit v roli: validate role and session id, recheck before typing

. Obnovit v roli: validate role and session id, recheck before typing !low @velin-herdr :review:agent:security:

From the SPAI-139 review (minors). agent/restore.mjs: restoreAgent should throw bad_args unless role matches the role ID pattern and session_id matches /^[\w-]+$/ (a newline would paste a second line; cmd quoting has no escaping); re-read the terminal right before hc send to shrink the check-then-type window. mods/velin-sessions/main.js:11 lost the doc comment about the robot options (Nastavení Velínu) to stay under R1: move it to features/avatar. Still unverified live: the button in the session list and a real reboot.
