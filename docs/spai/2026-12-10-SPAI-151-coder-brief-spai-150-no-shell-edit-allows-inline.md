---
type: Todo
title: "Coder brief SPAI-150: no-shell-edit allows inline node/python writes into .claude/tmp"
timestamp: 2026-12-10 15:41:47
status: done
source: claude-code
tags: [agent, coder, hooks]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Coder brief SPAI-150: no-shell-edit umožňuje inline zápisy node/python do .claude/tmp"
done_evidence: "517c78c, bash tools/check.sh exit 0, arch from main ok, 13-command probe table (all repo writes denied incl. cd and .. forms), reviewer F1-F3 fixed, F4 fixed and probed"
---

# SPAI-151: Coder brief SPAI-150: no-shell-edit allows inline node/python writes into .claude/tmp

x Coder brief SPAI-150: no-shell-edit allows inline node/python writes into .claude/tmp @velin-herdr :agent:coder:hooks:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-150
ALLOWED_PATHS: .claude/hooks/repo-guard.mjs (listed in .claude/allow-gate by the orchestrator), tools/repo-guard-inline.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (tools/repo-guard.test.mjs and the other repo-guard tests stay green unchanged)
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2). Change only the inline-write part of no-shell-edit; every other rule and check keeps its behaviour. Edit files only with the Edit/Write tools. No new dependencies. End every background shell before the final report. No git writes, no spai, no claude -p.

Problem (SPAI-150): in .claude/hooks/repo-guard.mjs no-shell-edit (lines 143-144) an inline `node -e/--eval/-p` or `python -c` that writes a file is denied whatever the target. Coder-147 ran node -e with fs.writeFileSync into .claude/tmp/vh (the allowed scratch) and was denied (kolega insight SPAI-158 @jaroslav).

Rule: such an inline write is allowed when every quoted string in the inline code that looks like a path (contains / or \ or a file extension) points into .claude/tmp/ or is an absolute path outside the repo root (the same test the check already uses for redirect targets); it stays denied when any such path is in the repo, when the target is not a quoted literal (a variable or an expression), or when no path literal is found.

Steps:
1. Tests first in tools/repo-guard-inline.test.mjs (run the hook as a child process like tools/repo-guard.test.mjs; role coder, tools Bash and PowerShell):
   - allowed: node -e "require('fs').writeFileSync('.claude/tmp/x.json','{}')", node -e "require('fs').writeFileSync('C:/Users/u/AppData/Local/Temp/x.txt','a')", python -c "open('.claude/tmp/x.txt','w').write('a')";
   - denied: node -e "require('fs').writeFileSync('mods/x.js','x')", node -e "require('fs').writeFileSync(p,'x')" (variable), node -e "require('fs').writeFileSync('.claude/tmp/a','x');require('fs').appendFileSync('shared/b.js','x')" (one path in the repo), python -c "open('mods/x.js','w').write('a')".
   Run it red and keep the output.
2. Change the inline-write part accordingly; keep the comment that states the shortcut up to date.
3. Run the new test, the existing repo-guard tests and the GATE.

Report: the red output of step 1, the diff summary, the green tests and GATE output, and anything you could not do.
Commit proposal: 🐛 fix(repo-guard): inline node/python writes into .claude/tmp are allowed (SPAI-150)

## Log
- 2026-12-10 15:55 (spai) done: 517c78c, bash tools/check.sh exit 0, arch from main ok, 13-command probe table (all repo writes denied incl. cd and .. forms), reviewer F1-F3 fixed, F4 fixed and probed
