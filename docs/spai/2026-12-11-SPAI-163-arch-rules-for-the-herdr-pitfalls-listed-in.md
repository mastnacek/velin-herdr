---
type: Todo
title: "Arch rules for the Herdr pitfalls listed in AGENTS.md"
timestamp: 2026-12-11 10:23:49
status: done
source: claude-code
tags: [gate, arch]
facets:
  priority: medium
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Pravidla architektury pro úskalí Herdr uvedená v AGENTS.md"
done_evidence: "58b57ca (SPAI-176)"
---

# SPAI-163: Arch rules for the Herdr pitfalls listed in AGENTS.md

x Arch rules for the Herdr pitfalls listed in AGENTS.md !medium @velin-herdr :gate:arch:

Move prose rules into the deterministic gate (Lauren Tan, poteto pyramid, video 2026-12-11): each pitfall of AGENTS.md "Zaludnosti Herdru" that code can detect becomes a rule in tools/arch.test.mjs, like R7 (no work started from render), and its AGENTS.md line shrinks to a pointer.
Candidates: h_flex/v_flex imported from gpui-kit instead of gpui-base; InputState.new outside init; readTextFile(x, undefined); .child(null) or a child that may be null; openOverlay with kind "popup" that does not go through shared/centre.js (SPAI-161).
Each rule gets a test that it catches a planted violation (see SPAI-098).

## Log
- 2026-12-11 14:18 (claude-code) Added 2026-12-11 (Kolega insight SPAI-195 @jaroslav): R1 (140 chars) also for agent/bundled/roles/.claude/hooks/*.sh, existing long lines (e.g. reviewer-guard.sh 228 chars) as ratchet exceptions.
- 2026-12-11 19:39 (claude-code) Automode decision 2026-12-11: rules R8 InputState/EditorState.new outside init, R9 readTextFile(x, undefined), R10 .child(null|undefined), R11 openOverlay with kind popup literal (must use popup() of shared/centre.js), R2 width also for hooks .sh and .githooks; brief SPAI-176. AGENTS.md lines shrink after the merge (orchestrator).
- 2026-12-11 19:49 (spai) done: 58b57ca (SPAI-176)
