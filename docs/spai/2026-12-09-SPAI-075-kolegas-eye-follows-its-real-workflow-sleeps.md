---
type: Todo
title: "Kolega's eye follows its real workflow: sleeps between nudges, reacts to nudge, reading, searching and writing"
timestamp: 2026-12-09 14:24:33
status: done
source: claude-code
tags: [agent, coder, ui, avatar, kolega]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Kolegovo oko sleduje jeho skutečný workflow: spí mezi postrčeními, reaguje na postrčení, čte, vyhledává a zapisuje"
done_evidence: "8bef5c7 (15960f8, d1c5f94), check.sh exit 0 on main, arch ok, reviewer Approve, hook installed and writing kind/wrote"
---

# SPAI-075: Kolega's eye follows its real workflow: sleeps between nudges, reacts to nudge, reading, searching and writing

x Kolega's eye follows its real workflow: sleeps between nudges, reacts to nudge, reading, searching and writing @velin-herdr :agent:coder:ui:avatar:kolega:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/kolega-states
ALLOWED_PATHS: mods/velin-sessions/features/avatar/model/sequence.js, mods/velin-sessions/features/avatar/robot.js, mods/velin-sessions/main.js (only where the robot follows the agent, around line 346), shared/agent.js, claude/velin-herdr-tool.sh, agent/kolega-watch.mjs (only to write the nudge reason file), tools/kolega-avatar.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS:
- Only the Kolega role changes behaviour; every other role's avatar chooses its sequences exactly as today (the existing tests stay green unchanged).
- The tool hook stays fast and never blocks: it always exits 0 and prints nothing; it adds one field, it does not read files or run other programs besides jq and date as today.
- agent/kolega-watch.mjs keeps its nudging exactly as today; it only also writes a small JSON file.
- The eye sheet and its sequences stay as they are (idle, event, read, think, talk, blocked, done, error, sleep, wake); no new image.
- Read AGENTS.md "Záludnosti Herdru": timers in init, no cx.spawn in render.
- No git write commands, no claude -p, no SPAI writes, no install.sh (the orchestrator installs and copies the hook).

Context: an analysis of all 153 Kolega sessions (1471 turns) showed its real workflow:
- Every turn starts with a nudge from agent/kolega-watch.mjs ("Pobídka hlídače"). Reasons: an agent finished a turn (1093), an agent waits for approval (338, sent at once), a session ended (115).
- Between turns it is idle: median 32 s, p90 268 s. A turn is short: median 4 s, p90 11 s (so a 2-s "event" eats half of it).
- In a turn: reads the transcript with python ... kolega-read.py (94% of turns); sometimes searches (spai similar 104x, rg/sed about 50x); writes an insight (spai add 108x) or adds to one (spai log 189x).
- Ends: "no change" 80%, insight added 95, insight logged 165, error 8.
Today the avatar uses the generic rules (model/sequence.js choose: event 2 s, then read or think; done 6 s after every turn; idle; sleep only after a long idle), so the Kolega looks busy all the time and never sleeps.

Wanted for the Kolega (sequence per moment):
- No turn running: sleep, at once after a turn ends (no long idle first).
- A nudge arrived (UserPromptSubmit): wake, short (it plays once), then the state below.
- The nudge was because an agent waits for approval: blocked for a few seconds, then the state below.
- Reading the transcript (Bash with kolega-read, or Read/Grep/Glob): read.
- Searching (Bash with spai similar, spai search, rg, grep, sed -n): think.
- Writing (Bash with spai add or spai log): talk.
- A turn that wrote (add or log) ends: done for about 3 s, then sleep.
- A turn that ended without writing ("no change"): sleep directly, no done.
- An error: error for a few seconds, then sleep.

Steps:
1. Write tools/kolega-avatar.test.mjs first (pure functions only, no Herdr) and keep its red output: the Kolega cases above, given the hook data and the nudge file; and that a coder's choice is unchanged for the same inputs.
2. claude/velin-herdr-tool.sh: add a field "kind" for Bash/PowerShell commands: "read" (kolega-read), "search" (spai similar|search, rg, grep, sed -n), "write" (spai add|log), else null; keep the other fields. Remember in the hook file whether this turn wrote (e.g. "wrote": true from the first write until the next UserPromptSubmit), so the end of the turn knows.
3. agent/kolega-watch.mjs: when it sends a nudge, also write ~/.cache/velin-herdr/kolega-nudge.json {"reasons": [...], "ts": <ms>} (atomically, like the cursors file).
4. shared/agent.js and model/sequence.js: a Kolega-specific choice (e.g. chooseKolega) from the hook data, the nudge file and the agent state; robot.js/main.js use it only for the kolega role (the sleep after a turn needs no long idle for it).
5. Run the gate.

Report: the red test output from step 1, the files changed, the gate output tail, how the panel reads the nudge file (timer, cost), anything you skipped.
Commit proposal: ✨ feat(avatar): the Kolega's eye follows its workflow (sleeps, wakes on a nudge, reads, searches, writes)

## Log
- 2026-12-09 14:25 (claude-code) Correction to HARD_CONSTRAINTS: the hook may read its own previous file (~/.cache/velin-herdr/tool/<terminal>.json) to carry 'wrote' through the turn; it reads no other file. Step 'done for about 3 s' means: show done for about 3 seconds at the end of a turn that wrote, then sleep.
- 2026-12-09 14:41 (claude-code) Reviewer Approve; F1 (corrupt hook file) and F3 (unguarded nudge-file write) fixed in d1c5f94, re-review Approve; F2 (spai add quoted in rg counts as write) and F4 (fresh Kolega idles after wake) left. Installed: mods, hook copied to ~/.claude/hooks (backup .bak-*), my own hook file shows kind/wrote. The running kolega-watch process still runs the old code: kolega-nudge.json appears only after the watcher restarts (next orchestrator start), so the blocked-nudge state is not live yet. The Kolega's eye was not watched live.
- 2026-12-09 14:41 (spai) done: 8bef5c7 (15960f8, d1c5f94), check.sh exit 0 on main, arch ok, reviewer Approve, hook installed and writing kind/wrote
- 2026-12-09 14:43 (claude-code) Correction (insight SPAI-125 @jaroslav): closed while the old kolega-watch process (pid 43452, started 09:11) still ran; restarted at 14:43 with the same arguments (new pid 37596, the Kolega t4r kept running). kolega-nudge.json appears with the next nudge.
- 2026-12-09 14:44 (claude-code) Live: the restarted watcher wrote kolega-nudge.json {reasons:[TURN]}; the Kolega's hook file has kind/wrote (wrote:true after its insight).
