---
type: Todo
title: "Git itself refuses agents changes to main and pushes"
timestamp: 2026-12-11 12:21:34
status: done
source: claude-code
tags: [security, guard]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Git sám o sobě odmítá změny agentů v main a pushování"
done_evidence: "ed736fb (SPAI-175), core.hooksPath absolute"
---

# SPAI-168: Git itself refuses agents changes to main and pushes

x Git itself refuses agents changes to main and pushes !medium @velin-herdr :security:guard:

User decision 2026-12-11 (SPAI-182 @jaroslav): text guards that parse shell commands are mistake guards; the real boundary for git must not parse text. Install git hooks in the shared .git of the repo (core.hooksPath stays .githooks, so add them there): reference-transaction denies, for a process with CC_ROLE set to an agent role (not orchestrator), every update of refs/heads/main (and refs/heads/* other than agent/<task> of its own worktree), tags, and deletion of branches; pre-push denies every push when CC_ROLE is an agent role. Whatever the spelling (git.exe, aliases, scripts, xargs), git runs the hook itself.
Check: CC_ROLE reaches git through the environment of the agent's shell; an agent that unsets CC_ROLE (env -u CC_ROLE git ...) would pass, so the text guard keeps denying env -u CC_ROLE / unset CC_ROLE as a cheap second layer, or the hook uses a marker the agent cannot change (to be designed in the brief).
Port: Velin repo the same way. Tests: temp repo, a ref update to main with CC_ROLE=coder denied, on agent/x allowed, orchestrator allowed.

## Log
- 2026-12-11 17:01 (claude-code) Design decision 2026-12-11 (automode): two markers, either one makes the process an agent: CC_ROLE set to a role other than orchestrator, or the repository being written is an agent worktree (its toplevel under <main>/.claude/worktrees/). In an agent worktree only refs/heads/agent/<its own task> may move; refs/heads/main, other branches, tags and branch deletion are denied; pre-push denies always for an agent. The orchestrator (CC_ROLE=orchestrator or unset, in the main checkout) is not limited; its commits on an agent branch through git -C <wt> must still pass. core.hooksPath becomes the absolute path of the main checkout's .githooks (set by the orchestrator after the merge), so a worktree cannot run its own edited hooks. agent-no-spawn.sh denies env -u CC_ROLE, unset CC_ROLE, CC_ROLE= for agents (cheap second layer, text guard). Not a hard boundary: an agent that both clears CC_ROLE and writes the main checkout through git -C passes; stated in the hook header.
- 2026-12-11 17:18 (claude-code) Done via SPAI-175 in velin-herdr. Velin repo has no git hooks (core.hooksPath unset): installing them there is left to the Velin orchestrator (separate task in Velin's backlog if wanted).
- 2026-12-11 17:18 (spai) done: ed736fb (SPAI-175), core.hooksPath absolute
