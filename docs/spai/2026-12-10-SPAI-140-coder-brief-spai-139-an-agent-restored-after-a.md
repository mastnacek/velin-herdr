---
type: Todo
title: "Coder brief SPAI-139: an agent restored after a reboot comes back in its role through velin-agent launch"
timestamp: 2026-12-10 12:42:17
status: cancelled
source: claude-code
tags: [agent, coder, security]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'z'
lang: en
title_cs: "Zadání pro kodéra SPAI-139: agent obnovený po restartu se vrací do své role prostřednictvím spuštění velin-agent"
---

# SPAI-140: Coder brief SPAI-139: an agent restored after a reboot comes back in its role through velin-agent launch

z Coder brief SPAI-139: an agent restored after a reboot comes back in its role through velin-agent launch !high @velin-herdr :agent:coder:security:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-139
ALLOWED_PATHS: agent/velin-agent.mjs, agent/resume.mjs (new), tools/resume.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2). agent/velin-agent.mjs has the exceptions R1=727 and R2=12 and must not grow past them: put new logic in agent/resume.mjs. Do not run hc server stop/restart, do not start real agents or terminals, do not run claude: the orchestrator does the live restart check. Do not guess a protocol: if you cannot find the documented OSC 7577 format, stop after step 1 and report what you searched. mods/velin-history is out of scope (a later task). No new dependencies. End every background shell before the final report. No git writes, no spai, no claude -p.

Problem (SPAI-139): velin-agent starts an agent as `node velin-agent.mjs launch <role> [--repo R] [--model M] [--no-kolega]` (agent/velin-agent.mjs:372 and :702-715). launch builds the role (plan(): role prompt file, --settings with the guard hooks, tools, CC_ROLE, model) and runs claude. After a reboot or `hc server stop`, herdr-core recovers a kept terminal in place with the program's OSC 7577 resume command if it registered one, else with a plain shell (`hc keep --help`, `hc --help`: "stop parks kept terminals; next start resumes them or opens shells"). launch registers nothing, so the agent comes back as plain Claude without its role prompt, guard hooks or CC_ROLE; only the velin.role label survives. A restored coder, tester or reviewer then runs unguarded.

Steps:
1. Find the documented format of the OSC 7577 resume command: hc --help and the help of its subcommands, the Herdr docs installed with the app (~/.config/herdr-app, its docs or AGENTS.md copy), and the herdr sources under D:/01_programovani/herdr if they contain herdr-core. Note where you found it and quote it. Also find out whether Claude Code itself emits an OSC 7577 resume command (search its docs or the terminal output only through files, do not run claude), because a later sequence from claude may replace ours. If no documentation is found, stop here and report.
2. Tests first: tools/resume.test.mjs for pure functions in agent/resume.mjs, e.g. resumeArgv(role, {repo, model, noKolega, sessionId}) returning the argv of `node <velin-agent.mjs> launch <role> ... --resume <sessionId>`, and osc7577(argv) building the escape sequence in the documented format (quoting and escaping of paths with spaces and backslashes as the format requires). Run it red and keep the output.
3. launch accepts --resume <sessionId> and passes it to claude as --resume <sessionId> (after the role arguments from plan()). launch registers the resume command for its terminal: it needs the session id, which Claude Code writes to ~/.claude/sessions/<pid>.json (sessionId) once it runs (see mods/velin-side/features/sidepanel/session.js locate for how the repo reads it); register it once the id is known (e.g. a short poll of that file after spawning claude), without blocking claude's start and without writing anything to the terminal that claude's screen would show. If Claude Code's own sequence would override ours, say so in the report and propose how to order them.
4. Run the test (green) and the GATE.

Report: where the OSC 7577 format is documented (quote), the red output of step 2, the diff summary, the green test and GATE output, how and when the resume command is registered, and what you could not verify (the live reboot check is the orchestrator's).
Commit proposal: 🔒 fix(agent): a restored agent comes back in its role through launch --resume (SPAI-139)

## Log
- 2026-12-10 12:50 (claude-code) Replaced by brief v2 (user decision 2026-12-10): OSC 7577 is undocumented (coder-139 stopped after step 1 as told; hc --help, --skill, schema, herdr.dev checked); use a button that relaunches through hc send.
