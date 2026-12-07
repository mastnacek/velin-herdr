---
type: Todo
title: "Brief: carry out SPAI-021, the Kanban columns that fit and collapse"
timestamp: 2026-12-07 18:55:13
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: proveďte SPAI-021, sloupce Kanban, které pasují a sbalují se"
done_evidence: "7a8f99a merge of agent/spai-021 (review Approve, live: empty columns collapse, others share the width, install errors empty)"
---

# SPAI-022: Brief: carry out SPAI-021, the Kanban columns that fit and collapse

x Brief: carry out SPAI-021, the Kanban columns that fit and collapse @velin-herdr :agent:coder:

Brief of the coder for SPAI-021: the columns of the SPAI Kanban share the width of the tab and a column without cards collapses to a narrow strip.
BRIEF (coder)
WORKDIR=D:/01_programovani/velin-herdr/.claude/worktrees/spai-021 (branch agent/spai-021)
ALLOWED_PATHS: mods/velin-kanban/features/board/view.js, mods/velin-kanban/main.js, mods/velin-kanban/model/board.js, tools/kanban-columns.test.mjs (new), README.md (only the sentence of the Kanban row about the columns, if there is one). Nothing else.
SCRATCH=WORKDIR/.claude/tmp
GATE: node --check on every changed .js; node tools/kanban-columns.test.mjs; node tools/tasks.test.mjs; node tools/roles.test.mjs; node tools/insights.test.mjs; node tools/spai-text.test.mjs.
HARD_CONSTRAINTS: do NOT run ./install.sh, do not touch ~/.config/herdr-app. No git write commands, no spai write, no claude -p. You may not start, send to, label or kill any agent or terminal (no velin-agent agent start|send|stop|end, no hc run|send|keys|kill|rm|label). AGENTS.md holds: colours only from theme names with a fallback, never a hex; timers only in init or an event; texts for the person in Czech, comments in English; pure rules in model/, main.js only wires. The Kanban stays read-only and its detail pane, filters, search and keyboard keys must work as before.
CONTEXT: columnsView() in mods/velin-kanban/features/board/view.js renders one v_flex per column with .w(COL_W).flex_none() (COL_W = 236) inside an h_flex with overflow_x_scrollbar(); columns come from columns() of model/board.js as [key, items] pairs (the flow inbox, todo, working, waiting, done, cancelled, and idea, note when they have items), titles from columnTitle(key), colours from statusColor(t, key). With the detail pane open (400 px) the board has even less room. Other mods keep small UI state in localStorage (see mods/velin-sessions/main.js: JSON.parse(localStorage.getItem("open") ?? "{}") and setItem).
STEPS:
1. model/board.js: a pure isCollapsed(key, count, overrides) -> boolean: the person's override for the column when there is one (overrides[key] === true collapsed, false expanded), else collapsed exactly when count is 0. Export it.
2. view.js: the columns share the width: a column is flex_1() with min_w(170) and max_w(COL_W + 110) instead of w(COL_W).flex_none(), so they fill a wide tab and the board scrolls only when even the minimum does not fit. A collapsed column is a strip w(44).flex_none() with the colour bar on top, the count under it and a tooltip with the full title; a click on it expands it. An expanded column gets a small chevron button in its header (a "▾" with a tooltip "Sbalit sloupec") that collapses it. Keep CHARS in step with the new width as far as it is used (check what it is for; if it only estimates the title length of a card, a smaller value is fine, say what you did).
3. main.js: this.collapsed = overrides loaded from localStorage ("collapsed", JSON, per column key) in init; a click or chevron stores true or false for that column and calls cx.notify(); pass collapsed and the toggle to columnsView. Clicking an empty (auto collapsed) column stores false (expanded); collapsing it again stores true. A column that gets its first card while auto collapsed expands by itself (no override). Do not store an override for a column the person never touched.
4. tools/kanban-columns.test.mjs: isCollapsed (empty with no override, non-empty with no override, empty with false, non-empty with true, undefined overrides). Plain node assert; model/board.js has no herdr import, so import it directly.
5. README.md: if the Kanban row names fixed columns, say that the columns share the width and an empty one collapses.
REPORT: changed files, the gate output, what you could not check (say plainly that the look and the clicks were not tried), what you did about CHARS, anything done differently and why. Do not commit; propose the commit: feat(kanban): flexible columns, empty columns collapse.
DONE when the gate passes and every step is done.

## Log
- 2026-12-07 19:30 (spai) done: 7a8f99a merge of agent/spai-021 (review Approve, live: empty columns collapse, others share the width, install errors empty)
