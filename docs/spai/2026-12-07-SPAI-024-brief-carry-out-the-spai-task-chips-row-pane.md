---
type: Todo
title: "Brief: carry out the SPAI task chips (row, pane header, Kanban badge)"
timestamp: 2026-12-07 19:44:11
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručný popis: proveďte úkoly SPAI pro čipy (řádek, záhlaví panelu, Kanban štítek)"
done_evidence: "bb6d552 merge of agent/task-chip (review Needs fixes then fixed: badge colour, header shrink, hidden-window timers; live: chip in row and header, Kanban badges, install errors empty)"
---

# SPAI-024: Brief: carry out the SPAI task chips (row, pane header, Kanban badge)

x Brief: carry out the SPAI task chips (row, pane header, Kanban badge) @velin-herdr :agent:coder:

Brief of the coder for the SPAI task that makes the task of an agent unmistakable: a chip in the session row, a chip in the pane header, a badge on the Kanban card. SPAI-021 (the Kanban columns) is already merged: work on top of main.
BRIEF (coder)
WORKDIR=D:/01_programovani/velin-herdr/.claude/worktrees/task-chip (branch agent/task-chip)
ALLOWED_PATHS: shared/tasks.js, mods/velin-task/main.js (only to take its status colours from shared/tasks.js), mods/velin-sessions/main.js, mods/velin-pane/main.js, mods/velin-kanban/main.js, mods/velin-kanban/features/board/view.js, tools/tasks.test.mjs, README.md (the rows of these three places). Nothing else.
SCRATCH=WORKDIR/.claude/tmp
GATE: node --check on every changed .js; node tools/tasks.test.mjs; node tools/roles.test.mjs; node tools/insights.test.mjs; node tools/spai-text.test.mjs; node tools/kanban-columns.test.mjs.
HARD_CONSTRAINTS: do NOT run ./install.sh, do not touch ~/.config/herdr-app. No git write commands, no spai write, no claude -p. You may not start, send to, label or kill any agent or terminal (no velin-agent agent start|send|stop|end, no hc run|send|keys|kill|rm|label). AGENTS.md holds: colours only from theme names with a fallback, never a hex; timers only in init or an event; texts for the person in Czech, comments in English; code for more mods goes to shared/, no second copy of a rule.
CONTEXT: an agent started with --task SPAI-NNN carries the hc labels velin.task and velin.project (terminals() gives labels["velin.task"], labels["velin.project"]); shared/tasks.js has taskOf(labels), finished(status), loadTask(id, project); mods/velin-sessions/main.js keeps a cache this.tasks (id|project -> {status, title}) refreshed every 15 s and shows a small muted line `SPAI-012 · title` (clickable, opens velin-task); mods/velin-task/main.js has the status colours (TONE: todo muted, working accent, waiting warn, done ok, cancelled dim, idea and note muted).
STEPS:
1. shared/tasks.js: move the status colour table of mods/velin-task/main.js here as taskTone(t, status) (theme names with the same fallbacks) and make velin-task import it. Add a small shared cache class TaskCache (get(id, project) -> { status, title } | { error } | undefined, refresh(list of {id, project}, cx, all) loading with loadTask, same behaviour as this.tasks of velin-sessions: one load at a time per key, a reload every 15 s by the caller) and make velin-sessions use it instead of its own code (no behaviour change there).
2. Row (mods/velin-sessions/main.js): replace the muted task line by a clickable line with a chip with the task id (border and text in taskTone of the record's status, id alone while the title loads) followed by the title in the normal text colour (t.foreground, 11px, truncated). The click still opens velin-task with stop_propagation. A finished (done or cancelled) task still shows nothing.
3. Pane header (mods/velin-pane/main.js): next to the status pill, when the terminal of the shown pane has a task label that is not finished, show the same chip and the title (truncated, flex), clickable: opens velin-task like the row does. Use the shared TaskCache, loaded in init-owned timers only (a timer every 15 s in init, plus the same one-second check of a new label as the sessions mod does). The header must stay one line and keep Zastavit and Ukončit relaci visible.
4. Kanban badge (mods/velin-kanban/main.js and features/board/view.js): the card of a task that an agent works on shows a small badge `⚙ <session name>` (the terminal name, else its tab name) in the status colour of working, under the tags; several sessions on one task show several badges. The map task id -> sessions comes from terminals(): the labels velin.task equal to the card id (case-insensitive) and velin.project naming the same folder as the board's project (compare after replacing backslashes by slashes and ignoring case and a trailing slash). Clicking a badge shows that session: run("tab.select", { id: <the agent's tab id> }) and showCentre(run, "chat") from shared/layout.js, with stop_propagation so the card is not opened. No badge for a finished card.
5. tools/tasks.test.mjs: add tests for the pure parts you add (taskTone with a fake theme object for every status and an unknown one; the folder comparison of step 4 as an exported pure function sameFolder(a, b)).
6. README.md: update the rows of the session list, the pane header and the Kanban in the style of the others.
REPORT: changed files, the gate output, what you could not check (say plainly that the look and the clicks were not tried), anything done differently and why. Do not commit; propose the commit: feat(task): the task of an agent in its row, in the pane header and on the Kanban card.
DONE when the gate passes and every step is done.

## Log
- 2026-12-07 20:10 (spai) done: bb6d552 merge of agent/task-chip (review Needs fixes then fixed: badge colour, header shrink, hidden-window timers; live: chip in row and header, Kanban badges, install errors empty)
