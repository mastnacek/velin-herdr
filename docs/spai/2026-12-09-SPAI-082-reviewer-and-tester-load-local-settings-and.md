---
type: Todo
title: "Reviewer and tester load local settings and prompts a coder left in the worktree"
timestamp: 2026-12-09 15:48:30
status: done
source: claude-code
tags: [review, security, guard]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Recenzent a tester načtou lokální nastavení a prompty, které kodér zanechal ve worktree"
done_evidence: "38ca3ce (1d8f267), bash tools/check.sh exit 0, arch from main ok, probes: main root and subfolder no flag, worktree user,project; reviewer approved after the env fix"
---

# SPAI-082: Reviewer and tester load local settings and prompts a coder left in the worktree

x Reviewer and tester load local settings and prompts a coder left in the worktree !high @velin-herdr :review:security:guard:

<wt>/.claude/settings.local.json is ignored by git (global ignore), so a coder can drop env (NO_REVIEWER_GUARD=1), hooks or allow rules there unseen; reviewer/tester started in <wt> load it. velin-agent.mjs:178-179 also appends <cwd>/prompts/<role>.local.md to the system prompt. Fix: refuse to start reviewer/tester when <wt>/.claude/settings.local.json exists; read *.local.md only from the main repo.

## Log
- 2026-12-10 17:06 (claude-code) Review: first verdict Needs fixes on a stray commit: the new test ran git with the pre-commit hook's GIT_DIR/GIT_INDEX_FILE, committed 'init' with a.txt into the agent branch, set core.bare=true on the main repo and registered a worktree and branch 'task' there. Orchestrator restored core.bare=false, pruned the worktree, deleted 'task', rewrote the branch to one commit; the test now strips GIT_* (proved by a commit through the hook without side effects). Open minors: settingSources uses the cwd argument not role.cwd; computed twice and an empty filtered list gives --setting-sources ''; a bare-repo worktree falls back to itself in mainCheckout; tools/roles.test.mjs passes GIT_* through (read-only rev-parse only).
- 2026-12-10 17:06 (spai) done: 38ca3ce (1d8f267), bash tools/check.sh exit 0, arch from main ok, probes: main root and subfolder no flag, worktree user,project; reviewer approved after the env fix
