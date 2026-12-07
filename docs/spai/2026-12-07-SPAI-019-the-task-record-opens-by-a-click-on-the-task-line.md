---
type: Todo
title: "The task record opens by a click on the task line of an agent card, not on hover"
timestamp: 2026-12-07 18:45:01
status: done
source: claude-code
tags: [agent, coder, ui]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Záznam úkolu se otevírá kliknutím na řádek úkolu na kartě agenta, nikoliv najetím myši"
done_evidence: "d6eea3c merge of agent/spai-016 (3 reviews, live: task line, popup with Markdown and chips, Kanban unchanged, install errors empty)"
---

# SPAI-019: The task record opens by a click on the task line of an agent card, not on hover

x The task record opens by a click on the task line of an agent card, not on hover @velin-herdr :agent:coder:ui:

Change in the same worktree (branch agent/spai-016), on top of the latest commit, for the person's request: the task popup must not open on hover (it opens too fast and gets in the way); it opens when the task line `SPAI-012 · title` in the agent row is clicked.
BRIEF (coder)
WORKDIR=D:/01_programovani/velin-herdr/.claude/worktrees/spai-016
ALLOWED_PATHS: mods/velin-sessions/main.js, README.md (only the sentence about the hover of the task, if there is one). Nothing else.
GATE: node --check mods/velin-sessions/main.js; node tools/tasks.test.mjs; node tools/roles.test.mjs; node tools/insights.test.mjs; node tools/spai-text.test.mjs.
HARD_CONSTRAINTS: no ./install.sh, no ~/.config/herdr-app, no git write commands, no spai write, no agents or terminals (no velin-agent agent start|send|stop|end, no hc run|send|keys|kill|rm|label). Colours from theme names only. Texts in Czech, comments in English.
STEPS:
1. In row() remove the hover of the task row: the `.when(Boolean(taskLine), (el) => el.on_hover(... this.hover(tab.id, on, cx, () => ({ mod: "velin-task", ... }))))` block. The hover of the Kolega row stays as it is.
2. Make the task line itself clickable: the div that shows `taskLine` gets an id (task-<tab.id>), cursor_pointer(), a hover that lifts the text colour to the foreground, a tooltip "Záznam úkolu" and on_click((_e, cx) => { cx.stop_propagation?.(); openOverlay({ mod: "velin-task", kind: "popup", props: { id: task.id, project: task.project } }); }). The stop_propagation is needed so that the click does not also select the tab of the row (see the fold button of the same file).
3. Nothing else changes: a click on any other part of the row still selects the session and shows the chat; the popup velin-task is unchanged.
REPORT: changed files, the gate output, what you could not check (say that the click was not tried). Do not commit; propose the commit: feat(sessions): the task record opens by a click on the task line, not on hover.
DONE when the gate passes and both steps are done.

## Log
- 2026-12-07 18:46 (spai) done: d6eea3c merge of agent/spai-016 (3 reviews, live: task line, popup with Markdown and chips, Kanban unchanged, install errors empty)
