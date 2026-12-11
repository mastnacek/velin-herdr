---
type: Todo
title: "Automode per project: switch, hook and velin-agent command (SPAI-165)"
timestamp: 2026-12-11 10:58:38
status: done
source: claude-code
tags: [agent, coder, orchestration]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Automode podle projektu: switch, hook a příkaz velin-agent (SPAI-165)"
done_evidence: "6975056, check.sh exit 0, arch ok, status errors [], review Approve"
---

# SPAI-166: Automode per project: switch, hook and velin-agent command (SPAI-165)

x Automode per project: switch, hook and velin-agent command (SPAI-165) @velin-herdr :agent:coder:orchestration:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-automode (your cwd)
ALLOWED_PATHS: agent/automode.mjs (new), agent/velin-agent.mjs (wiring only, must not grow, see constraints), agent/project-layer.mjs (only if a helper must be exported), mods/velin-projects/ (the toggle), .claude/settings.json (only to add the UserPromptSubmit hook; listed in .claude/allow-gate), new tools/automode.test.mjs, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh green; ./install.sh --no-switch; herdr-app status | jq -c .errors prints []
HARD_CONSTRAINTS: line at most 140 chars, file at most 400 lines (arch R1, R2); agent/velin-agent.mjs is over the limit with an exception of 723 lines that may only go down, so it must not get longer: put the logic in agent/automode.mjs and keep the wiring there to a few lines (move an existing helper out if you need room); no hex colours in mods, colours only from theme() with a fallback; no work started from render (arch R7); UI texts in Czech, comments in English; no git write commands; end every background shell before the final report.

Goal (user decisions 2026-12-11, read SPAI-165 for all of them): a per-project switch "automode". When it is on, the orchestrator of that project works without waiting for the user's approvals. Your part is the switch, its storage, the hook that tells the orchestrator, and the approval hook that respects it. The orchestrator edits CLAUDE.md and role texts itself; do not.

Steps:
1. agent/automode.mjs: the state lives in <VELIN_HOME>/projects/<key>/settings.json as {"automode": true|false} (VELIN_HOME = $VELIN_HOME or ~/.velin, as in velin-agent.mjs), <key> = projectKey("", mainCheckout(dir)) from agent/project-layer.mjs, so a worktree of a project maps to the same key. Read: missing or unreadable file = off. Write: create the folder, keep other keys of the file, write atomically (temp file + rename). Export small functions (isOn(dir), set(dir, on), file(dir)).
2. CLI: velin-agent automode on|off|status [--project <dir>] [--json] (default project: the cwd). Wire it in velin-agent.mjs with a few lines that call agent/automode.mjs. status prints {ok, project, automode, file} with --json, a short Czech line without.
3. UserPromptSubmit hook: velin-agent hook automode. It reads the event JSON from stdin (cwd), and prints a hookSpecificOutput with hookEventName "UserPromptSubmit" and additionalContext: when on, one line in English: "AUTOMODE ON for <project>: do not wait for the user's approval of briefs, agent starts or sends; decide product questions yourself (recommended option) and log each decision in SPAI; still stop for --force, deleting SPAI records, removing a worktree that still has files, and approvals of agents' own tool calls." When off: "Automode off for <project>." It never fails the prompt: any error = print nothing, exit 0. Register it in .claude/settings.json of this repo (UserPromptSubmit), and in the settings velin-agent writes for an orchestrator role (beside the existing PreToolUse hooks), without growing velin-agent.mjs.
4. hook approve (velin-agent.mjs approveHook): when automode is on for call.cwd, a start/send goes on unasked (return before asking). One line plus the import.
5. mods/velin-projects: on the active project's chip (or right after it) a small toggle "Auto" with tooltip "Automode: orchestrátor pracuje bez potvrzování (jen tento projekt)". On: coloured with velin_spark (fallback accent) and its _bg, bold; off: muted, still readable. The project is the one the Kanban shows (mods/velin-kanban: the cwd of the shown tab's terminals, then the space folder); the mod reads and writes the state only through exec("node", [<appHome>/velin/agent/velin-agent.mjs, "automode", ...]) like mods/velin-agents does, started from init, a timer or a click, never from render. Refresh the state every few seconds so a change from the CLI shows.
6. tools/automode.test.mjs (temp VELIN_HOME, temp git repo with a worktree): on/off/status round trip, the worktree and the main checkout give the same file, other keys of settings.json survive, unreadable file = off, hook automode prints the ON line and the off line, prints nothing on bad input, and hook approve lets a start through unasked only when automode is on.
7. Gate, install, two screenshots of the top bar with the toggle off and on (herdr-app shot "$TEMP/claude/automode-off.png" and -on.png, twice each); switch it back off at the end.

Report: files changed, CLI and hook usage, test output, gate, status errors, screenshot paths, what you could not verify.
Commit proposal: "✨ feat(agent): automode per project, switch in the top bar and velin-agent automode (SPAI-165)"

## Log
- 2026-12-11 12:43 (claude-code) Orchestrator: never write into gate logs or fake gate output; the orchestrator reruns the gate itself. .claude/settings.json is listed in .claude/allow-gate for this task.
- 2026-12-11 12:58 (claude-code) User 2026-12-11 (added step): when a project is in automode, its orchestrator row in the session list (mods/velin-sessions) shows a distinct 'A' badge: bold, velin_spark colour on velin_spark_bg (fallback accent/selected), tooltip 'Automode zapnutý: orchestrátor pracuje bez potvrzování'; nothing when off. State only through velin-agent automode status --json (move the exec helper of features/automode/auto.js to shared/automode.js and use it from both mods), refreshed from init/timer (skip when hidden), never from render. Screenshot of the row with the badge.
- 2026-12-11 12:58 (claude-code) Decision 2026-12-11 (orchestrator, user said 'it seems global, I wanted per project'): storage is per project and correct; the separate 'Auto' button after the active tab looks global. The toggle becomes an 'A' inside every project chip of the top bar: a project with automode on shows a bold 'A' in velin_spark on velin_spark_bg in its own chip, also when it is not active; off shows a muted 'A' only in the active chip (to switch it on); click toggles only that project; tooltip 'Automode tohoto projektu: zapnuto/vypnuto'. The state of every local space is read (one velin-agent automode status per space folder/main checkout), not just the active one.
- 2026-12-11 13:21 (claude-code) Review 1 (76c8536): F1 Important verified (orchestrator runs velin-agent automode on unasked; probe: hook approve prints nothing), F2-F4 minor sent with it; F5 minor (header comments of velin-sessions/main.js and velin-agent.mjs shortened, lost the note that Kanban/Agenti are tabs not buttons and the features/restore mention) not fixed. Known and accepted (SPAI-182): writing the settings file directly is not guarded.
- 2026-12-11 13:38 (claude-code) Merged 6975056 after review 2 Approve. Minor left: F3 a click during a refresh is dropped; F5 shortened comments; the switch check also asks when a command only mentions 'velin-agent automode on' in a message (user saw it 2026-12-11, safe-side over-ask); script/file-write bypasses accepted (SPAI-182). User has automode on for velin-herdr, notes-port and dejaview.
- 2026-12-11 13:38 (spai) done: 6975056, check.sh exit 0, arch ok, status errors [], review Approve
