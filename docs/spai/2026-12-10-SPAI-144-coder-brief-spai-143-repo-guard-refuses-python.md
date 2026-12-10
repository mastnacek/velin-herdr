---
type: Todo
title: "Coder brief SPAI-143: repo-guard refuses python reading its program from stdin for coder and tester"
timestamp: 2026-12-10 13:41:43
status: done
source: claude-code
tags: [agent, coder, hooks]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručný popis pro SPAI-143: repo-guard odmítá čtení python programu ze stdin pro coder a tester"
done_evidence: "1bddc6a (dda48db), bash tools/check.sh exit 0, arch from main ok, 12-command probe table as expected, reviewer Approve"
---

# SPAI-144: Coder brief SPAI-143: repo-guard refuses python reading its program from stdin for coder and tester

x Coder brief SPAI-143: repo-guard refuses python reading its program from stdin for coder and tester @velin-herdr :agent:coder:hooks:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-143
ALLOWED_PATHS: .claude/hooks/repo-guard.mjs, .claude/settings.json (both listed in .claude/allow-gate by the orchestrator), tools/repo-guard-python.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2). Existing checks and their tests keep their behaviour; only add. The new check applies only to CC_ROLE coder and tester. Never run python without a script yourself while testing (that is the hang this task prevents): the tests only feed the hook a command as JSON. Edit files only with the Edit/Write tools. No new dependencies. End every background shell before the final report. No git writes, no spai, no claude -p.

Problem (SPAI-143): three coders in one session left a hung `python -` (the program read from stdin) after their report, likely a Bash heredoc (`python - <<'EOF'`) sent through the PowerShell tool, which has no heredoc; the agent then stays "working" and the orchestrator's wait times out.

Steps:
1. Tests first in tools/repo-guard-python.test.mjs (run .claude/hooks/repo-guard.mjs as a child process like tools/repo-guard.test.mjs does; roles coder and tester, tools Bash and PowerShell):
   - denied: `python -`, `python3 - <<'EOF'` (with a body and EOF on later lines), `py -`, `python` alone, `python.exe -`, `C:/Python313/python.exe -`, `cd x && python -`.
   - allowed: `python .claude/tmp/x.py`, `python3 tools/a.py --flag`, `python -c "print(1)"`, `python -m json.tool f.json`, `python --version`, `python -V`, `echo 1 | python -` (stdin comes from the pipe), `python agent/bundled/roles/scripts/kolega-read.py t.jsonl 1 2`.
   - unchanged for the orchestrator (role ""): `python -` is allowed.
   Run it red (the check does not exist yet) and keep the output.
2. Add the check "no-stdin-python" to .claude/hooks/repo-guard.mjs: for coder and tester, per command segment (split on ; & | and newlines, like the file's other text checks), deny when the program word is python, python3 or py (any path, any .exe) and its first argument is "-" or there is no argument at all, unless the segment is fed by a pipe from a previous segment. Reason: "no-stdin-python: python waiting on stdin hangs the agent; write the script to .claude/tmp/<name>.py and run python on that file."
3. Register it in .claude/settings.json under the existing "Bash|PowerShell" matcher, after no-shell-edit.
4. Run the test (green) and the GATE.

Report: the red output of step 1, the diff summary, the green test and GATE output, the cases you judged ambiguous, and anything you could not do.
Commit proposal: 🐛 fix(repo-guard): refuse python reading its program from stdin for coder and tester (SPAI-143)

## Log
- 2026-12-10 13:48 (spai) done: 1bddc6a (dda48db), bash tools/check.sh exit 0, arch from main ok, 12-command probe table as expected, reviewer Approve
