---
type: Todo
title: "Brief: real syntax highlighting of SPAI records in the task popup and the Kanban detail"
timestamp: 2026-12-07 20:41:46
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: skutečné zvýrazňování syntaxe záznamů SPAI ve vyskakovacím okně úkolů a detailu Kanban"
done_evidence: "c3dbbc7 merge of agent/spai-highlight (review Approve, perf fix; live: the popup shows keys, paths, commands, flags, ids, prohibitions in distinct theme hues; the Kanban detail not seen live, a card click cannot be made from the CLI)"
---

# SPAI-029: Brief: real syntax highlighting of SPAI records in the task popup and the Kanban detail

x Brief: real syntax highlighting of SPAI records in the task popup and the Kanban detail @velin-herdr :agent:coder:

Brief of the coder: the person finds the body of a SPAI record in the task popup (and in the Kanban detail) monotonous, one colour of plain text. Highlight the structure of the records properly, with the colours of the theme.
BRIEF (coder)
WORKDIR=D:/01_programovani/velin-herdr/.claude/worktrees/spai-highlight (branch agent/spai-highlight)
ALLOWED_PATHS: shared/spai-text.js, shared/spai-view.js (new), mods/velin-task/main.js, mods/velin-kanban/features/detail/view.js, tools/spai-text.test.mjs, README.md (the rows of the popup and of the Kanban). Nothing else.
SCRATCH=WORKDIR/.claude/tmp
GATE: node --check on every changed or new .js; node tools/spai-text.test.mjs; all other tests of tools/ (tasks, roles, insights, kanban-columns, layout, history).
HARD_CONSTRAINTS: do NOT run ./install.sh, do not touch ~/.config/herdr-app. No git write commands, no spai write, no claude -p. No agents or terminals (no velin-agent agent start|send|stop|end, no hc run|send|keys|kill|rm|label). AGENTS.md holds: colours ONLY from theme names with a fallback for another theme, never a literal hex of your own; no new theme colour roles (tools/themes.mjs untouched); texts in Czech, comments in English; code for more mods in shared/.
CONTEXT: a record body is Markdown-ish plain text written by `spai add` and by the orchestrator: a first SPAI line, then free text, headings like `## Log`, lists, code spans and fences, and for the briefs of the agents lines of the form `KEY: value` or `KEY=value` with the keys BRIEF, WORKDIR, ALLOWED_PATHS, SCRATCH, GATE, HARD_CONSTRAINTS, CONTEXT, STEPS, REPORT, DONE, ČÁST A, numbered steps `1.`, file paths (`mods/velin-task/main.js`, `D:/x/y`), commands (`node --check`, `./install.sh`, `velin-agent agent start`, `hc run`, `spai add`), flags (`--task`, `--role`), ids (SPAI-012), and prohibitions (NOT, never, do not, must not, nesmíte, nikdy, žádné, NOT VERIFIED). Today both views call TextView.markdown(id, linkify(hardBreaks(bodyOf(text)), known)).selectable(true).text_size(12.5).text_color(foreground) and the result is one colour. gpui-kit.d.ts (class TextView) offers highlight_range(start, end, color): it paints `color` behind the text rendered from [start, end), UTF-16 offsets into the Markdown SOURCE, chained once per range, later ranges over earlier ones, Markdown only. A hex theme colour can be given an alpha by appending two hex digits (mods/velin-sessions/main.js does `${fillColor}30` guarded by /^#[0-9a-f]{6}$/i). The theme has the colour roles velin_edit, velin_read, velin_search, velin_run, velin_other and their _bg tints, velin_ok, velin_warn, velin_err, velin_spark, accent, muted, dim (see tools/themes.mjs and shared/roles.js).
STEPS:
1. shared/spai-text.js (pure): highlightRanges(md) -> [{ start, end, kind }] over the Markdown source md, never inside a fenced code block, never overlapping (the first match wins), kinds: "key" (the key words above at the start of a line, with their `:` or `=`), "step" (the number of a numbered step: `1.`), "path" (a token with a `/` or `\`, or ending .js .mjs .json .md .sh .yml .toml .txt, or starting with ~ or ./), "command" (a code span `...`, a token starting with node, npm, git, hc, spai, velin-agent, herdr-app, magick, ./ followed by its arguments up to the end of the line or a closing punctuation is NOT needed: mark just the program word and each --flag), "flag" (--word), "id" (SPAI-NNN, case-insensitive), "deny" (the prohibition words above), "warn" (STOP, NOT VERIFIED, DONE, HOTOVO, TODO). Keep it a plain regex scan of the lines; no parser library.
2. shared/spai-view.js (uses "gpui-base" TextView): markdownView(t, id, md, opts) -> the TextView element = TextView.markdown(id, md).selectable(true).text_size(12.5).text_color(t.foreground) plus one highlight_range per range with the colour of its kind from the theme: key accent, step accent (stronger), path velin_read, command and flag velin_run, id velin_other or accent, deny velin_err, warn velin_warn; each the foreground-independent tint made by appending an alpha of about 28 % (hex "47") to the theme colour when it matches /^#[0-9a-f]{6}$/i, else no range for that kind (never throw on a non-hex colour). The pure ranges come from highlightRanges. opts.onLink is passed to on_link_click as now.
3. mods/velin-task/main.js and mods/velin-kanban/features/detail/view.js: use markdownView instead of the direct TextView.markdown call (same linkify(hardBreaks(...)) input as now; the link click behaviour stays). For the Kanban detail keep its own prepare()/doc flow.
4. tools/spai-text.test.mjs: highlightRanges on a sample brief (use short invented lines, never real conversation text): the kinds are found at the right offsets (slice the source with each range and assert the text), nothing inside a fenced block, no overlap, an empty text gives [], a line `GATE: node --check x.js` gives a key range `GATE:`, a path range `x.js`, a command range `node` and a flag range for `--check`.
5. README.md: the rows of the popup and the Kanban say the records are highlighted (keys, steps, paths, commands, ids, prohibitions) with theme colours.
REPORT: changed files, the gate output, what you could not check (say plainly that the look was not tried), anything done differently and why. Do not commit; propose the commit: feat(spai): syntax highlighting of the records in the task popup and the Kanban detail.
DONE when the gate passes and every step is done.

## Log
- 2026-12-07 21:11 (spai) done: c3dbbc7 merge of agent/spai-highlight (review Approve, perf fix; live: the popup shows keys, paths, commands, flags, ids, prohibitions in distinct theme hues; the Kanban detail not seen live, a card click cannot be made from the CLI)
