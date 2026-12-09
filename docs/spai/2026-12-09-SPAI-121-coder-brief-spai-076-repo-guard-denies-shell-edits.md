---
type: Todo
title: "Coder brief SPAI-076: repo-guard denies shell edits of repo files and of allow-gate for coder and tester"
timestamp: 2026-12-09 16:22:24
status: done
source: claude-code
tags: [agent, coder, hooks, gate]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro kodéra SPAI-076: repo-guard zamítá shell úpravy souborů v repozitáři a allow-gate pro kodéra a testera"
done_evidence: "deebf9c (5b61405, b819308), bash tools/check.sh exit 0, arch from main ok, reviewer Approve after one fix round"
---

# SPAI-121: Coder brief SPAI-076: repo-guard denies shell edits of repo files and of allow-gate for coder and tester

x Coder brief SPAI-076: repo-guard denies shell edits of repo files and of allow-gate for coder and tester !high @velin-herdr :agent:coder:hooks:gate:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-076
ALLOWED_PATHS: .claude/hooks/repo-guard.mjs, .claude/settings.json, tools/repo-guard.test.mjs (all three listed in .claude/allow-gate by the orchestrator), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh
HARD_CONSTRAINTS: the existing checks (one-line, no-code-edit, gate-files, spai-files, generated-themes, no-cd-worktree) and their tests keep their behaviour; only add. The new check applies only to CC_ROLE coder and tester; the orchestrator (CC_ROLE empty or "orchestrator") is never limited by it. No new dependencies. Do not fix relative() here (that is SPAI-116). Keep repo-guard.mjs under the 400-line arch limit. Edit files only with the Edit/Write tools, never by shell. No git writes, no spai, no claude -p.

Problem (SPAI-076, with SPAI-081 folded in): the repo-guard checks for coder and tester (gate-files, spai-files, generated-themes) run only on Edit/Write. A shell edit (sed -i, a > redirect, tee, Set-Content, node -e writeFileSync) skips them. A coder can also unlock gate files with `echo tools/check.sh >> .claude/allow-gate`, and git ignores that file. repo-guard is a guard against mistakes, not a security boundary: a simple text check is enough, it need not parse the shell.

Steps:
1. Reproduction first: add a section "no-shell-edit" to tools/repo-guard.test.mjs (use its bash() and run() helpers; role "coder", and "tester" for at least one case). Run it and keep the red output.
   Denied for coder/tester (Bash, and PowerShell for the PowerShell forms):
   - `sed -i s/a/b/ mods/x.js`, `sed -i.bak s/a/b/ mods/x.js`, `sed --in-place s/a/b/ mods/x.js`, `perl -pi -e s/a/b/ mods/x.js`
   - `echo x > mods/x.js`, `echo x >> tools/check.sh`, `cat a | tee mods/x.js`, `tee -a mods/x.js`
   - `Set-Content mods/x.js x`, `Add-Content -Path mods/x.js -Value x`, `"x" | Out-File mods/x.js` (PowerShell tool)
   - `node -e "require('fs').writeFileSync('mods/x.js','x')"`, `python -c "open('mods/x.js','w').write('x')"`
   - any command that names allow-gate: `echo tools/check.sh >> .claude/allow-gate`, `cp f .claude/allow-gate`
   Allowed for coder/tester:
   - `bash tools/check.sh > .claude/tmp/gate.txt 2>&1`, `node tools/x.test.mjs 2>/dev/null`, `echo hi >&2`, `ls > /dev/null`, `dir > NUL`, `x | Out-Null`
   - `grep -n foo mods/a.js > C:/Users/u/AppData/Local/Temp/out.txt` (absolute path outside the repo)
   - `sed -n 1,20p mods/a.js`, `node tools/robot.mjs`, `node tools/avatars/eye.mjs`
   Unchanged for the orchestrator (role ""): `echo x > mods/x.js` is allowed by this check.
2. Add the check "no-shell-edit" to .claude/hooks/repo-guard.mjs. For coder and tester, deny a Bash or PowerShell command when it:
   - names allow-gate anywhere; or
   - has sed/perl with -i (any -i form or --in-place); or
   - writes with >, >>, tee, Set-Content, Add-Content or Out-File to a target that is not /dev/null, NUL, $null, &N, a path containing .claude/tmp/, or an absolute path outside the repo root (CLAUDE_PROJECT_DIR); a target with a variable ($X, %X%) counts as in the repo; or
   - runs node -e/--eval/-p or python -c with inline code that writes a file (writeFile, appendFile, createWriteStream, open(... 'w' or 'a')).
   The deny reason names the rule and says: edit with the Edit/Write tools; put outputs in .claude/tmp.
3. Register it in .claude/settings.json under the existing "Bash|PowerShell" matcher, after no-cd-worktree. Note: from then on the check applies to your own shell commands too; write outputs only to .claude/tmp.
4. Run the test (green) and the GATE.

Report: the red output of step 1, the diff summary, the green test and GATE output, the cases you judged ambiguous and how you decided, and anything you could not do.
Commit proposal: 🔒 fix(repo-guard): deny shell edits of repo files and of allow-gate for coder and tester (SPAI-076, SPAI-081)

## Log
- 2026-12-09 16:29 (claude-code) Red run: the check is new, so on main's hook it can only fail as unknown check (exit 1, as the coder reported); my scratch copy of main failed earlier on gate-files (no git there). Gate exit 0 and arch from main ok on the branch.
- 2026-12-09 16:42 (spai) done: deebf9c (5b61405, b819308), bash tools/check.sh exit 0, arch from main ok, reviewer Approve after one fix round
