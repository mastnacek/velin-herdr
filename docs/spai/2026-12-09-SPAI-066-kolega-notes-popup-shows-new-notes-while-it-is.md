---
type: Todo
title: "Kolega notes popup shows new notes while it is open"
timestamp: 2026-12-09 10:11:00
status: done
source: claude-code
tags: [agent, coder, ui, kolega]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Popup s poznámkami kolegy zobrazuje nové poznámky, i když je otevřený"
done_evidence: "add2321, user check"
---

# SPAI-066: Kolega notes popup shows new notes while it is open

x Kolega notes popup shows new notes while it is open @velin-herdr :agent:coder:ui:kolega:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/insights-refresh
ALLOWED_PATHS: mods/velin-insights/main.js, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS:
- Change only mods/velin-insights/main.js. Do not change shared/insights.js or the badge in mods/velin-sessions.
- Start the timer in init (a timer created in render does not run, see AGENTS.md).
- No git write commands, no claude -p, no SPAI writes, no install.sh (the orchestrator installs and checks it in Herdr).

Context: the popup (mods/velin-insights/main.js) loads the notes once in init. A note the Kolega writes while the popup is open appears only after the popup is closed and opened again. The badge on the Kolega's row already reloads every 8 s (mods/velin-sessions/main.js line 95, refreshInsights).

Steps:
1. In init, after the first load, add cx.timer.every(8000, ...) that reloads loadNotes(project) and loadSeen(project) with cx.spawn, like the first load.
2. Call cx.notify() only when the list changed (compare id, status and timestamp of every note). Keep this.openId, this.body and this.showDone as they are. If the open note is gone from the list, clear openId.
3. A failed reload keeps the current list and shows no error.
4. Run the gate. No unit test is needed: the change is a timer in a view; say so in the report.

Report: the diff summary, the gate output tail, anything you skipped.
Commit proposal: ✨ feat(insights): the Kolega popup shows new notes while it is open

## Log
- 2026-12-09 10:35 (claude-code) Reviewer Approve; Minor F1 logged as its own task. Live popup check pending.
- 2026-12-11 10:07 (claude-code) User accepted the live behaviour 2026-12-11.
- 2026-12-11 10:07 (spai) done: add2321, user check
