---
type: Todo
title: "Guard refuses python reading its program from stdin for coder and tester"
timestamp: 2026-12-10 13:29:10
status: done
source: claude-code
tags: [hooks, agent]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Guard odmítá, aby Python četl svůj program ze stdin pro kodéra a testera"
done_evidence: "1bddc6a (dda48db), bash tools/check.sh exit 0, arch from main ok, 12-command probe table as expected, reviewer Approve"
---

# SPAI-143: Guard refuses python reading its program from stdin for coder and tester

x Guard refuses python reading its program from stdin for coder and tester !medium @velin-herdr :hooks:agent:

From kolega insight SPAI-154 @jaroslav. Three coders in one session (SPAI-126, 133, 139) left a hung python - (Python313\python.exe -, parent a Claude Code shell) after their report; the agent stayed working and agent wait timed out until the orchestrator killed it. Likely cause: a Bash heredoc (python - <<'EOF') sent through the PowerShell tool, which has no heredoc, so python waits on stdin forever. The brief sentence 'end every background shell' did not help.
Fix: a repo-guard check (Bash and PowerShell, coder and tester) that denies python/python3/py with - or with no script argument, with the reason: write the script to .claude/tmp/<name>.py and run python on that file. Tests in a new test file: denied python -, python3 - <<'EOF', py -; allowed python .claude/tmp/x.py, python -c "print(1)", python --version, python agent/bundled/roles/scripts/kolega-read.py x.

## Log
- 2026-12-10 13:48 (claude-code) Review minor (not filed): still allowed and hanging: python -u -, python -<<EOF, FOO=1 python - (first-word/first-argument matching); named in the shortcut comment.
- 2026-12-10 13:48 (spai) done: 1bddc6a (dda48db), bash tools/check.sh exit 0, arch from main ok, 12-command probe table as expected, reviewer Approve
