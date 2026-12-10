---
type: Todo
title: "Coder brief SPAI-131: kolega INSIGHT line carries the command to read its record"
timestamp: 2026-12-10 07:46:04
status: done
source: claude-code
tags: [agent, coder, kolega]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Coder brief SPAI-131: kolega INSIGHT line nese příkaz ke čtení svého záznamu"
done_evidence: "a1df7e4 (c853839), bash tools/check.sh exit 0, arch from main ok, red verified, reviewer Approve"
---

# SPAI-132: Coder brief SPAI-131: kolega INSIGHT line carries the command to read its record

x Coder brief SPAI-131: kolega INSIGHT line carries the command to read its record @velin-herdr :agent:coder:kolega:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-131
ALLOWED_PATHS: agent/kolega-watch.mjs, agent/insight-line.mjs (new), tools/insight-line.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2; agent/kolega-watch.mjs already has the exception R2=4 and must not exceed it). The line stays one line and still starts with "INSIGHT SPAI-NNN @<user>:" (agent/history.mjs and tools/history.test.mjs match ^INSIGHT). No other change to the watcher's behaviour (when it reports, which ids, the reported file). No new dependencies. Do not start the watcher or real agents in tests. End every background shell before the final report. No git writes, no spai, no claude -p.

Problem (SPAI-131): agent/kolega-watch.mjs:51 sends the orchestrator `INSIGHT SPAI-NNN @<user>: <title>`. The record lives in the home backlog (HOME, line 37), but ids are numbered per backlog, so SPAI-129..131 exist both in the home backlog and in velin-herdr; the orchestrator once looked the insight up in the wrong backlog.

Steps:
1. Test first: tools/insight-line.test.mjs for a new pure function in agent/insight-line.mjs, e.g. insightLine(id, user, title, home), returning `INSIGHT <id> @<user>: <title> (spai show <id> --project <home> --json)`. Cover: whitespace and newlines in the title collapse to single spaces, an empty title, a Windows home path with backslashes written with forward slashes (C:\Users\u becomes C:/Users/u), the result has no newline and starts with "INSIGHT <id> @<user>:". Run it red (the module does not exist) and keep the output.
2. Implement agent/insight-line.mjs and use it at agent/kolega-watch.mjs:51 (title as today: d.title_cs || d.title; home: HOME). Update the comment at lines 34-36 to show the new format.
3. Run the test (green) and the GATE.

Report: the red output of step 1, the diff summary, the green test and GATE output, and what you could not verify (the live line is checked by the orchestrator on the next insight).
Commit proposal: ✨ feat(kolega): INSIGHT line carries the spai show command of its record (SPAI-131)

## Log
- 2026-12-10 08:11 (spai) done: a1df7e4 (c853839), bash tools/check.sh exit 0, arch from main ok, red verified, reviewer Approve
