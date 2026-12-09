---
type: Todo
title: "Coder brief SPAI-122: agent start opens the agent tab in the starter's project"
timestamp: 2026-12-09 16:49:33
status: done
source: claude-code
tags: [agent, coder]
facets:
  priority: high
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Zadání pro kodéra SPAI-122: spuštění agenta otevře kartu agenta v projektu spouštěče"
done_evidence: "1e98d75 (a6529a8), bash tools/check.sh exit 0, arch from main ok, live probe velin-herdr / probe-122b, reviewer Approve"
---

# SPAI-123: Coder brief SPAI-122: agent start opens the agent tab in the starter's project

x Coder brief SPAI-122: agent start opens the agent tab in the starter's project !high @velin-herdr :agent:coder:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-122
ALLOWED_PATHS: agent/velin-agent.mjs, agent/place.mjs (new), tools/place.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh
HARD_CONSTRAINTS: agent/velin-agent.mjs has the arch exception R1=727 (lines) and R2=12; it must not grow past them: put new logic in agent/place.mjs and keep the change in velin-agent.mjs small. Pane mode (--pane right|down) keeps its current behaviour (terminal.keep with that place). No new dependencies. Do not start real agents or terminals, do not call herdr-app do or hc run in tests: test pure functions only. No git writes, no spai, no claude -p.

Problem (SPAI-122): the start command places the new terminal with `herdr-app do terminal.keep --place tab` (agent/velin-agent.mjs:378). Herdr puts that tab in whichever project (space) the window shows at that moment, so an agent started while the user looks at another project opens there. Herdr's documented way (docs/herdr/AGENTS.md:146-156): a terminal started with labels herdr.space=<id> and herdr.tab=<id> shows up in that space and tab, and a tab id Herdr does not know becomes a new tab there. Adoption also enables core keep. The starter terminal (env HC_TERMINAL_ID, e.g. t65) carries its own herdr.space label: `hc get t65` returns labels {"herdr.space":"spd67e...","herdr.tab":"tb1d96..."}.

Steps:
1. Reproduction first: write tools/place.test.mjs for a new pure function in agent/place.mjs, e.g. tabLabels(starterLabels, newId) that returns the hc run arguments ["--label","herdr.space=<starter space>","--label","herdr.tab=<new tab id>"] when the starter has herdr.space, and [] when it has none (no starter, no label, remote id with a machine/ prefix: strip the prefix as the docs say). A new tab id looks like Herdr's: "tb" + 32 lowercase hex (e.g. from crypto.randomUUID without dashes). Run it red (the module does not exist yet) and keep that output.
2. Implement agent/place.mjs. In the start command (tab mode only): read the starter's labels with the existing hc helper (hc get $HC_TERMINAL_ID --json, or whatever velin-agent already uses), add the labels from tabLabels to the hc run call, and skip the terminal.keep loop when the labels were given. When tabLabels returns [] (no starter, no space label), keep today's terminal.keep --place tab path unchanged.
3. Make sure the reply of agent start still reports place "tab" and the right cwd, and that DONE/BLOCKED notification and the --task labels are unchanged.
4. Run the test (green) and the GATE.

Report: the red output of step 1, the diff summary, the green test and GATE output, how you read the starter's labels, and what you could not verify (the live placement is verified by the orchestrator in a running Herdr).
Commit proposal: 🐛 fix(agent): agent start opens the tab in the starter's project (SPAI-122)

## Log
- 2026-12-09 16:57 (spai) done: 1e98d75 (a6529a8), bash tools/check.sh exit 0, arch from main ok, live probe velin-herdr / probe-122b, reviewer Approve
