---
type: Todo
title: "Coder brief SPAI-139 (v2): Obnovit v roli button relaunches a restored agent in its role"
timestamp: 2026-12-10 12:53:41
status: done
source: claude-code
tags: [agent, coder, security]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručný popis pro SPAI-139 (v2): Tlačítko Obnovit v roli znovu spustí agenta v jeho roli"
done_evidence: "809aa11 (a49316f), bash tools/check.sh exit 0, arch from main ok, probes: restore relaunched a shell as launch tester, refused a live agent, --resume in argv; reviewer Approve"
---

# SPAI-141: Coder brief SPAI-139 (v2): Obnovit v roli button relaunches a restored agent in its role

x Coder brief SPAI-139 (v2): Obnovit v roli button relaunches a restored agent in its role !high @velin-herdr :agent:coder:security:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-139
ALLOWED_PATHS: agent/velin-agent.mjs, agent/restore.mjs (new), mods/velin-sessions/main.js, mods/velin-sessions/features/restore/ (new), tools/restore.test.mjs (new), README.md (one line), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh, then ./install.sh --no-switch and herdr-app status | jq -c .errors must print []
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2). agent/velin-agent.mjs (R1=727, R2=12) and mods/velin-sessions/main.js (R1=401, R2=13) must not grow past their exceptions: new logic goes into agent/restore.mjs and mods/velin-sessions/features/restore/. Herdr pitfalls from AGENTS.md (no cx.spawn or timer in render, never child(null), theme colours only). Do not use OSC 7577 (undocumented). Do not run hc server stop/restart, do not send to or start real terminals or agents, do not run claude: the orchestrator checks it live. No new dependencies. End every background shell before the final report. No git writes, no spai, no claude -p.

Problem (SPAI-139): velin-agent starts an agent as `node velin-agent.mjs launch <role> [--repo R] [--model M]`, which builds the role (role prompt, guard hooks, CC_ROLE, model) and runs claude. After a reboot herdr-core recovers a kept terminal in place, with the same address, as a plain shell (documented: hc keep --help, hc --help), so the agent's role, guards and conversation are gone; only the label velin.role survives. The user's choice: a button "Obnovit v roli" in the session list relaunches it, not an automatic relaunch.

Facts to use: the statusline file ~/.cache/velin-herdr/status/<terminal>.json keeps session_id (the Claude session) and survives the reboot; `hc get <t> --json` gives labels (velin.role) and foreground (argv, name); `hc send <t> <text>` pastes text into the terminal and presses Enter.

Steps:
1. Tests first: tools/restore.test.mjs for pure functions in agent/restore.mjs:
   - needsRestore(terminal): true when the terminal has a velin.role label, is live, and its foreground is a shell (pwsh, powershell, bash, sh, cmd, by name or argv[0]) rather than `velin-agent.mjs launch` or claude; false otherwise.
   - restoreLine(shell, {node, cli, role, sessionId}): the command line to paste into that shell: `node <cli> launch <role> --resume <sessionId>` (without --resume when there is no session id), quoted for the shell: PowerShell uses `& 'node' '<cli>' ...` with single quotes doubled inside; bash/sh uses single quotes. Paths with spaces and backslashes must survive.
   Run it red and keep the output.
2. launch accepts --resume <sessionId> and passes it to claude as `--resume <sessionId>` after the role's arguments from plan().
3. New CLI command `velin-agent agent restore <terminal>`: reads the terminal (hc get), refuses with code not_restorable unless needsRestore is true (never types into a running program), reads session_id from the statusline file, and sends restoreLine with hc send. Reply JSON like the other agent commands.
4. mods/velin-sessions (features/restore/): a row of a terminal for which needsRestore holds shows a clear button "Obnovit v roli" (accent, visible at a glance, as AGENTS.md asks); a click runs exec("node", [cli, "agent", "restore", address]) the way the mod calls velin-agent elsewhere, and shows the error text when it refuses. The data comes from what the mod already reads (terminals/agents); no new polling in render.
5. README.md: one line about the button.
6. Run the test (green) and the GATE.

Report: the red output of step 1, the diff summary, the green test and GATE output, how the row decides to show the button, and what you could not verify (the orchestrator checks the button and a real relaunch live).
Commit proposal: 🔒 fix(agent): Obnovit v roli relaunches a restored agent in its role (SPAI-139)

## Log
- 2026-12-10 13:27 (spai) done: 809aa11 (a49316f), bash tools/check.sh exit 0, arch from main ok, probes: restore relaunched a shell as launch tester, refused a live agent, --resume in argv; reviewer Approve
