---
type: Todo
title: "Property tests for pure functions in model/ and shared/"
timestamp: 2026-12-11 10:23:54
status: done
source: claude-code
tags: [test]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Property testy pro čisté funkce v model/ a shared/"
done_evidence: "SPAI-177"
---

# SPAI-164: Property tests for pure functions in model/ and shared/

x Property tests for pure functions in model/ and shared/ !low @velin-herdr :test:

Random-input tests in plain Node (no new dependency, a small seeded generator), idea from the video of 2026-12-11. Properties: shared/centre.js centred() keeps the popup inside the window when it fits and at >= 0 always; Kanban split/linkify and statusColor never throw and return the expected type for any string; other pure model/ functions as found. Related: SPAI-112 (weak tests).

## Log
- 2026-12-11 19:52 (claude-code) Automode decision 2026-12-11: brief SPAI-177; seeded PRNG without a dependency, about 1000 cases per property, under 10 s; a real bug found by a property is reported first (BLOCKED), not fixed in the test task.
- 2026-12-11 20:01 (claude-code) Review 1 of SPAI-177: F3 found a production quirk, not fixed here: shared/format.js kilo(999500..999999) returns '1000k' instead of '1M' (display only). F6 accepted. F1, F2, F4, F5 sent back (properties too weak to fail).
- 2026-12-11 20:07 (spai) done: SPAI-177
