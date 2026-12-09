---
type: Todo
title: "The no-spawn guard denies read-only commands that mention velin-herdr or quote hc run"
timestamp: 2026-12-07 18:08:41
status: done
source: claude-code
tags: [orchestration, bug]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Ochrana no-spawn zamítá příkazy pouze pro čtení, které zmiňují velin-herdr nebo citují hc run"
done_evidence: "SPAI-069 5fe8171"
---

# SPAI-014: The no-spawn guard denies read-only commands that mention velin-herdr or quote hc run

x The no-spawn guard denies read-only commands that mention velin-herdr or quote hc run !low @velin-herdr :orchestration:bug:

Review of SPAI-009, two false denies of the hook `hook no-spawn`: (1) `velin` matches inside the repo name velin-herdr, so a reviewer or tester running git -C .../velin-herdr/... grep 'agent end' is denied; require a command position before the program word. (2) text such as rg 'hc run' docs is denied because a quote counts as a leading delimiter. A false deny only, NO_AGENT_GUARD=1 is the bypass; fix (1) at least.

## Log
- 2026-12-07 22:59 (claude-code) Point (1) fixed in 31a860b (SPAI-036): velin counts only as the program word. Point (2), rg 'hc run' docs denied because a quote counts as a delimiter, stays open.
- 2026-12-08 13:57 (claude-code) Kolega insight SPAI-100 @jaroslav: the no-spawn guard also refuses read-only 'hc <cmd> --help' (coder of SPAI-053 could not run 'hc label --help' and had to rely on docs/herdr/AGENTS.md). Treat --help as read-only.
- 2026-12-09 10:59 (spai) done: SPAI-069 5fe8171
