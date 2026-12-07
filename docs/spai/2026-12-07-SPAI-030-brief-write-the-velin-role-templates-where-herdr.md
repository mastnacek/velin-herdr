---
type: Todo
title: "Brief: write the velin-<role> templates where herdr-core reads them on Windows"
timestamp: 2026-12-07 21:16:25
status: done
source: claude-code
tags: [agent, coder]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručně: napište šablony velin-<role>, ze kterých je herdr-core čte ve Windows"
done_evidence: "6b8d3f3, node --check OK, hc templates lists 10 velin-<role>, install check OK, status errors []"
---

# SPAI-030: Brief: write the velin-<role> templates where herdr-core reads them on Windows

x Brief: write the velin-<role> templates where herdr-core reads them on Windows @velin-herdr :agent:coder:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-003
ALLOWED_PATHS: agent/velin-agent.mjs
SCRATCH: WORKDIR/.claude/tmp
GATE: node --check agent/velin-agent.mjs; node agent/velin-agent.mjs templates; hc templates lists the velin-<role> names
HARD_CONSTRAINTS: no git write commands; do not touch ~/.config/herdr-core or %APPDATA%/herdr-core by hand (only through velin-agent templates); no other files; comments in English.

Context (SPAI-003): on Windows herdr-core 0.1.23 reads templates from %APPDATA%\herdr-core\templates, the same folder as its config.toml. Verified: a probe file there appears in hc templates at once; ~/.config/herdr-core/templates is ignored. agent/velin-agent.mjs:36 builds TEMPLATES from XDG_CONFIG_HOME or ~/.config.

Steps:
1. Reproduce: run node agent/velin-agent.mjs templates, then hc templates. Keep the output (empty list).
2. In agent/velin-agent.mjs line 36, on process.platform === 'win32' use join(process.env.APPDATA, 'herdr-core', 'templates'); keep the XDG_CONFIG_HOME / ~/.config path for other platforms. One-line comment with the why.
3. Run node agent/velin-agent.mjs templates again, then hc templates. It must list the 10 velin-<role> templates (minus disabled roles).
4. Run hc run velin-tester --bg is NOT allowed (it would start a paid agent); stop at hc templates.

Report: the diff, the hc templates output before and after.
Commit proposal: 🐛 fix(agent): write the velin-<role> templates to %APPDATA%\herdr-core on Windows (SPAI-003)

## Log
- 2026-12-07 21:19 (spai) done: 6b8d3f3, node --check OK, hc templates lists 10 velin-<role>, install check OK, status errors []
