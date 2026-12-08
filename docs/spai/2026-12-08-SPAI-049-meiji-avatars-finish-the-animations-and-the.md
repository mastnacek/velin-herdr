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
