---
type: Todo
title: "no-shell-edit allows inline node/python writes into .claude/tmp"
timestamp: 2026-12-10 15:39:42
status: done
source: claude-code
tags: [hooks]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "no-shell-edit umožňuje inline zápisy node/python do .claude/tmp"
done_evidence: "517c78c, bash tools/check.sh exit 0, arch from main ok, 13-command probe table (all repo writes denied incl. cd and .. forms), reviewer F1-F3 fixed, F4 fixed and probed"
---

# SPAI-150: no-shell-edit allows inline node/python writes into .claude/tmp

x no-shell-edit allows inline node/python writes into .claude/tmp !low @velin-herdr :hooks:

From kolega insight SPAI-158 @jaroslav: coder-147 ran node -e with fs.writeFileSync into .claude/tmp/vh and no-shell-edit denied it (the SPAI-076 shortcut denies every inline write whatever the target), so the coder switched to the Write tool.
Fix: in .claude/hooks/repo-guard.mjs no-shell-edit, an inline node -e/--eval/-p or python -c write is allowed when every quoted path in the inline code points into .claude/tmp/ or is absolute outside the repo; otherwise denied as today. Tests in a new test file: allowed node -e writeFileSync('.claude/tmp/x.json'), python -c open('.claude/tmp/x','w'); denied the same into mods/x.js and with a variable path.

## Log
- 2026-12-10 15:55 (claude-code) Review: Needs fixes (F1 any harmless literal unlocked a computed target, F2 .. climbed out of .claude/tmp, F3 tests missed both); fixed in 0c4aeae; re-review found F4 (relative path resolved against the root, cd .claude/tmp && ... ../../mods allowed), fixed in the last commit; all verified by orchestrator probes.
- 2026-12-10 15:55 (spai) done: 517c78c, bash tools/check.sh exit 0, arch from main ok, 13-command probe table (all repo writes denied incl. cd and .. forms), reviewer F1-F3 fixed, F4 fixed and probed
