---
type: Todo
title: "Brief: the Kolega's notes popup sorted by status, resolved notes in a collapsible section"
timestamp: 2026-12-08 11:57:41
status: done
source: claude-code
tags: [agent, coder, ui]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručný popis: vyskakovací okno s poznámkami Kolega seřazené podle stavu, vyřešené poznámky ve sbalitelné sekci"
done_evidence: "1730080 (67223c5, c3f2ae4), check.sh green, install 12x check passed, errors []"
---

# SPAI-051: Brief: the Kolega's notes popup sorted by status, resolved notes in a collapsible section

x Brief: the Kolega's notes popup sorted by status, resolved notes in a collapsible section @velin-herdr :agent:coder:ui:

WORKDIR=D:/01_programovani/velin-herdr/.claude/worktrees/insights-status
ALLOWED_PATHS=shared/insights.js, mods/velin-insights/main.js, tools/insights.test.mjs
SCRATCH=WORKDIR/.claude/tmp
GATE=bash tools/check.sh (green) and ./install.sh --no-switch (herdr-app check of every mod passes)
HARD_CONSTRAINTS=colours only from theme() with fallbacks (AGENTS.md); UI texts in Czech; comments in English; no git writes, no spai writes, no claude -p; do not touch other mods except through shared/insights.js.

Context: the popup (mods/velin-insights) lists the Kolega's insight notes of the project (home backlog, tag insight, shared/insights.js loadNotes). It ignores the status, so notes the orchestrator closed (done, cancelled) look like open ones and keep their star, and the badge on the Kolega's row (mods/velin-sessions/main.js:128, unseen(notes, seen)) counts them too (it showed 21 while 6 were done).

Steps:
1. shared/insights.js: keep the entry's status in each note ({ ..., status }). Add a pure, exported function that orders notes by status first, then newest first. Order: todo, working, waiting, inbox, idea, note, then any unknown status, then the resolved ones done, cancelled. Export also which statuses count as resolved. Do not change belongs/mangle.
2. unseen(notes, seen) counts only open (not resolved) notes, so the badge ignores resolved notes. Keep its signature.
3. mods/velin-insights/main.js: show the open notes in the new order. Below them a section header line "Vyřešené (N)" with a chevron, collapsed by default; a click toggles it and shows the resolved notes in the same line format, dimmed (t.dim/t.muted). Hide the header when N is 0. Each line shows its status in Czech in the dim meta row next to the tags (úkol, rozpracováno, čeká, inbox, nápad, poznámka, hotovo, zrušeno). Opening a note's text keeps working in both sections. Update the file's header comment.
4. tools/insights.test.mjs: tests for the order (each status bucket, newest first inside one, unknown status before resolved), the resolved set and unseen ignoring resolved notes. Show the red run of the new tests before the code change.

Report: DONE with the diff summary, the red and green test output, gate output, and NOT VERIFIED items (the look in the running Herdr is checked by the orchestrator).
Commit proposal: ✨ feat(insights): notes sorted by status, resolved ones in a collapsible section

## Log
- 2026-12-08 12:07 (claude-code) Round 2 (user feedback on the live popup): the resolved section and the meta rows blend into the text. ALLOWED_PATHS add mods/velin-kanban/features/board/view.js and shared/ (new file allowed). 1) Move statusColor(t, key) from mods/velin-kanban/features/board/view.js to shared/ (e.g. shared/status.js) and import it in both mods; Kanban behaviour unchanged. 2) Status in each note's meta row becomes a small coloured chip: text in statusColor, background its _bg tone or t.surface, rounded, padding. 3) The Vyřešené header: a separator line above (t.border), its own surface (t.surface or t.chrome), font_semibold in t.foreground, chevron in t.accent, count as a chip; hover t.hover. 4) Readability: tags row in t.muted (not t.dim); resolved notes keep the title readable in t.muted and the id in t.muted, only the date stays t.dim. New rule in AGENTS.md (Přehledné a barevné): controls and sections must stand out at first sight; follow it. 5) Gate as before; tools/arch.test.mjs must stay green (no hex). Report as before; one commit on top: 💄 style(insights): status chips and a clear resolved section.
- 2026-12-08 12:27 (spai) done: 1730080 (67223c5, c3f2ae4), check.sh green, install 12x check passed, errors []
