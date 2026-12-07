---
type: Todo
title: "Brief: carry out SPAI-016 follow-up, the task popup as Markdown with SPAI colours"
timestamp: 2026-12-07 18:20:55
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: proveďte follow-up SPAI-016, vyskakovací okno úkolu jako Markdown s barvami SPAI"
done_evidence: "d6eea3c merge of agent/spai-016 (3 reviews, live: task line, popup with Markdown and chips, Kanban unchanged, install errors empty)"
---

# SPAI-018: Brief: carry out SPAI-016 follow-up, the task popup as Markdown with SPAI colours

x Brief: carry out SPAI-016 follow-up, the task popup as Markdown with SPAI colours @velin-herdr :agent:coder:

Follow-up brief of the coder for SPAI-016: the popup velin-task shows the record as plain lines; show it as Markdown with the colours of a SPAI record.
BRIEF (coder)
WORKDIR=D:/01_programovani/velin-herdr/.claude/worktrees/spai-016 (branch agent/spai-016, the same worktree: add a new change on top of the commit 4412e44; do not touch what the reviewer already approved)
ALLOWED_PATHS: mods/velin-task/main.js, shared/tasks.js, shared/spai-text.js (new), tools/spai-text.test.mjs (new), mods/velin-kanban/model/spai.js and mods/velin-kanban/features/detail/view.js (only to import split, linkify and LINK from the new shared file instead of owning them; the Kanban must behave exactly as before), README.md (the row of the popup only). Nothing else.
SCRATCH=WORKDIR/.claude/tmp
GATE: node --check on every changed or new .js; node tools/spai-text.test.mjs; node tools/tasks.test.mjs; node tools/roles.test.mjs; node tools/insights.test.mjs.
HARD_CONSTRAINTS: do NOT run ./install.sh, do not touch ~/.config/herdr-app. No git write commands, no spai write, no claude -p. You may not start, send to, label or kill any agent or terminal (no velin-agent agent start|send|stop|end, no hc run|send|keys|kill|rm|label). AGENTS.md holds: colours only from theme names with a fallback, never a hex; the popup keeps its keyboard focus and Esc; texts for the person in Czech, comments in English; code for more mods goes to shared/.
CONTEXT: the popup shows data.body as one div per line, so the first line of a record (the SPAI line: `/ title !medium @velin-herdr :migration:ui:`) appears as raw text. The Kanban detail (mods/velin-kanban/features/detail/view.js) already renders a record with TextView.markdown(id, md).selectable(true).text_size(12.5).on_link_click(...) and turns known ids into links with linkify (mods/velin-kanban/model/spai.js: split, linkify, LINK). The SPAI line syntax: a prefix symbol (`.` todo, `/` working, `/.` waiting, `x` done, `z` cancelled, `?` idea, `-` note, `#` inbox), then the title; `!` or `!high`, `!medium`, `!low` priority; `@YYYY-MM-DD` deadline; `@name` project; `:tag1:tag2:` tags. The rest of data.body is Markdown (headings, lists, code spans and fences, `## Log`).
STEPS:
1. shared/spai-text.js: move split, linkify and LINK there from mods/velin-kanban/model/spai.js (the Kanban files import from "../shared/spai-text.js" or "../../shared/spai-text.js" as the folders require and keep the same names; no behaviour change) and add pure parseHead(line) -> { symbol, title, priority (high|medium|low|null), deadline (string|null), project (string|null), tags (array) } and bodyOf(text) -> the record text without its first SPAI line (and without a blank line right after it).
2. mods/velin-task/main.js: under the header add a row of small chips from parseHead(first line of data.body): the priority (high in the warn colour, medium in the accent, low dim; none when absent), every tag as a quiet chip (muted text, border colour from the theme), the deadline in the dim colour. The body is rendered with TextView.markdown(`md-${id}`, linkify(bodyOf(text), known)).selectable(true).text_size(12.5).text_color(foreground) instead of one div per line; known = the set of ids found in the text (every SPAI-NNN there). A click on an id link loads that record in the same popup (keep the project of the popup; the popup then shows the new id, the title of the popup stays). The log stays below as now, but each entry as `time  text` in the dim colour with the source in italics when there is one. A record whose first line is not a SPAI line is shown whole. If TextView.markdown already highlights fenced code, say so in the report; do not write a highlighter of your own.
3. tools/spai-text.test.mjs (plain node assert, load the pure parts the way tools/tasks.test.mjs does): split and linkify give the same results as before for a record with a frontmatter and for ids inside code spans and fences (the old behaviour: code is left alone); parseHead on `/ Show the task !medium @velin-herdr :migration:ui:`, on `. x @2026-12-31 !high :a:`, on `- a note`, on `x done title`, on a line without a prefix; bodyOf with and without a blank line after the first line.
4. README.md: change the row of the popup velin-task so it says: Markdown, chips of priority, tags and deadline, ids as links.
REPORT: changed files, the output of the gate, what you could not check (say plainly that the look was not tried), anything done differently and why. Do not commit; propose the commit: feat(task): the record as Markdown with the SPAI colours.
DONE when the gate passes and every step is done.

## Log
- 2026-12-07 18:46 (spai) done: d6eea3c merge of agent/spai-016 (3 reviews, live: task line, popup with Markdown and chips, Kanban unchanged, install errors empty)
