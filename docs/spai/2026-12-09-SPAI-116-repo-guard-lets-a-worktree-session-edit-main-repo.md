---
type: Todo
title: "repo-guard lets a worktree session edit main-repo files by absolute path"
timestamp: 2026-12-09 16:01:33
status: todo
source: claude-code
tags: [review, security, guard, hooks]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "repo-guard umožňuje sezení worktree upravovat soubory v main-repo pomocí absolutní cesty"
---

# SPAI-116: repo-guard lets a worktree session edit main-repo files by absolute path

. repo-guard lets a worktree session edit main-repo files by absolute path !high @velin-herdr :review:security:guard:hooks:

Replaces SPAI-055 (same findings, priority raised: a confirmed guard bypass, see kolega insight SPAI-131 @jaroslav).
.claude/hooks/repo-guard.mjs:
- F3 (security): relative() (lines 20-25) resolves against CLAUDE_PROJECT_DIR and returns "" for paths outside it, which every check allows. Proven 2026-12-09: with CC_ROLE=coder in a worktree, Edit of D:/01_programovani/velin-herdr/tools/check.sh and docs/spai/x.md is allowed. Fix: resolve against the main checkout too (git common dir) and deny paths outside the worktree for coder/tester.
- no-code-edit is case-sensitive (line 52): MODS/x.js passes on Windows. Compare lowercase.
- F1: one-line scans from the velin-agent match to the end of the command, so a later quoted multi-line argument (e.g. && git commit -m with a newline) is denied falsely. Stop at the first unquoted ; & or |.
- no-cd-worktree misses -Path:value and more than one switch before the path.
Add a repo-guard test per case.
