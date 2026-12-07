---
type: Todo
title: "Brief: the approval and no-spawn hooks must not fire on paths that contain velin"
timestamp: 2026-12-07 22:52:48
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: hooky pro schválení a no-spawn se nesmí spustit na cestách, které obsahují velin"
done_evidence: "31a860b, tools/*.test.mjs ok (hooks 22 cases), install check OK, status errors []"
---

# SPAI-036: Brief: the approval and no-spawn hooks must not fire on paths that contain velin

x Brief: the approval and no-spawn hooks must not fire on paths that contain velin @velin-herdr :agent:coder:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-034
ALLOWED_PATHS: agent/velin-agent.mjs, tools/hooks.test.mjs (new)
SCRATCH: WORKDIR/.claude/tmp
GATE: node --check agent/velin-agent.mjs; node tools/hooks.test.mjs; every other tools/*.test.mjs still passes
HARD_CONSTRAINTS: no git write commands; do not start agents; do not run install.sh; comments in English; no other files. Both hooks stay guards against mistakes, not security boundaries: keep that comment.

Context: SPAI-034 and point (1) of SPAI-014 have one cause. approveHook() gates every line that matches the bare word velin (\bvelin\b also matches inside velin-herdr and in a path such as D:/01_programovani/velin/docs); a gated line with $, | or ; cannot be tokenized and the user is asked. NO_SPAWN_AGENT in noSpawnHook() has the same false positive and denies a reviewer's read-only git ... velin-herdr ... grep 'agent end'. Point (2) of SPAI-014 (rg 'hc run' docs) is out of scope.

Steps:
1. Write tools/hooks.test.mjs first, in the style of the other tools/*.test.mjs (node:assert, plain node). Run the hook as a child process: node agent/velin-agent.mjs hook approve|no-spawn, JSON on stdin ({tool_name, tool_input:{command}, cwd}). Give the child an env without HC_TERMINAL_ID and with HERDR_APP_HOME pointing at a SCRATCH folder, so the approve hook never focuses a real terminal (SPAI-031). Run it and keep the red output.
2. Cases for hook approve. Must ask (print permissionDecision ask):
   - velin-agent agent start x --role coder
   - node "C:/Users/u/.config/herdr-app/velin/agent/velin-agent.mjs" agent send x hello
   - velin-agent agent st""art x --role coder   (obfuscated verb)
   - velin-""agent agent start x --role coder
   Must pass silently (print nothing):
   - velin-agent agent start r --role reviewer
   - velin-agent agent read x
   - W=D:/01_programovani/velin-herdr/.claude/worktrees/x; sed -n 1,16p $W/agent/watch-lib.mjs | grep -n import
   - git -C D:/01_programovani/velin/docs log --oneline | head -3
   - cat agent/velin-agent.mjs | grep -n approve
   - git status
3. Cases for hook no-spawn. Must deny: velin-agent agent end x; node C:/a/velin-agent.mjs agent start x --role coder; hc run velin-coder task. Must allow (print nothing): git -C D:/x/velin-herdr log --grep 'agent end'; grep -rn 'agent start' D:/01_programovani/velin/docs; velin-agent agent list.
4. Fix both hooks in agent/velin-agent.mjs with one shared rule: velin counts only as the program word (velin, velin-agent, velin-agent.mjs, velin.cmd as a whole command token, also at the end of a path), followed by the agent subcommand; not as part of another word (velin-herdr) and not as a folder in a path (velin/). Keep the loose pattern of approveHook (agent ... start|send) so the obfuscated cases still ask. Update the comments of both hooks.
5. Run the gate; all cases green.

Report: the red output of step 1, the diff, the green output of step 5, anything NOT VERIFIED.
Commit proposal: 🐛 fix(agent): the approval and no-spawn hooks ignore velin inside paths and other words (SPAI-034, SPAI-014)

## Log
- 2026-12-07 22:59 (spai) done: 31a860b, tools/*.test.mjs ok (hooks 22 cases), install check OK, status errors []
