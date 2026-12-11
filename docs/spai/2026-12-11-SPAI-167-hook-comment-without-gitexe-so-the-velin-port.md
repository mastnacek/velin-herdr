---
type: Todo
title: "Hook comment without git.exe so the Velin port passes PortableSourcesTest"
timestamp: 2026-12-11 12:11:17
status: done
source: claude-code
tags: [agent, coder, guard]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Komentář hooku bez git.exe, aby port Velin prošel testem PortableSourcesTest"
done_evidence: "d1e2d39, check.sh exit 0, no reviewer (comment-only diff, checked by orchestrator); Velin mvnw test exit 0"
---

# SPAI-167: Hook comment without git.exe so the Velin port passes PortableSourcesTest

x Hook comment without git.exe so the Velin port passes PortableSourcesTest @velin-herdr :agent:coder:guard:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-hook-comment (your cwd)
ALLOWED_PATHS: agent/bundled/roles/.claude/hooks/orchestrator-only-git.sh (comment line 8 only)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh green
HARD_CONSTRAINTS: change only the comment, no code; line at most 140 chars; no git write commands; end every background shell before the final report.
Why: Velin's PortableSourcesTest forbids the text .exe in shipped resources; line 8 of the hook comment says (git, git.exe, /usr/bin/git). The SPAI-162 port to Velin copies this file byte-identical, so the fix belongs here.
Steps:
1. In orchestrator-only-git.sh line 8 replace "(git, git.exe, /usr/bin/git)" with "(git, the Windows git program, a path ending in /git)". Make sure no other '.exe' text is left in any file of agent/bundled/roles (grep).
2. Run bash tools/check.sh.
Report: the changed line, grep result, gate last lines.
Commit proposal: "📝 docs(hooks): git guard comment without a Windows program name (SPAI-162 port)"

## Log
- 2026-12-11 12:39 (spai) done: d1e2d39, check.sh exit 0, no reviewer (comment-only diff, checked by orchestrator); Velin mvnw test exit 0
