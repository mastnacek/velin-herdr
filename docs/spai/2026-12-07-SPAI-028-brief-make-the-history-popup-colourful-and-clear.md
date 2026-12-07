---
type: Todo
title: "Brief: make the history popup colourful and clear (follow-up of SPAI-027)"
timestamp: 2026-12-07 20:36:25
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: udělejte vyskakovací okno historie barevné a přehledné (návaznost na SPAI-027)"
done_evidence: "2a155b4 merge of agent/history (review Approve, fixes done; live: the list of 14 sessions, kinds, running marked, resume of an old session opened its history, install errors empty)"
---

# SPAI-028: Brief: make the history popup colourful and clear (follow-up of SPAI-027)

x Brief: make the history popup colourful and clear (follow-up of SPAI-027) @velin-herdr :agent:coder:

Follow-up of SPAI-027 for the person's wish: the list of earlier sessions must be more colourful and beautiful, and easy to read at a glance.
BRIEF (coder)
WORKDIR=D:/01_programovani/velin-herdr/.claude/worktrees/history (branch agent/history, the same worktree: add a change on top of your latest commit f297992)
ALLOWED_PATHS: agent/history.mjs, mods/velin-history/main.js, tools/history.test.mjs, README.md (the row of the popup only). Nothing else.
GATE: node --check on every changed .js and .mjs; node tools/history.test.mjs; all other tests of tools/ (tasks, roles, insights, spai-text, kanban-columns, layout).
HARD_CONSTRAINTS: do NOT run ./install.sh, do not touch ~/.config/herdr-app. No git write commands, no spai write, no claude -p. No agents or terminals (no velin-agent agent start|send|stop|end, no hc run|send|keys|kill|rm|label). AGENTS.md holds: colours ONLY from theme names with a fallback for another theme (t.velin_ok ?? t.done, t.velin_role_<role> ?? t.accent), never a hex; no new theme colour roles (tools/themes.mjs stays untouched); the popup keeps its focus and Esc; texts in Czech, comments in English. Do not write conversation text into the repo.
CONTEXT: the popup (mods/velin-history/main.js) lists sessions as plain rows: a dim time, the first message in the text colour, the last message dim below, a dim size and id. The first message of sessions that agents started begins with a wrapper like `<hc from="t1p tp-orch">text</hc>` or `<hc>t18 tp-trust is blocked ...</hc>` (a note typed by hc) and of notes by the watchers with `DONE name:`, `BLOCKED name:`, `INSIGHT SPAI-NNN ...`. The session list of the app (mods/velin-sessions) uses a role colour stripe at the left of a row (roleColour(t, role) and ROLES from shared/roles.js) and robots. The context fill of a row uses green, amber from 60 %, red from 80 % (fillColor logic in mods/velin-sessions/main.js).
STEPS:
1. agent/history.mjs: userText strips the hc wrappers, so a text `<hc from="t1p tp-orch">Odpověz OK</hc>` becomes `Odpověz OK` and a note `<hc>t18 tp-trust is blocked (permission). See: hc read t18</hc>` becomes `t18 tp-trust is blocked (permission). See: hc read t18`. Add to each listed session a kind: "agent" when the first message came inside `<hc from=...>` (a task sent by an agent or the orchestrator), "note" when the first message starts with DONE, BLOCKED or INSIGHT, else "person". Keep first and last as they are (cleaned). Add tests for the stripping and the three kinds.
2. mods/velin-history/main.js, the look: (a) a coloured stripe at the left of every row by kind: person in the accent colour, agent in the spark colour (t.velin_spark ?? t.accent), note in the dim colour; (b) day headings between the rows: "Dnes", "Včera", else "d. M. yyyy", small bold muted text with a thin line, rows grouped by the day of their time; (c) the time as a chip: `HH:mm` bold in the foreground colour, the kind as a tiny word under or beside it (člověk, agent, oznámení) in the stripe colour; (d) the first message in the foreground colour, semi-bold; the last message below it dim with a leading "↳ " in the stripe colour; (e) the size as a chip whose colour follows the size: under 300 kB muted, from 300 kB the ok colour, from 1 MB warn (t.velin_warn ?? t.blocked), from 5 MB error (t.velin_err ?? t.blocked) - a bigger transcript means a longer, more expensive session to resume; the id8 dim and small; (f) the running session: the whole row gets a faint ok-colour wash (the ok colour with a low alpha through glass(...) or the same trick the session rows use for the context fill, no hex) and the chip "běží" in the ok colour, and it stays unclickable; (g) a hover on a clickable row lifts the background to t.hover and the stripe to full height; (h) a counter in the header: "N sezení", the running one counted in the ok colour. Keep it fast: no work in render beyond building the rows.
3. README.md: the row of the popup mentions the kinds, the day headings and the size colours.
REPORT: changed files, the gate output, what you could not check (say plainly that the look was not tried), anything done differently and why. Do not commit; propose the commit: feat(history): a colourful list with kinds, day headings and size colours.
DONE when the gate passes and every step is done.

## Log
- 2026-12-07 20:54 (spai) done: 2a155b4 merge of agent/history (review Approve, fixes done; live: the list of 14 sessions, kinds, running marked, resume of an old session opened its history, install errors empty)
