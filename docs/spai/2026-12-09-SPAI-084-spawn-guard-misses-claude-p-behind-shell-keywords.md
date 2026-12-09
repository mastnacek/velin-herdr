---
type: Todo
title: "Spawn guard misses claude -p behind shell keywords and wrappers"
timestamp: 2026-12-09 15:48:36
status: todo
source: claude-code
tags: [review, security, guard]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: '.'
lang: en
title_cs: "Spawn guard přehlíží claude -p za klíčovými slovy shellu a wrappery"
---

# SPAI-084: Spawn guard misses claude -p behind shell keywords and wrappers

. Spawn guard misses claude -p behind shell keywords and wrappers !high @velin-herdr :review:security:guard:

agent-no-spawn.sh:46,87-141 judges the first word of each segment. Allowed: { claude -p; }, if ...; then claude -p; fi, for ...; do claude -p; done, ! claude -p, pwsh -c claude, cmd /c claude, npx @anthropic-ai/claude-code -p, xargs claude -p. Fix: peel then|do|else|{|!|xargs and cmd /c, pwsh -c, powershell -c. Tests per form.
