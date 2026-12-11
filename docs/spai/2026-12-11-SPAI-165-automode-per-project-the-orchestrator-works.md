---
type: Todo
title: "Automode per project: the orchestrator works without waiting for approvals"
timestamp: 2026-12-11 10:51:10
status: done
source: claude-code
tags: [agent, orchestration]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Automode pro projekt: orchestrátor pracuje bez čekání na schválení"
done_evidence: "6975056 (SPAI-166)"
---

# SPAI-165: Automode per project: the orchestrator works without waiting for approvals

x Automode per project: the orchestrator works without waiting for approvals !medium @velin-herdr :agent:orchestration:

User decisions 2026-12-11:
- Per project, not global. Stored in ~/.velin/projects/<key>/settings.json as {"automode": true}, beside roles.json; <key> = projectKey of the main checkout (agent/project-layer.mjs), so worktrees map to the same project.
- Switchable any time, also during a running session: a toggle for the current project in the top bar (velin-projects) and velin-agent automode on|off|status [--project <dir>].
- The orchestrator learns the state from a UserPromptSubmit hook that adds one line (Automode on/off) per turn, also on DONE/BLOCKED lines; hook approve reads the same file and lets agent start/send through without the dialog.
- With automode on the orchestrator writes briefs, starts agents, reviews, merges and pushes without waiting for an OK; it decides product questions itself (recommended option) and logs each decision in SPAI.
- Still stops for: --force, deleting SPAI records, removing a worktree that still has files, approvals of the agents' own tool calls (never answered for them).
Then: CLAUDE.md and the orchestrator role text describe the switch; the brief rule says 'unless automode is on'.

## Log
- 2026-12-11 13:38 (spai) done: 6975056 (SPAI-166)
