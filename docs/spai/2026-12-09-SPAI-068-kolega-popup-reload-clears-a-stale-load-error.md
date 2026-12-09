---
type: Todo
title: "Kolega popup reload clears a stale load error"
timestamp: 2026-12-09 10:41:03
status: done
source: claude-code
tags: [agent, coder, ui, kolega]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Kolega, znovunačtení popupu vymaže chybu zastaralého načtení"
done_evidence: "a merge of 24b28de, check.sh exit 0, arch ok, reviewer Approve"
---

# SPAI-068: Kolega popup reload clears a stale load error

x Kolega popup reload clears a stale load error @velin-herdr :agent:coder:ui:kolega:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/insights-error
ALLOWED_PATHS: mods/velin-insights/main.js, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS:
- Change only the timer reload in init of mods/velin-insights/main.js (added in fe4435e).
- A failed reload still keeps the current list and the current error text.
- No git write commands, no claude -p, no SPAI writes, no install.sh.

Context (SPAI-067, review finding F1 of SPAI-066): when the first load fails, this.error is set and notes = []. A later timer reload that succeeds shows the notes, but the old error text stays above them.

Steps:
1. In the timer reload, after a successful load set this.error = "" and count a change of this.error in `changed`, so the view redraws.
2. Run the gate. No unit test is needed: it is one assignment in a view timer; say so in the report.

Report: the diff summary, the gate output tail, anything you skipped.
Commit proposal: 🐛 fix(insights): a successful reload clears the old load error (SPAI-067)

## Log
- 2026-12-09 10:44 (spai) done: a merge of 24b28de, check.sh exit 0, arch ok, reviewer Approve
