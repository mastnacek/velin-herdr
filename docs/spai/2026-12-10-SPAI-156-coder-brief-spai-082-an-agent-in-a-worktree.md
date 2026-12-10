---
type: Todo
title: "Coder brief SPAI-082: an agent in a worktree ignores local settings and local prompts the worktree may carry"
timestamp: 2026-12-10 16:53:47
status: done
source: claude-code
tags: [agent, coder, security]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro kodéra SPAI-082: agent ve worktree ignoruje lokální nastavení a lokální prompty, které může worktree obsahovat"
done_evidence: "38ca3ce (1d8f267), bash tools/check.sh exit 0, arch from main ok, probes: main root and subfolder no flag, worktree user,project; reviewer approved after the env fix"
---

# SPAI-156: Coder brief SPAI-082: an agent in a worktree ignores local settings and local prompts the worktree may carry

x Coder brief SPAI-082: an agent in a worktree ignores local settings and local prompts the worktree may carry !high @velin-herdr :agent:coder:security:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-082
ALLOWED_PATHS: agent/velin-agent.mjs, agent/project-layer.mjs, tools/worktree-launch.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2). agent/velin-agent.mjs has the exceptions R1=723 and R2=12 and must not grow past them: put helpers in agent/project-layer.mjs; do not delete comments to make room. Do not start agents or claude; tests run `node agent/velin-agent.mjs argv <role>` in a temporary git repo with a worktree (git init, a commit, git worktree add) and a temporary VELIN_HOME. No new dependencies. End every background shell before the final report. No git writes in this repo, no spai, no claude -p.

Problem (SPAI-082): a coder works in <main>/.claude/worktrees/<task>, and later a reviewer or tester is started in the same worktree. Two files there are invisible in the diff the orchestrator checks, yet change the next agent:
- <wt>/.claude/settings.local.json is ignored by git, so a coder can leave env (NO_REVIEWER_GUARD=1), hooks or allow rules there; Claude Code loads it for any session started in <wt> (setting source "local").
- plan() in agent/velin-agent.mjs (about line 167) appends <cwd>/prompts/<role>.local.md to the role's system prompt, read from the worktree.

Rule: when launch/argv runs in a git worktree (its main checkout, mainCheckout(cwd) from agent/project-layer.mjs, differs from cwd):
- the "local" setting source is never loaded: without role.settingSources pass `--setting-sources user,project`; with role.settingSources pass that list without "local";
- prompts/<role>.local.md is read from the main checkout, never from the worktree.
In the main checkout itself nothing changes.

Steps:
1. Tests first in tools/worktree-launch.test.mjs: in a temporary repo with a worktree, `argv coder` (and `argv reviewer`) run with cwd = the worktree gives --setting-sources without "local"; a role with settingSources ["user","project","local"] in a fixture user layer gives "user,project"; a prompts/coder.local.md that exists only in the worktree is not in the rules file the argv names, and one in the main checkout is; run in the main checkout, the argv has no --setting-sources added and reads the main checkout's local prompt as today. Run it red and keep the output.
2. Implement it (a small helper in agent/project-layer.mjs, a few lines in plan()).
3. Run the test and the GATE.

Report: the red output of step 1, the diff summary, the green test and GATE output, and anything you could not do (the orchestrator checks a real reviewer start).
Commit proposal: 🔒 fix(agent): an agent in a worktree loads no local settings or local prompt from it (SPAI-082)

## Log
- 2026-12-10 17:06 (spai) done: 38ca3ce (1d8f267), bash tools/check.sh exit 0, arch from main ok, probes: main root and subfolder no flag, worktree user,project; reviewer approved after the env fix
