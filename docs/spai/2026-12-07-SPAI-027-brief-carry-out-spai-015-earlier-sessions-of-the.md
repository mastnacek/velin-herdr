---
type: Todo
title: "Brief: carry out SPAI-015, earlier sessions of the folder and resuming one (no export)"
timestamp: 2026-12-07 20:27:46
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: proveďte SPAI-015, dřívější sezení složky a obnovení jednoho (bez exportu)"
done_evidence: "2a155b4 merge of agent/history (review Approve, fixes done; live: the list of 14 sessions, kinds, running marked, resume of an old session opened its history, install errors empty)"
---

# SPAI-027: Brief: carry out SPAI-015, earlier sessions of the folder and resuming one (no export)

x Brief: carry out SPAI-015, earlier sessions of the folder and resuming one (no export) @velin-herdr :agent:coder:

Brief of the coder for SPAI-015, reduced by the person to history and resuming; the export of a conversation is NOT part of it.
BRIEF (coder)
WORKDIR=D:/01_programovani/velin-herdr/.claude/worktrees/history (branch agent/history)
ALLOWED_PATHS: shared/history.js (new), mods/velin-history/mod.json and mods/velin-history/main.js (new), mods/velin-sessions/main.js (one menu item), tools/history.test.mjs (new), README.md (one table row), AGENTS.md (one structure line). Nothing else.
SCRATCH=WORKDIR/.claude/tmp
GATE: node --check on every changed or new .js; node tools/history.test.mjs; node tools/tasks.test.mjs; node tools/roles.test.mjs; node tools/insights.test.mjs; node tools/spai-text.test.mjs; node tools/kanban-columns.test.mjs; node tools/layout.test.mjs.
HARD_CONSTRAINTS: do NOT run ./install.sh, do not touch ~/.config/herdr-app. No git write commands, no spai write, no claude -p. You may not start, send to, label or kill any agent or terminal (no velin-agent agent start|send|stop|end, no hc run|send|keys|kill|rm|label). You may READ transcripts under ~/.claude/projects to learn their shape (read-only), but never write the text of a conversation into a file of the repo or into your report beyond a few words per line. AGENTS.md holds: colours only from theme names with a fallback, never a hex; timers only in init or an event; a popup that must close with Esc takes the keyboard focus (cx.focus_handle(), focus() in init, track_focus), like mods/velin-insights; texts for the person in Czech, comments in English; code for more mods goes to shared/; pure rules are testable without herdr.
CONTEXT: Claude Code keeps every session of a folder as ~/.claude/projects/<folder with every non-alphanumeric character as "-">/<session id>.jsonl (shared/insights.js has mangle(path)). A line is a JSON object with a "type" (user, assistant, system, last-prompt, mode, permission-mode, tools-used, ...), mostly a "timestamp" and a "sessionId"; user lines hold message.content as a string or an array of blocks (text blocks are the person's words, tool_result blocks are not, and lines with isMeta or sidechain flags are not the person's either). Velín's history slice (the Velín repo docs/slices/history.md, class SessionScan) lists the transcripts newest first, at most 80, empty files left out, with: the time of the last entry (else of the file), the first and the last message of the person (whitespace folded, shortened to 140 characters), the size and the first 8 characters of the id; a chosen session opens with its history and the next message continues it (claude --resume). mods/velin-sessions/main.js has the "+" menu (newMenu) whose items call start(role, argv) which runs run("tab.new", { space, folder, name, argv }); the item "Claude Code bez role" runs start(null, ["claude"]). mods/velin-sessions/main.js already keeps projectOf(space, panes()) from shared/insights.js for the folder of the shown space. The statusline files ~/.cache/velin-herdr/status/<terminal>.json carry session_id and transcript_path of a running Claude Code.
STEPS:
1. shared/history.js: pure functions, no herdr import: userText(entry) -> the person's words of one parsed line or null (not tool results, not isMeta or sidechain lines, not lines that are only system reminders or slash command echoes such as <command-name>; whitespace folded); scan(text, fileMtimeMs) -> { first, last, time, lines } from the text of one transcript (time = the timestamp of the last entry that has one, else the mtime; first and last = the person's first and last words, each cut to 140 characters with an ellipsis); a tail-safe variant is not needed but a line that is not valid JSON (a cut line) is skipped. Plus the herdr part in the same file, below the pure part, in the style of shared/insights.js: listSessions(folder) -> [{ id, first, last, time, size }] reading the folder with the fs/promises readdir/stat/readFile (see mods/velin-side/features/sidepanel/session.js for how a mod reads ~/.claude), newest first, at most 80, files of size 0 left out, the id from the file name. If reading ~/.claude/projects is refused by the mod sandbox, STOP and report the exact error; do not invent another route.
2. mods/velin-history: a popup (mod.json: place none, overlay width 640 height 0.7, palette entry "Dřívější sezení"). It lists the sessions of the project of the shown space (props.folder, else projectOf of the shown space), each row: the time (local, `d. M. HH:mm`), the first message, under it the last message dim, the size (kB or MB) and the id8 in the dim colour on the right. A session that is running now (its id equals the session_id of a statusline file in ~/.cache/velin-herdr/status, read with readTextFile) is marked "běží" in the ok colour and cannot be chosen. A click on another row resumes it: run("tab.new", { space: <the id of the shown space>, folder, name: "obnovené " + id8, argv: ["claude", "--resume", id] }) and closes the popup. Empty list: "Složka nemá žádná dřívější sezení.". Loading and error lines like mods/velin-insights. Esc closes (focus handle). The list is read once in init (a task started in init), not in render.
3. mods/velin-sessions/main.js: in the "+" menu a new item "Dřívější sezení…" (hint "obnovit sezení této složky") that closes the menu and opens the popup velin-history with props { folder } using the same folder as the other items (this.folder(space)).
4. tools/history.test.mjs (plain node assert, import shared/history.js directly if its herdr import allows it, else load the pure part the way tools/tasks.test.mjs does): userText for a plain string, a text block, a tool_result, an isMeta line and a system reminder; scan for a transcript text with 3 user lines and tool results between, with a cut last line, with no user line at all, and the 140-character cut.
5. README.md one table row and AGENTS.md one line `mods/velin-history/ ...` in the structure list.
REPORT: changed files, the gate output, whether reading ~/.claude/projects worked in the mod (say what you know), what you could not check (say plainly that the look and the click were not tried), anything done differently and why. A resumed session has no Velín role (claude --resume is plain Claude Code); say in the report what would be needed to resume it with a role. Do not commit; propose the commit: feat(history): earlier sessions of the folder and resuming one.
DONE when the gate passes and every step is done.

## Log
- 2026-12-07 20:54 (spai) done: 2a155b4 merge of agent/history (review Approve, fixes done; live: the list of 14 sessions, kinds, running marked, resume of an old session opened its history, install errors empty)
