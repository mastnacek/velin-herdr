---
type: Todo
title: "Brief: carry out SPAI-016, the SPAI task in the session row"
timestamp: 2026-12-07 18:11:40
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: proveďte SPAI-016, úkol SPAI v řádku sezení"
done_evidence: "d6eea3c merge of agent/spai-016 (3 reviews, live: task line, popup with Markdown and chips, Kanban unchanged, install errors empty)"
---

# SPAI-017: Brief: carry out SPAI-016, the SPAI task in the session row

x Brief: carry out SPAI-016, the SPAI task in the session row @velin-herdr :agent:coder:

Brief of the coder for SPAI-016 (the tasks slice of Velín): the row of an agent shows the task it works on, a hover popup shows the record.
BRIEF (coder)
WORKDIR=D:/01_programovani/velin-herdr/.claude/worktrees/spai-016 (branch agent/spai-016)
ALLOWED_PATHS: shared/tasks.js (new), tools/tasks.test.mjs (new), mods/velin-task/mod.json and mods/velin-task/main.js (new), mods/velin-sessions/main.js, README.md (one table row), AGENTS.md (one line of the structure list). Nothing else.
SCRATCH=WORKDIR/.claude/tmp
GATE: node --check on every changed or new .js; node tools/tasks.test.mjs; node tools/roles.test.mjs; node tools/insights.test.mjs.
HARD_CONSTRAINTS: do NOT run ./install.sh, do not touch ~/.config/herdr-app. No git write commands, no spai write, no claude -p. You may not start, send to, label or kill any agent or terminal (no velin-agent agent start|send|stop|end, no hc run|send|keys|kill|rm|label): the orchestrator installs and checks the result live. Rules of AGENTS.md hold: colours only from theme() names with a fallback for another theme (t.velin_ok ?? t.done), never a hex; the popup takes the keyboard focus (cx.focus_handle(), focus() in init, track_focus on the root) so that Esc closes it, as mods/velin-insights does; timers only in init or in an event, and only while the popup is shown; texts for the person in Czech, comments in English; code for more mods goes to shared/.
CONTEXT: an agent started with `velin-agent agent start --task SPAI-NNN [--project <repo>]` carries the hc labels velin.task and velin.project; terminals() of herdr gives them as labels["velin.task"] and labels["velin.project"] (mods/velin-sessions/main.js already reads labels["velin.role"] this way). mods/velin-insights is the model of a popup with a spai-backed list (shared/insights.js loads with exec("spai", ["show", id, "--project", p, "--json"])); data.status, data.title_cs or data.title, data.body_cs or data.body, data.log (array), data.project are the fields.
STEPS:
1. shared/tasks.js: pure functions taskOf(labels) -> { id, project } or null (the id must look like SPAI-NNN, case-insensitive, normalised to upper case); finished(status) -> true for done or cancelled; lastLog(log, n = 3) -> the last n entries; and loadTask(id, project) -> { id, status, title, project, body, log } through exec spai show --json (reject with a short Error when spai fails). Same style as shared/insights.js (herdr import on top, pure part testable by tools/tasks.test.mjs the way tools/insights.test.mjs does it).
2. mods/velin-sessions/main.js: keep a cache this.tasks keyed id|project -> { status, title } (or an error), refreshed in init by cx.timer.every every 15 s and when an agent with a new task label appears, only for the agents of the shown space and never for a kolega row. In row(): when the agent has a task that is not finished, add a second small muted line `SPAI-012 · title` (Czech title when there is one, truncated, one line) under the name; no line while the title is loading is wrong: show the id alone until it loads. Hover: the pointer resting 400 ms on such a row (the same code path as the Kolega hover of mods/velin-sessions, no second copy of the logic: generalise it) opens openOverlay({ mod: "velin-task", kind: "popup", props: { id, project } }).
3. mods/velin-task: a popup (mod.json: place none, overlay width 520 height 0.6, palette entry "Záznam úkolu sezení" like mods/velin-insights). Header: the id in the accent colour, a status chip (colour by status with theme names only: todo muted, working accent, waiting warn, done ok, cancelled dim, idea and note muted), the title, the project name. Body: the text of the record, one div per non-empty line. Below it the last three log entries, newest last, dim. It reloads every 2 s while open (cx.timer.every in init, not while checking()). With no props (the palette) it uses the task of the agent in the shown tab; with none it says "Sezení nemá úkol SPAI." Esc closes it.
4. tools/tasks.test.mjs: taskOf (label present, absent, wrong format, lower case id normalised, project missing = null project allowed), finished (done, cancelled, todo, undefined), lastLog (fewer than n, more than n, not an array). Plain node assert.
5. README.md: one table row for the popup and the task line (Czech, in the style of the other rows). AGENTS.md: one line `mods/velin-task/ ...` in the structure list.
REPORT: changed files, the output of the gate, what you could not check (say plainly that the live look and the hover were not tried), anything in the brief you did differently and why. Do not commit; propose the commit: feat(sessions): the SPAI task of an agent in its row and in a hover popup.
DONE when the gate passes and every step is done.

## Log
- 2026-12-07 18:46 (spai) done: d6eea3c merge of agent/spai-016 (3 reviews, live: task line, popup with Markdown and chips, Kanban unchanged, install errors empty)
