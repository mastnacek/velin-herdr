---
type: Todo
title: "Git itself refuses agents changes to main and pushes"
timestamp: 2026-12-11 12:21:34
status: todo
source: claude-code
tags: [security, guard]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Git sám o sobě odmítá změny agentů v main a pushování"
---

# SPAI-168: Git itself refuses agents changes to main and pushes

. Git itself refuses agents changes to main and pushes !medium @velin-herdr :security:guard:

User decision 2026-12-11 (SPAI-182 @jaroslav): text guards that parse shell commands are mistake guards; the real boundary for git must not parse text. Install git hooks in the shared .git of the repo (core.hooksPath stays .githooks, so add them there): reference-transaction denies, for a process with CC_ROLE set to an agent role (not orchestrator), every update of refs/heads/main (and refs/heads/* other than agent/<task> of its own worktree), tags, and deletion of branches; pre-push denies every push when CC_ROLE is an agent role. Whatever the spelling (git.exe, aliases, scripts, xargs), git runs the hook itself.
Check: CC_ROLE reaches git through the environment of the agent's shell; an agent that unsets CC_ROLE (env -u CC_ROLE git ...) would pass, so the text guard keeps denying env -u CC_ROLE / unset CC_ROLE as a cheap second layer, or the hook uses a marker the agent cannot change (to be designed in the brief).
Port: Velin repo the same way. Tests: temp repo, a ref update to main with CC_ROLE=coder denied, on agent/x allowed, orchestrator allowed.
