---
type: Todo
title: "Agent roles can skip the CLAUDE.md files and load only AGENTS.md"
timestamp: 2026-12-09 10:06:05
status: done
source: claude-code
tags: [agent, coder, orchestration, tokens]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Role agentů mohou přeskočit soubory CLAUDE.md a načíst pouze AGENTS.md"
done_evidence: "29c62a1, check.sh exit 0, arch ok, red run on main confirmed, reviewer Approve, live session loads only AGENTS.md"
---

# SPAI-065: Agent roles can skip the CLAUDE.md files and load only AGENTS.md

x Agent roles can skip the CLAUDE.md files and load only AGENTS.md @velin-herdr :agent:coder:orchestration:tokens:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/claude-md
ALLOWED_PATHS: agent/velin-agent.mjs, tools/roles.test.mjs, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS:
- A role without the new field launches exactly as today (same settings file).
- Do not touch ~/.velin/roles.json or ~/.claude/settings.json; the orchestrator sets the roles after the merge.
- No git write commands, no claude -p, no SPAI writes.

Context (SPAI-047, insight SPAI-110 @jaroslav): agent sessions load ~/.claude/CLAUDE.md and the repo CLAUDE.md, which hold the orchestrator's and Herdr rules; agents need only AGENTS.md. A live probe by the orchestrator showed that a --settings file with these two keys makes a session load AGENTS.md and not the CLAUDE.md files:
  "claudeMdExcludes": ["<home>/.claude/CLAUDE.md", "**/CLAUDE.md", "**/CLAUDE.local.md"]
  "pluginConfigs": {"cc-plugin-agents-md@builtin": {"options": {"instructionFiles": "claude-md-and-agents-md"}}}
(<home> is the user's home folder with / separators.) velin-agent launch already writes a per-role --settings file (agent/velin-agent.mjs around line 187).

Steps:
1. In tools/roles.test.mjs write the tests first and keep the red output:
   a. `roles set coder claudeMd false` succeeds and stores false; a value that is not a boolean (e.g. "no", 0) is refused; null removes the field.
   b. With claudeMd false, `argv coder` writes a settings file that has the two keys above (claudeMdExcludes with the home path in the test's temporary HOME, and the pluginConfigs entry).
   c. Without the field, the settings file has neither key.
2. Add the role field claudeMd (boolean, default true = today's behaviour) to FIELDS with the boolean check in roles set, and write the two keys into the launch settings when it is false.
3. Run the gate.

Report: the red test output from step 1, the diff summary, the gate output tail, anything you skipped.
Commit proposal: ✨ feat(agent): a role can skip the CLAUDE.md files (claudeMd: false)

## Log
- 2026-12-09 10:35 (claude-code) Reviewer Approve, no findings. Live: coder session of SPAI-066 loaded only AGENTS.md and MEMORY.md, no skill listing, first call 36,153 (sonnet).
- 2026-12-09 10:35 (spai) done: 29c62a1, check.sh exit 0, arch ok, red run on main confirmed, reviewer Approve, live session loads only AGENTS.md
