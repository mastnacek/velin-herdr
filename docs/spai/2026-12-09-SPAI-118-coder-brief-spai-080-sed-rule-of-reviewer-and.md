---
type: Todo
title: "Coder brief SPAI-080: sed rule of reviewer and kolega guards allows -e and -i"
timestamp: 2026-12-09 16:06:50
status: done
source: claude-code
tags: [agent, coder, security, guard]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručný přehled pro SPAI-080: pravidlo sed pro recenzenta a kolega guards povoluje -e a -i"
done_evidence: "d9565f1 (bc51e05), bash tools/check.sh exit 0, red 16/16 on main verified, reviewer Approve"
---

# SPAI-118: Coder brief SPAI-080: sed rule of reviewer and kolega guards allows -e and -i

x Coder brief SPAI-080: sed rule of reviewer and kolega guards allows -e and -i !high @velin-herdr :agent:coder:security:guard:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-080
ALLOWED_PATHS: agent/bundled/roles/.claude/hooks/reviewer-guard.sh, agent/bundled/roles/.claude/hooks/kolega-guard.sh, tools/guard-sed.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (runs every tools/*.test.mjs, the new test included)
HARD_CONSTRAINTS: change only chk_sed in the two hooks; every other rule, message format and the fail-closed behaviour stay as they are. No new dependencies (node, bash and python3/python only). The test must never run sed itself: it only feeds the hook a command as JSON. No git writes, no spai, no claude -p.

Problem (SPAI-080): chk_sed in reviewer-guard.sh (line 166) and kolega-guard.sh (line 284) checks only args[0] == "-n" and the script args[1]. Further arguments are not checked for options, so `sed -n 1p -e '1e touch x' f` and `sed -n 1p -i f` are allowed. GNU sed `e` runs a shell command and `-i` rewrites the file. The kolega check passes args[2:] to check() as paths, and "-e" resolves inside its read root.

Steps:
1. Reproduction first: write tools/guard-sed.test.mjs. It runs each hook with bash (`bash <hook>`), env CC_ROLE=reviewer or CC_ROLE=kolega (for kolega also KOLEGA_HOME=<SCRATCH>/home with a file under <SCRATCH>/home/.claude/projects/), input {"tool_name":"Bash","tool_input":{"command":...},"cwd":...} on stdin, and reads hookSpecificOutput.permissionDecision ("deny", or no output = allowed). Cases for both hooks:
   - allowed: `sed -n 5p <file>`, `sed -n 1,20p <file>`, `sed -n '1,$p' <file> | head -3`
   - denied: `sed -n 1p -e '1e touch x' <file>`, `sed -n 1p -i <file>`, `sed -n 1p --in-place <file>`, `sed -n 1p --expression=1e <file>`, `sed -n 1p -f s.sed <file>`, `sed -n 1p -- <file>`, `sed -n 1p -s <file>`, `sed -n 1p -E <file>`
   Run it and keep its red output (the denied cases fail today).
2. Fix chk_sed in both hooks: after `-n <script>` accept only arguments that do not start with "-" (kolega keeps its path check on each of them). Keep the deny message style of each hook.
3. Run the test (green) and the GATE.

Report: the red output of step 1, the diff summary, the green test and GATE output, and anything you could not do.
Commit proposal: 🔒 fix(guards): sed rule of reviewer and kolega guards accepts no options after the script (SPAI-080)

## Log
- 2026-12-09 16:12 (spai) done: d9565f1 (bc51e05), bash tools/check.sh exit 0, red 16/16 on main verified, reviewer Approve
