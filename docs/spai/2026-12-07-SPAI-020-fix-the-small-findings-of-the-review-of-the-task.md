---
type: Todo
title: "Fix the small findings of the review of the task popup (SPAI-016, SPAI-018)"
timestamp: 2026-12-07 18:45:46
status: todo
source: claude-code
tags: [ui, bug]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Opravit drobné nálezy z revize popupu úkolu (SPAI-016, SPAI-018)"
---

# SPAI-020: Fix the small findings of the review of the task popup (SPAI-016, SPAI-018)

. Fix the small findings of the review of the task popup (SPAI-016, SPAI-018) !low @velin-herdr :ui:bug:

F1 bodyOf/parseHead read a hand-written first line such as `# Overview` or `- item` as the SPAI line and drop it; require a SPAI marker (!, @, :tag:) or accept the limit with a comment. F2 a click on a link to a record that does not exist (SPAI-999 named in the text) leaves the popup with only the error and the 2 s timer retries forever; keep the previous record on a failed follow, or add a back link. F3 follow() sets busy=false while an old reload runs, so the next tick may start a second spai show; use a request counter. Also not done: code highlighting in TextView.markdown (the API has no option; only highlight_range).

## Log
- 2026-12-07 18:46 (claude-code) Also: in mods/velin-sessions/main.js the line break between the Kolega hover and the next .when(fillPct ...) was lost (one long line); put it back when the file is touched again.
- 2026-12-07 19:30 (claude-code) Review of SPAI-021, F1 (Minor): collapsing the column that holds the open card leaves the detail pane open for a card that is no longer visible; close the detail in fold() when it collapses the column of the selected card, or accept it.
- 2026-12-07 20:10 (claude-code) Review of SPAI-024 left open (Minor): F2 the title of the pane-header task chip may collapse in some layouts (seen fine live), F5 workers() of the Kanban runs on every render with agents().find per terminal. Also: the Kanban follows the shown tab's folder, so for an agent in a worktree the board shows the worktree's backlog and the badges (matched by the main repo folder) do not appear there.
- 2026-12-07 20:19 (claude-code) Review of SPAI-026 (Minor): F1 toggleFullScreen restores a malformed saved list as is (filter by SIDE_BLOCKS and has(), else sessions and side); F2 the store is not cleared when the person leaves full screen by hand, so a later Zpět may open Files/Changes; F3 isFullScreen is false when sessions or side is missing from the tree. Not tried live: the click, a fast double click.
- 2026-12-07 20:54 (claude-code) Review of SPAI-015, left open (Minor): F5 a session open in a terminal that is not an agent is not marked running (read the statusline files for terminals() too); F7 listSessions and ends have no test beyond the vanished-file case (the 80 limit, a file bigger than 128 KB, the empty-file filter); F8 the stripe does not widen on hover (no hover on a parent in the API). A resumed session is plain Claude Code without the role of Velín: resuming with a role needs velin-agent launch <role> --resume <id>.
- 2026-12-07 21:11 (claude-code) Review of SPAI-029 (Minor, open): F2 a link [SPAI-012](spai-id:SPAI-012) also gets an id range on the URL part that is not rendered, and a step range sits on a list marker; the live look showed no artefact in the popup, but the Kanban detail has not been seen live. Light theme (velin-day) not looked at.
