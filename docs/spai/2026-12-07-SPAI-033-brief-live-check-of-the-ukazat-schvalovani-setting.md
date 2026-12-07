---
type: Todo
title: "Brief: live check of the Ukázat schvalování setting in the Velín settings dialog"
timestamp: 2026-12-07 22:45:09
status: done
source: claude-code
tags: [agent, tester]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Brief: live check of the Ukázat schvalování setting in the Velín settings dialog"
done_evidence: "steps 1,2,5,6 by tester; step 3 by orchestrator on a scratchpad screenshot: PASS"
---

# SPAI-033: Brief: live check of the Ukázat schvalování setting in the Velín settings dialog

x Brief: live check of the Ukázat schvalování setting in the Velín settings dialog @velin-herdr :agent:tester:

WORKDIR: D:/01_programovani/velin-herdr (main repo; the build of commit 6b0b3fe is installed)
ALLOWED_PATHS: none (read-only); screenshots only in SCRATCH
SCRATCH: WORKDIR/.claude/tmp/spai-033
GATE: none; this is a live scenario
HARD_CONSTRAINTS: do not edit any file; do not toggle or save any setting; do not start agents; no git write commands; close only the dialog you opened.

Steps:
1. herdr-app do mod.open --name velin-settings
2. herdr-app shot SCRATCH/settings-1.png, then again SCRATCH/settings-2.png (images load lazily, the second shot counts).
3. Look at the second shot: the dialog must show a section SCHVALOVÁNÍ after ROBOT with the row Ukázat schvalování, its help text, and a toggle shown as on. Check that the text is readable and not cut, and that the row looks like the Plynulý robot row.
4. If the section is below the fold, scroll the dialog body and shoot again.
5. Close the dialog (Escape or the dialog's close button).
6. herdr-app status | jq -c .errors must print [].

Report: the shot paths, what you see in step 3 (PASS/FAIL per check), the status output.

## Původní znění

Brief: live check of the Ukázat schvalování setting in the Velín settings dialog

## Log
- 2026-12-07 22:49 (spai) done: steps 1,2,5,6 by tester; step 3 by orchestrator on a scratchpad screenshot: PASS
