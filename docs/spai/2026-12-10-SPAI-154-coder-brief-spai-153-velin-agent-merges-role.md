---
type: Todo
title: "Coder brief SPAI-153: velin-agent merges role layers like Velín, maps key by key"
timestamp: 2026-12-10 16:09:57
status: done
source: claude-code
tags: [agent, coder, roles]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Coder brief SPAI-153: velin-agent merges role layers like Velín, maps key by key"
done_evidence: "8a06c3a (4e27697), bash tools/check.sh exit 0, arch from main ok, red verified on main, reviewer Approve"
---

# SPAI-154: Coder brief SPAI-153: velin-agent merges role layers like Velín, maps key by key

x Coder brief SPAI-153: velin-agent merges role layers like Velín, maps key by key @velin-herdr :agent:coder:roles:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-153
ALLOWED_PATHS: agent/project-layer.mjs, tools/role-merge.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (tools/project-layer.test.mjs and tools/roles.test.mjs stay green unchanged)
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2). Change only merge() in agent/project-layer.mjs; its callers in agent/velin-agent.mjs stay as they are. Do not touch ~/.velin or any real roles file; tests use fixtures only. No new dependencies. End every background shell before the final report. No git writes, no spai, no claude -p.

Problem (SPAI-153): merge() in agent/project-layer.mjs replaces a role field whole. A project file with coder "plugins": {"ibm-lsp@ibm-lsp-local": true} therefore drops the user layer's ~25 plugin entries (most of them false), so every globally enabled plugin loads in the coder. Velín's Java merges maps recursively key by key and replaces everything else whole (D:/01_programovani/velin/src/main/java/cz/velin/shared/core/session/LayerFiles.java:108-115, used by RoleLayers.java:365).

Rule (as Velín, keeping velin-agent's null rule):
- Inside a role, when the field's base value and the layer's value are both plain objects (not arrays), merge them recursively key by key; a null inside the layer's object removes that key.
- Arrays (tools, allowedTools, hooks, ...) and scalars replace whole.
- null as a role removes the role; null as a field removes the field (as today).
- Top-level keys other than "roles": two plain objects merge recursively, anything else replaces (as Velín).

Steps:
1. Tests first in tools/role-merge.test.mjs (import merge from agent/project-layer.mjs): a plugins map split over user and project layers keeps the user's keys and takes the project's value for the same key; an env map the same; "tools" in the project replaces the user's list; a null inside the project's plugins map removes that key; a null field and a null role still remove; a nested object two levels deep merges; four layers bundled < repo < user < project in order. Run it red and keep the output.
2. Change merge() accordingly.
3. Run the new test, the existing tests and the GATE.

Report: the red output of step 1, the diff summary, the green tests and GATE output, and anything you could not do.
Commit proposal: 🐛 fix(agent): role layers merge maps key by key like Velín (SPAI-153)

## Původní znění

Coder brief SPAI-153: velin-agent merges role layers like Velín, maps key by key

## Log
- 2026-12-10 16:15 (spai) done: 8a06c3a (4e27697), bash tools/check.sh exit 0, arch from main ok, red verified on main, reviewer Approve
