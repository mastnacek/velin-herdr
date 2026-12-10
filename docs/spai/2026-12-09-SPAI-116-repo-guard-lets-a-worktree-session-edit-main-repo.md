---
type: Todo
title: "repo-guard lets a worktree session edit main-repo files by absolute path"
timestamp: 2026-12-09 16:01:33
status: done
source: claude-code
tags: [review, security, guard, hooks]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "repo-guard umožňuje sezení worktree upravovat soubory v main-repo pomocí absolutní cesty"
done_evidence: "fbc9ee5 (a681881, fe7b049), bash tools/check.sh exit 0, arch from main ok, probe tables: main checkout and other worktrees denied via Edit and shell, own worktree and temp allowed; reviewer Approve after one fix round"
---

# SPAI-116: repo-guard lets a worktree session edit main-repo files by absolute path

x repo-guard lets a worktree session edit main-repo files by absolute path !high @velin-herdr :review:security:guard:hooks:

Replaces SPAI-055 (same findings, priority raised: a confirmed guard bypass, see kolega insight SPAI-131 @jaroslav).
.claude/hooks/repo-guard.mjs:
- F3 (security): relative() (lines 20-25) resolves against CLAUDE_PROJECT_DIR and returns "" for paths outside it, which every check allows. Proven 2026-12-09: with CC_ROLE=coder in a worktree, Edit of D:/01_programovani/velin-herdr/tools/check.sh and docs/spai/x.md is allowed. Fix: resolve against the main checkout too (git common dir) and deny paths outside the worktree for coder/tester.
- no-code-edit is case-sensitive (line 52): MODS/x.js passes on Windows. Compare lowercase.
- F1: one-line scans from the velin-agent match to the end of the command, so a later quoted multi-line argument (e.g. && git commit -m with a newline) is denied falsely. Stop at the first unquoted ; & or |.
- no-cd-worktree misses -Path:value and more than one switch before the path.
Add a repo-guard test per case.

## Log
- 2026-12-10 16:48 (claude-code) Review: Needs fixes (F1 regression, a second velin-agent send was not scanned; F2 Git Bash /d/... and //?/ paths escaped the worktree rule through the shell), fixed in fe7b049, re-review Approve. Open minor (not filed): the Edit path's norm() does not strip //?/ (the Edit tool does not send that form). Scope added by the orchestrator: the same main-checkout hole in no-shell-edit outside().
- 2026-12-10 16:48 (spai) done: fbc9ee5 (a681881, fe7b049), bash tools/check.sh exit 0, arch from main ok, probe tables: main checkout and other worktrees denied via Edit and shell, own worktree and temp allowed; reviewer Approve after one fix round
