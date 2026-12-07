---
type: Todo
title: "Brief: carry out SPAI-025, the full-screen toggle of the centre"
timestamp: 2026-12-07 20:14:26
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: proveďte SPAI-025, přepnutí středu na celou obrazovku"
done_evidence: "433b271 merge of agent/full-screen (review Approve, live: button visible, hide/show of the three blocks, install errors empty)"
---

# SPAI-026: Brief: carry out SPAI-025, the full-screen toggle of the centre

x Brief: carry out SPAI-025, the full-screen toggle of the centre @velin-herdr :agent:coder:

Brief of the coder for SPAI-025: a button in the bar above the centre that hides the session list, the side panel and the Files/Changes panel, and restores exactly the ones that were shown.
BRIEF (coder)
WORKDIR=D:/01_programovani/velin-herdr/.claude/worktrees/full-screen (branch agent/full-screen)
ALLOWED_PATHS: mods/velin-centre/main.js, shared/layout.js, tools/layout.test.mjs (new), README.md (only the row of the centre tabs). Nothing else.
SCRATCH=WORKDIR/.claude/tmp
GATE: node --check on every changed or new .js; node tools/layout.test.mjs; node tools/tasks.test.mjs; node tools/roles.test.mjs; node tools/insights.test.mjs; node tools/spai-text.test.mjs; node tools/kanban-columns.test.mjs.
HARD_CONSTRAINTS: do NOT run ./install.sh, do not touch ~/.config/herdr-app. No git write commands, no spai write, no claude -p. You may not start, send to, label or kill any agent or terminal (no velin-agent agent start|send|stop|end, no hc run|send|keys|kill|rm|label). AGENTS.md holds: colours only from theme names with a fallback, never a hex; timers only in init or an event; texts for the person in Czech, comments in English; code for more mods goes to shared/.
CONTEXT: layouts/velin.json has the blocks sessions (left list), side (right panel), panel (Files/Changes, hidden by default) and the stack center with the children chat, kanban, agents. layout() of herdr returns the tree with a hidden flag on a hidden node; run("layout.hide", { id }) and run("layout.show", { id }) hide and show one. shared/layout.js has findNode(tree, id) and togglePanel(run, tree, child); mods/velin-centre/main.js draws the tabs (Chat, SPAI Kanban, Agenti), a spacer and the two panel buttons (Soubory, Změny) on the right, which are drawn from PANELS with a state read from layout(). mods/velin-sessions has a helper hidden(node, id) that does the same reading of the flag.
STEPS:
1. shared/layout.js: pure isHidden(tree, id) (true when the node exists and has hidden: true), SIDE_BLOCKS = ["sessions", "side", "panel"], isFullScreen(tree) (true when sessions and side are both hidden), and toggleFullScreen(run, tree, store) where store = { get(), set(value) } holds which of SIDE_BLOCKS were shown before: when not full screen it stores the ids that are not hidden, hides all of SIDE_BLOCKS and returns; when full screen it shows exactly the stored ids (if there is nothing stored, sessions and side) and clears the store. Hiding or showing uses run("layout.hide" | "layout.show", { id }) only for blocks that exist in the tree.
2. mods/velin-centre/main.js: a button at the right end, after Soubory and Změny, same look as them (the on state like the active panel button): an icon "⛶" or a Lucide svg of the repo's icon set if one fits (check mods/workspace-chrome and shared/icons; if none fits use the text), label "Celá obrazovka" when off and "Zpět" when on, tooltip "Skrýt boční panely, aby měl střed celé okno" / "Vrátit boční panely". The state is isFullScreen(layout()). The store is localStorage key "fullscreen-restore" (JSON array), so the restore survives a restart of the mod. In full screen the Esc behaviour of the Kanban and of the Agents page must stay as it is.
3. tools/layout.test.mjs (plain node assert, load shared/layout.js the way tools/tasks.test.mjs loads its pure file: the file imports nothing from herdr, so it can be imported directly): isHidden, isFullScreen with a fake tree for every combination of sessions/side/panel, toggleFullScreen with a recording run() and an in-memory store: on from the default state hides all three and stores sessions and side; off restores exactly them (panel stays hidden); with the panel shown before it is restored too; a tree without a panel node is not touched; empty store restores sessions and side.
4. README.md: add a sentence to the centre tabs row about the button.
REPORT: changed files, the gate output, what you could not check (say plainly that the look and the clicks were not tried), anything done differently and why. Do not commit; propose the commit: feat(centre): a full-screen toggle that hides the side panels.
DONE when the gate passes and every step is done.

## Log
- 2026-12-07 20:19 (spai) done: 433b271 merge of agent/full-screen (review Approve, live: button visible, hide/show of the three blocks, install errors empty)
