---
type: Todo
title: "Coder brief SPAI-147: velin-agent reads Velín's per-project roles layer"
timestamp: 2026-12-10 15:22:11
status: done
source: claude-code
tags: [agent, coder, roles]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Coder brief SPAI-147: velin-agent reads Velín's per-project roles layer"
done_evidence: "8ee0815 (702e2df), bash tools/check.sh exit 0, arch from main ok (R1 727->723), probes: key = Velín Java vector, worktree argv reads the project file, roles show source project, bad file in problems; reviewer Approve"
---

# SPAI-148: Coder brief SPAI-147: velin-agent reads Velín's per-project roles layer

x Coder brief SPAI-147: velin-agent reads Velín's per-project roles layer @velin-herdr :agent:coder:roles:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-147
ALLOWED_PATHS: agent/velin-agent.mjs, agent/project-layer.mjs (new), tools/project-layer.test.mjs (new), README.md (one line), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2). agent/velin-agent.mjs has the exceptions R1=727 and R2=12 and must not grow past them: new logic goes into agent/project-layer.mjs; do not delete existing comments to make room. Do not edit ~/.velin or any real roles file, and do not start agents or claude: tests use a temporary VELIN_HOME. No new dependencies. End every background shell before the final report. No git writes, no spai, no claude -p.

Problem (SPAI-147): Velín (Java) lays a per-project roles file over the user layer: Roles.forProject (D:/01_programovani/velin/src/main/java/cz/velin/shared/core/session/Roles.java:110) reads <Velín folder>/projects/<key>/roles.json, key from LayerFiles.projectFile (LayerFiles.java:23-42). agent/velin-agent.mjs layers() (about line 120) reads only bundled, the orchestrationRepo .velin/roles.json and ~/.velin/roles.json, so a role setting for one project can only be set globally.

The key (read LayerFiles.java and ProjectLocation.java to confirm): host "" for a local project; path = the absolute normalized folder with "/" separators (ProjectLocation.java:17); id = host + "\n" + path; readable = (host empty ? "" : host + "_") + path, every run of [^A-Za-z0-9._-] replaced by one "_", then the last 60 characters; key = readable + "-" + the first 6 bytes of SHA-256(id, UTF-8) as lowercase hex. Test vector computed with Velín's code in Java: path "D:/01_programovani/notes-port", host "" gives "D_01_programovani_notes-port-73f482b71e96".

Steps:
1. Tests first in tools/project-layer.test.mjs for pure functions in agent/project-layer.mjs: projectKey(host, path) with the test vector above, a path longer than 60 readable characters (only the last 60 kept, hash over the full id), backslashes turned into "/"; and the merge order bundled < repo < user < project on a small fixture (a project value wins, a field the project file lacks keeps the user value). Run it red and keep the output.
2. Which project: for agent start, launch and argv, the main checkout of the working folder: for a git worktree the folder of `git rev-parse --git-common-dir` (its parent), else the git toplevel, else the folder itself; agent start with --project uses that. launch runs inside the agent's worktree, so it must resolve the main checkout itself (or receive --project from agent start; pick one and say which).
3. Merge the project file last in layers()/the merged roles, using Velín's folder (VELIN_HOME, as velin-agent already resolves it). A missing file is an empty layer; an unreadable or invalid file is reported in the reply (like Velín's Scoped problem) and the start goes on without it.
4. roles show takes an optional --project <folder> and names "project" as the source of a value that comes from that file.
5. README.md: one line (where the project file lives and that it wins over ~/.velin/roles.json).
6. Run the test (green) and the GATE.

Report: the red output of step 1, how the project is resolved inside a worktree, the diff summary, the green test and GATE output, and what you could not verify (the orchestrator checks a real start with a project file).
Commit proposal: ✨ feat(agent): roles read Velín's per-project layer (SPAI-147)

## Původní znění

Coder brief SPAI-147: velin-agent reads Velín's per-project roles layer

## Log
- 2026-12-10 15:30 (spai) done: 8ee0815 (702e2df), bash tools/check.sh exit 0, arch from main ok (R1 727->723), probes: key = Velín Java vector, worktree argv reads the project file, roles show source project, bad file in problems; reviewer Approve
