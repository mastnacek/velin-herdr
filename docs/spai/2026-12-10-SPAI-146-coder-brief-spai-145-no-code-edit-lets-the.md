---
type: Todo
title: "Coder brief SPAI-145: no-code-edit lets the orchestrator make small edits on main"
timestamp: 2026-12-10 14:46:52
status: done
source: claude-code
tags: [agent, coder, hooks]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručný popis pro SPAI-145: no-code-edit umožňuje orchestrátoru provádět drobné úpravy v main"
done_evidence: "22d1435, bash tools/check.sh exit 0, arch from main ok, probes allow mods/shared 1-line edit, deny guard scripts, arch-exceptions, tests; reviewer Approve"
---

# SPAI-146: Coder brief SPAI-145: no-code-edit lets the orchestrator make small edits on main

x Coder brief SPAI-145: no-code-edit lets the orchestrator make small edits on main @velin-herdr :agent:coder:hooks:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-145
ALLOWED_PATHS: .claude/hooks/repo-guard.mjs (listed in .claude/allow-gate by the orchestrator), tools/repo-guard-small-edit.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (tools/repo-guard.test.mjs must stay green unchanged)
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2). Do not edit tools/repo-guard.test.mjs or .claude/settings.json; every other check keeps its behaviour. Edit files only with the Edit/Write tools. No new dependencies. End every background shell before the final report. No git writes, no spai, no claude -p.

Goal (SPAI-145, user decision 2026-12-10): the orchestrator may make trivial code changes itself (a few lines, no new logic) on main; CLAUDE.md already says so. The hook check no-code-edit in .claude/hooks/repo-guard.mjs (lines 49-55) still denies every orchestrator Edit/Write of code paths.

Rules for no-code-edit (orchestrator only; coder and tester are not affected by this check):
- Allow an Edit whose old_string and new_string each have at most 5 lines, and a MultiEdit whose every edit does.
- Keep denying: Write and NotebookEdit of code paths; larger edits; an Edit without old_string/new_string (size unknown; tools/repo-guard.test.mjs sends such inputs and expects a deny); any path inside a worktree (the raw file path contains .claude/worktrees/, because relative() strips that prefix: never edit a coder's tree); and the gate and guard files always, whatever the size: tools/check.sh, tools/arch.test.mjs, .githooks/, .claude/hooks/.
- The deny reason still contains the word "coder" (the existing test matches /coder/) and names the limit, e.g. "Small edits only (at most 5 lines, no worktree, no gate or guard file): give this change to a coder (CLAUDE.md, Orchestrace)."

Steps:
1. Tests first in tools/repo-guard-small-edit.test.mjs (run the hook as a child process like tools/repo-guard.test.mjs; role "" and "orchestrator"): allowed: a 1-line Edit of mods/x.js, a 5-line Edit of shared/y.js, a MultiEdit of two 2-line edits; denied: a 6-line Edit, a Write of mods/x.js, an Edit without old_string, a 1-line Edit of tools/check.sh, of .claude/hooks/repo-guard.mjs, of .githooks/pre-commit, and of <root>/.claude/worktrees/t/mods/a.js; coder role: a 1-line Edit of mods/x.js gives no deny from this check. Run it red and keep the output.
2. Change no-code-edit accordingly.
3. Run the new test, tools/repo-guard.test.mjs (unchanged, green) and the GATE.

Report: the red output of step 1, the diff summary, the green tests and GATE output, and anything you could not do.
Commit proposal: 🔧 chore(repo-guard): the orchestrator may make small edits on main (SPAI-145)

## Log
- 2026-12-10 15:37 (spai) done: 22d1435, bash tools/check.sh exit 0, arch from main ok, probes allow mods/shared 1-line edit, deny guard scripts, arch-exceptions, tests; reviewer Approve
