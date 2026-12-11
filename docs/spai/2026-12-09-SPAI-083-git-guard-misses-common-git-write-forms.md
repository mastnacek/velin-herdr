---
type: Todo
title: "Git guard misses common git write forms"
timestamp: 2026-12-09 15:48:33
status: done
source: claude-code
tags: [review, security, guard]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Git guard přehlíží běžné zápisové formy git"
done_evidence: "fixed in SPAI-162, merge 0a7e779"
---

# SPAI-083: Git guard misses common git write forms

x Git guard misses common git write forms !high @velin-herdr :review:security:guard:

orchestrator-only-git.sh:166-176 allows: git -C "D:/a b" commit, git.exe commit, /usr/bin/git commit, git<TAB>commit, newline before git, git merge, git reset --hard, git update-ref, git commit-tree, git branch -f main (worktree shares refs with main). Fix: tokenize like kolega-guard and allow only read-only git subcommands for agents. Tests per form.

## Log
- 2026-12-11 12:00 (spai) done: fixed in SPAI-162, merge 0a7e779
