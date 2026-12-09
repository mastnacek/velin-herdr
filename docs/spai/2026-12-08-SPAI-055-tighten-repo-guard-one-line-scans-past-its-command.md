---
type: Todo
title: "Tighten repo-guard: one-line scans past its command, no-code-edit allows main-checkout paths from a worktree session"
timestamp: 2026-12-08 14:22:22
status: cancelled
source: claude-code
tags: [orchestration, hooks]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'z'
lang: en
title_cs: "Zpřísnit repo-guard: jednořádkové skeny procházejí za svůj příkaz, no-code-edit umožňuje cesty main-checkout ze sezení worktree"
---

# SPAI-055: Tighten repo-guard: one-line scans past its command, no-code-edit allows main-checkout paths from a worktree session

z Tighten repo-guard: one-line scans past its command, no-code-edit allows main-checkout paths from a worktree session !low @velin-herdr :orchestration:hooks:

Minor review findings of SPAI-054 (.claude/hooks/repo-guard.mjs):
- F1 one-line scans from the velin-agent match to the end of the command, so a later quoted multi-line argument (e.g. && git commit -m with a newline) is denied falsely. Stop at the first unquoted ; & or |.
- F3 relative() returns empty for paths outside CLAUDE_PROJECT_DIR, so a session started in a worktree may edit the main checkout's mods/ by absolute path. Also strip the main checkout root.
- no-cd-worktree misses -Path:value and more than one switch before the path.

## Log
- 2026-12-09 15:50 (claude-code) Deep review 2026-12-09 confirmed F3 again (repo-guard.mjs:20-25): with CC_ROLE=coder in a worktree, Edit of D:/01_programovani/velin-herdr/tools/check.sh and docs/spai/x.md is allowed. Should be high, not low. Also: no-code-edit is case-sensitive (MODS/x.js passes, line 52); compare lowercase.
- 2026-12-09 16:01 (claude-code) Replaced by SPAI-116 (same findings, priority high; user decision 2026-12-09 after kolega insight SPAI-131 @jaroslav).
