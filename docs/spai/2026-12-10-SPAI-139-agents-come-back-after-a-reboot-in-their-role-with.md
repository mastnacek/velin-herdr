---
type: Todo
title: "Agents come back after a reboot in their role, with their guards"
timestamp: 2026-12-10 12:39:06
status: done
source: claude-code
tags: [agent, security]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Agenti se po restartu vrátí do své role, se svými guardy"
done_evidence: "809aa11 (a49316f), bash tools/check.sh exit 0, arch from main ok, probes: restore relaunched a shell as launch tester, refused a live agent, --resume in argv; reviewer Approve"
---

# SPAI-139: Agents come back after a reboot in their role, with their guards

x Agents come back after a reboot in their role, with their guards !high @velin-herdr :agent:security:

User report 2026-12-10, kolega insight SPAI-148 @jaroslav. After Herdr shuts down and the computer restarts, the tabs return but the agents are plain Claude: velin-agent starts them as node velin-agent.mjs launch <role> (role prompt, guard hooks from ~/.cache/velin-herdr/launch, CC_ROLE, model), and Herdr never reruns a lost terminal's original command; with keep it uses the program's OSC 7577 resume command if one was registered, else a shell (hc keep --help, hc server stop/start). Only the velin.role label survives. Seen live: t65 (orchestrator) was pwsh -Command node velin-agent.mjs launch orchestrator, after the restart a plain pwsh with CC_ROLE empty. Risk: a restored coder, tester or reviewer runs without its guard hooks.
## Plan
- [ ] Find the OSC 7577 format (Herdr/hc docs, herdr-core source or hc help; not in docs/herdr) and how Claude Code's own resume command interacts with it.
- [ ] launch accepts --resume <sessionId> (passes it to claude) and registers its own resume command: node velin-agent.mjs launch <role> --resume <id> (plus --repo, --model as at start).
- [ ] mods/velin-history resumes a session of a terminal with a velin.role label through launch with that role, not plain claude --resume.
- [ ] Test the pure parts; the orchestrator checks a real hc server restart with a cheap Haiku agent.

## Log
- 2026-12-10 13:27 (spai) done: 809aa11 (a49316f), bash tools/check.sh exit 0, arch from main ok, probes: restore relaunched a shell as launch tester, refused a live agent, --resume in argv; reviewer Approve
