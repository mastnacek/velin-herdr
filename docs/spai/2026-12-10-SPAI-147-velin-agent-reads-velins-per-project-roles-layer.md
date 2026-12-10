---
type: Todo
title: "velin-agent reads Velín's per-project roles layer"
timestamp: 2026-12-10 15:17:04
status: done
source: claude-code
tags: [agent, roles]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "velin-agent reads Velín's per-project roles layer"
done_evidence: "8ee0815 (702e2df), bash tools/check.sh exit 0, arch from main ok (R1 727->723), probes: key = Velín Java vector, worktree argv reads the project file, roles show source project, bad file in problems; reviewer Approve"
---

# SPAI-147: velin-agent reads Velín's per-project roles layer

x velin-agent reads Velín's per-project roles layer !medium @velin-herdr :agent:roles:

Reported 2026-12-10 by the notes-port orchestrator. Velín (Roles.forProject) lays ~/.velin/projects/<readable>-<hash>/roles.json over the user layer: LayerFiles.projectFile, readable = host_ + path with [^A-Za-z0-9._-]+ replaced by _, last 60 characters; hash = first 6 bytes of SHA-256 of host + newline + path, as hex. agent/velin-agent.mjs layers() (about line 120) reads only bundled, the orchestrationRepo .velin/roles.json and ~/.velin/roles.json, so a role setting for one project (e.g. the knowledge-base MCP for the notes-port coder) can only be set globally; a project .mcp.json does not help because launch passes --strict-mcp-config when mcpServers or noMcp is set.
Fix: for agent start, launch and argv with --project (else the git toplevel of --cwd) merge that project file last (bundled < repo < user < project), with the same key as LayerFiles.projectFile (verify host and path form against Velín's Java code and a test vector), and show source "project" in roles show. Tests with a fixture project file.
Interim workaround in place (global): ~/.velin/roles.json coder has mcpServers [knowledge-base] and allowedTools mcp__knowledge-base__kb_search, kb_read_source, kb_list_collections; notes-port moves it to its project file once this exists.

## Původní znění

velin-agent reads Velín's per-project roles layer

## Log
- 2026-12-10 15:30 (spai) done: 8ee0815 (702e2df), bash tools/check.sh exit 0, arch from main ok (R1 727->723), probes: key = Velín Java vector, worktree argv reads the project file, roles show source project, bad file in problems; reviewer Approve
