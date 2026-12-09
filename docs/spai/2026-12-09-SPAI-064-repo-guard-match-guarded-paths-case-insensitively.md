---
type: Todo
title: "repo-guard: match guarded paths case-insensitively"
timestamp: 2026-12-09 09:52:17
status: done
source: claude-code
tags: [agent, coder, hooks, gate]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "repo-guard: porovnávat chráněné cesty bez ohledu na velikost písmen"
done_evidence: "c463233 (15ef6e8, 5eee5fb), check.sh exit 0, arch ok, red run on main confirmed, reviewer Approve"
---

# SPAI-064: repo-guard: match guarded paths case-insensitively

x repo-guard: match guarded paths case-insensitively @velin-herdr :agent:coder:hooks:gate:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-062
ALLOWED_PATHS: .claude/hooks/repo-guard.mjs, tools/repo-guard.test.mjs, tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (green)
HARD_CONSTRAINTS:
- Change only the path matching. Do not change which files are guarded, the deny messages, or how .claude/allow-gate is read.
- .claude/allow-gate itself must stay gated, whatever its letter case.
- No git write commands, no claude -p, no SPAI writes.

Context (SPAI-062, review finding F1 of SPAI-061): .claude/hooks/repo-guard.mjs compares the repo-relative path case-sensitively, but the Windows filesystem ignores case. A coder Edit on Tools/check.sh or .Claude/settings.json passes the gate-files guard. The same applies to the spai-files check (docs/spai/) and the generated-themes check (themes/velin-*.json).

Steps:
1. In tools/repo-guard.test.mjs add the failing cases first: gate-files denies a coder Edit on Tools/check.sh, TOOLS/arch.test.mjs, .Claude/settings.json and .GITHOOKS/pre-commit; a listed path in .claude/allow-gate still allows the edit when the edit uses other letter case (e.g. allow-gate lists tools/check.sh, the edit is Tools/check.sh); .Claude/Allow-Gate stays denied even when listed; spai-files denies Docs/SPAI/x.md; generated-themes denies Themes/Velin-dark.json. Run the test and keep the red output.
2. Fix it in one place: compare a lowercased path in the guarded-path tests and in the allow-list lookup (lowercase the allow-gate lines too). Keep the original path in the deny message.
3. Run the gate.

Report: the red test output from step 1, the diff summary, the gate output tail, anything you skipped.
Commit proposal: 🐛 fix(hooks): repo-guard matches guarded paths case-insensitively (SPAI-062)

## Log
- 2026-12-09 09:57 (claude-code) Review F1 (new bypass: worktree prefix stripped case-sensitively) fixed in 5eee5fb, re-review Approve.
- 2026-12-09 09:57 (spai) done: c463233 (15ef6e8, 5eee5fb), check.sh exit 0, arch ok, red run on main confirmed, reviewer Approve
