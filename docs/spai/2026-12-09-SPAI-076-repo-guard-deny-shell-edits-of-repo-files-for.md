---
type: Todo
title: "repo-guard: deny shell edits of repo files for coder and tester"
timestamp: 2026-12-09 14:42:42
status: done
source: claude-code
tags: [hooks, gate]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "repo-guard: zakázat shell úpravy souborů repozitáře pro coder a tester"
done_evidence: "deebf9c (5b61405, b819308), bash tools/check.sh exit 0, arch from main ok, reviewer Approve after one fix round"
---

# SPAI-076: repo-guard: deny shell edits of repo files for coder and tester

x repo-guard: deny shell edits of repo files for coder and tester !medium @velin-herdr :hooks:gate:

Insight SPAI-120 @jaroslav: the coder of SPAI-072 edited files twice with a script (node, sed -i) although its role allows only Edit/Write (Velín coder.md, item 10). Nothing enforces the rule, and a shell edit skips the Edit hooks, so it also bypasses the gate-files guard (SPAI-061).

## Plan
- [ ] A Bash/PowerShell check in .claude/hooks/repo-guard.mjs for coder and tester: deny sed -i, perl -i, a > or >> redirect, tee, Set-Content, Out-File, and node -e / python -c that write a file, when the target is in the repo outside .claude/tmp.
- [ ] Let generators run as scripts (node tools/robot.mjs, node tools/avatars/eye.mjs) and output into .claude/tmp.
- [ ] Tests in tools/repo-guard.test.mjs: each denied form, each allowed one; a guard against mistakes, not a security boundary.

## Log
- 2026-12-09 16:17 (claude-code) Folded in SPAI-081 (user decision 2026-12-09): a coder can unlock gate files by writing .claude/allow-gate through Bash (echo tools/check.sh >> .claude/allow-gate); the file is gitignored so no diff shows it. Deny any shell command of coder/tester that names allow-gate, with a test.
- 2026-12-09 16:42 (spai) done: deebf9c (5b61405, b819308), bash tools/check.sh exit 0, arch from main ok, reviewer Approve after one fix round
