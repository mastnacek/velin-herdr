---
type: Todo
title: "Link an agent to its SPAI task in velin-agent (--task, --project)"
timestamp: 2026-12-07 17:37:18
status: done
source: claude-code
tags: [orchestration]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Propojte agenta s jeho úkolem SPAI ve velin-agent (--task, --project)"
done_evidence: "db5946b merge of agent/spai-002 (3 reviews, hook matrix of 32 real cases, installed run: labels, agent list, no_task, hook on live terminals)"
---

# SPAI-002: Link an agent to its SPAI task in velin-agent (--task, --project)

x Link an agent to its SPAI task in velin-agent (--task, --project) !medium @velin-herdr :orchestration:

Velín's `agent start --task SPAI-NNN --project <repo>` gives the agent a task link; a later `send` that names that id then needs no new approval, and the orchestrator state flow (working, done) hangs on it. `velin-agent` accepts and ignores both options today. Store the link with the terminal (hc label) and make the approval hook and the notes use it.

## Log
- 2026-12-07 17:41 (claude-code) BRIEF (coder)
  WORKDIR=D:/01_programovani/velin-herdr/.claude/worktrees/spai-002 (branch agent/spai-002)
  ALLOWED_PATHS: agent/velin-agent.mjs, agent/control-prompt.md, CLAUDE.md (only the line about --task and --project). Nothing else.
  SCRATCH=WORKDIR/.claude/tmp
  GATE: (a) node --check agent/*.mjs; (b) the real run in step 5, every check as stated.
  HARD_CONSTRAINTS: run velin-agent as node WORKDIR/agent/velin-agent.mjs; do NOT run ./install.sh and do not touch ~/.config/herdr-app (they hold the user's installed copy). No git write commands, no spai write, no claude -p. No mocks: test with the real hc and real terminals. The terminal hc starts does not inherit the environment: pass data as arguments or hc labels. Comments in English, texts shown to the person in Czech.
  STEPS:
  1. agent start accepts --task SPAI-NNN [--project <repo>]; project defaults to the git toplevel of --cwd, else --cwd. Before anything is created run spai show <id> --project <project> --json; if it fails stop with Fail code no_task (message names the id and project). Store the link as hc labels velin.task=<id> and velin.project=<project> (more --label args of hc run). Remove --task and --project from the ignored options (--parent stays ignored).
  2. agent list shows task (the label velin.task, else null) for each agent. If hc ls --json has no labels, read them with hc get <name> --json.
  3. hook approve (the PreToolUse hook): a send <name> <text> needs no ask when the target terminal has the label velin.task and every SPAI id in the command text is that id (a text without any id passes too). Any other id, no task label, or labels that cannot be read: ask as today (fail closed). start always asks, with or without --task (a reviewer or kolega start still does not). Resolve the target with hc get <name> --json (field labels).
  4. Update agent/control-prompt.md (3-5 lines: --task, --project, the send rule) and the CLAUDE.md line that says --task and --project are ignored (SPAI-002).
  5. Real run, from WORKDIR: start tester agent tp-task with --role tester --model haiku --cwd D:/01_programovani/velin-herdr --task SPAI-002 --project D:/01_programovani/velin-herdr --notify none; then check (i) hc get tp-task --json has labels velin.task=SPAI-002 and velin.project; (ii) agent list shows task SPAI-002; (iii) pipe to node WORKDIR/agent/velin-agent.mjs hook approve a Bash call JSON with cwd D:/01_programovani/velin-herdr and command velin-agent agent send tp-task "continue SPAI-002": no output (no ask); with SPAI-005 in the text: ask; with no id in the text: no output; (iv) a send to a terminal without the label (start tp-plain without --task): ask; (v) agent start tp-bad --task SPAI-999 ... returns ok false code no_task and creates no terminal. Then hc kill and hc rm every terminal you started; hc ls --all must show none of yours.
  REPORT: changed files, the output of every check in step 5, anything you could not do. Do not commit; propose the commit: feat(agent): the task link of an agent (--task, --project)
  DONE when all five checks in step 5 pass and the cleanup is shown.
- 2026-12-07 17:58 (spai) done: db5946b merge of agent/spai-002 (3 reviews, hook matrix of 32 real cases, installed run: labels, agent list, no_task, hook on live terminals)
