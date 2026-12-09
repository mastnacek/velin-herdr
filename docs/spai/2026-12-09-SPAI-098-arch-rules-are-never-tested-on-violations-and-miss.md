---
type: Todo
title: "Arch rules are never tested on violations and miss re-exports and short hex"
timestamp: 2026-12-09 15:49:30
status: todo
source: claude-code
tags: [review, gate]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Arch pravidla nejsou nikdy testována na porušení a přehlížejí re-exporty a krátké hexadecimální hodnoty"
---

# SPAI-098: Arch rules are never tested on violations and miss re-exports and short hex

. Arch rules are never tested on violations and miss re-exports and short hex @velin-herdr :review:gate:

tools/arch.test.mjs:55-61,91: no fixture test of check(); missed export {x} from "../b", export * from "gpui-kit" in model/, import * as k from "gpui-kit", "#abcd", model/ importing ../features. Fix: arch-rules test with one violating fixture per rule, regex for import|export ... from, 4-digit hex, model->features rule.
