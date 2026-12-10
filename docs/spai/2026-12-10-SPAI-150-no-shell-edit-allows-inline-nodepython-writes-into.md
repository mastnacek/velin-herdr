---
type: Todo
title: "no-shell-edit allows inline node/python writes into .claude/tmp"
timestamp: 2026-12-10 15:39:42
status: todo
source: claude-code
tags: [hooks]
facets:
  priority: low
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "no-shell-edit umožňuje inline zápisy node/python do .claude/tmp"
---

# SPAI-150: no-shell-edit allows inline node/python writes into .claude/tmp

. no-shell-edit allows inline node/python writes into .claude/tmp !low @velin-herdr :hooks:

From kolega insight SPAI-158 @jaroslav: coder-147 ran node -e with fs.writeFileSync into .claude/tmp/vh and no-shell-edit denied it (the SPAI-076 shortcut denies every inline write whatever the target), so the coder switched to the Write tool.
Fix: in .claude/hooks/repo-guard.mjs no-shell-edit, an inline node -e/--eval/-p or python -c write is allowed when every quoted path in the inline code points into .claude/tmp/ or is absolute outside the repo; otherwise denied as today. Tests in a new test file: allowed node -e writeFileSync('.claude/tmp/x.json'), python -c open('.claude/tmp/x','w'); denied the same into mods/x.js and with a variable path.
