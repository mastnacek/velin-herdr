---
type: Todo
title: "install.test.mjs import check passes vacuously with the agent/*.mjs glob"
timestamp: 2026-12-08 15:17:05
status: todo
source: claude-code
tags: [orchestration, test]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Import install.test.mjs projde prázdně s globem agent/*.mjs"
---

# SPAI-058: install.test.mjs import check passes vacuously with the agent/*.mjs glob

. install.test.mjs import check passes vacuously with the agent/*.mjs glob !low @velin-herdr :orchestration:test:

Review finding F1 of SPAI-057 (commit f94f64c): once install.sh copies agent/*.mjs, the import-coverage check in tools/install.test.mjs can never fail, and an import from a subfolder (./sub/x.mjs) would not be copied by the glob yet pass. No such import exists today. Fix: also assert that no agent/*.mjs imports a relative path containing a slash.
