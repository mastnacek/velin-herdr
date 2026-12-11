---
type: Todo
title: "Spawn guard misses claude -p behind shell keywords and wrappers"
timestamp: 2026-12-09 15:48:36
status: done
source: claude-code
tags: [review, security, guard]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Spawn guard přehlíží claude -p za klíčovými slovy shellu a wrappery"
done_evidence: "fixed in SPAI-162, merge 0a7e779"
---

# SPAI-084: Spawn guard misses claude -p behind shell keywords and wrappers

x Spawn guard misses claude -p behind shell keywords and wrappers !high @velin-herdr :review:security:guard:

agent-no-spawn.sh:46,87-141 judges the first word of each segment. Allowed: { claude -p; }, if ...; then claude -p; fi, for ...; do claude -p; done, ! claude -p, pwsh -c claude, cmd /c claude, npx @anthropic-ai/claude-code -p, xargs claude -p. Fix: peel then|do|else|{|!|xargs and cmd /c, pwsh -c, powershell -c. Tests per form.

## Log
- 2026-12-11 12:00 (spai) done: fixed in SPAI-162, merge 0a7e779
