---
type: Todo
title: "Meiji avatars: finish the animations and the remaining figures"
timestamp: 2026-12-08 11:40:15
status: todo
source: claude-code
tags: [ui, avatar]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Avataři Meiji: dokončit animace a zbývající postavy"
---

# SPAI-049: Meiji avatars: finish the animations and the remaining figures

. Meiji avatars: finish the animations and the remaining figures @velin-herdr :ui:avatar:

Open work on the Meiji avatar set (station master SPAI-042/046, carpenter SPAI-045/048, all merged). Lessons: avatars/meiji/LESSONS.md; sources: avatars/meiji/source/; previews and GIFs: avatars/meiji/wip/.
## Plan
- [ ] Work shown while the agent works: the avatar plays 'event' only for the first 2 s of a turn, then 'think' or 'read' (mods/velin-sessions/features/avatar/model/sequence.js), so the figures look quiet. Put the main work into think/read: carpenter planing (with the mallet now and then) in think, measuring and the ink line in read; station master watch, glances, flag and passing steam in think, the timetable with spectacles in read. Decide with the user first.
- [ ] The potter for the tester: sheet approved (source/potter-sheet.jpg), parts sheet generated (source/potter-parts.jpg), not yet looked at; then key poses, rig and all 14 states.
- [ ] The remaining figures: reviewer (calligraphy teacher), advisor (temple priest), kolega (fire lookout), other (Meiji postman).
- [ ] Small: the carpenter's error cloud sits beside the head; tools/avatars.test.mjs does not pin the station master's sheet.

## Log
- 2026-12-08 11:44 (claude-code) Maintainer figure agreed with the user (2026-12-08): an itinerant knife sharpener, a former sword polisher (togishi) left without work by the 1876 sword ban (haitorei). Older, wiry, calm; dark grey work kimono with a dark blue apron (to differ from the grey-brown potter), a cloth over the hair; low bench with whetstones (toishi), a water bucket, a bundle of blades. States: event/think sharpening strokes with water splashes; read sighting along the edge against the light; think thumb on the edge; blocked holding the blade up; done slicing a sheet of paper; error a chipped blade under a cloud; sleep dozing over the bucket; ride with a whetstone crate on the rack.
- 2026-12-08 11:46 (claude-code) Activity-driven animations agreed with the user (2026-12-08): while working, the avatar shows WHAT the agent does, not just that it works. Data: the tool hook file ~/.cache/velin-herdr/tool/<terminal>.json (last tool and input; the side panel already sorts tools, READ_TOOLS, commandOf). Plan: (1) pure model/activity.js maps tool + command to an activity, unit-tested with sample commands; (2) sequence.js plays the activity's sequence while working, a figure without it falls back to think/read (robots unchanged); (3) per role a map. Station master (orchestrator), from today's frequent tasks: spai add|log -> writes in the station ledger with a brush (ledger); spai set -> stamps the ledger with a hanko (stamp); velin-agent agent start -> whistle and green flag, a train departs (dispatch); agent send / hc send -> hands over a telegram or rings the bell (telegram); hc wait / agent wait -> pocket watch, looks down the track (watch); agent read / git diff / Read -> reads a telegram or the timetable with spectacles (read); check.sh / *.test.mjs -> wheel-tapper with a hammer (inspect); git merge -> throws the points lever (points); git commit|push -> punches a ticket and sends it off (ticket); install.sh -> raises the semaphore (signal); herdr-app shot / Read *.png -> binoculars (binoculars); Edit|Write *.md -> chalk on the platform blackboard (chalk); approval -> red flag and whistle (exists); ready -> sweeps the platform or sits on the bench. Carpenter (coder): edit -> planing, tests -> mallet, read -> square. Potter (tester): tests -> tapping bowls, gate -> firing the kiln. (4) New parts from Antigravity for the station master: ledger and brush, hanko, telegram, bell, points lever, wheel-tapper hammer, semaphore, binoculars, blackboard.
