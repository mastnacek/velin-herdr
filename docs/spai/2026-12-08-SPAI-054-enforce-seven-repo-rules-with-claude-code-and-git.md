---
type: Todo
title: "Enforce seven repo rules with Claude Code and git hooks"
timestamp: 2026-12-08 14:03:51
status: done
source: claude-code
tags: [agent, coder, orchestration, hooks]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Vynutit sedm pravidel repozitáře pomocí Claude Code a git hooků"
done_evidence: "5f98f4d (d59f522, a143745), check.sh ok, commit-msg rejects bad message live, claude -p haiku: Write mods/ denied, PowerShell multi-line send denied, review Approve"
---

# SPAI-054: Enforce seven repo rules with Claude Code and git hooks

x Enforce seven repo rules with Claude Code and git hooks @velin-herdr :agent:coder:orchestration:hooks:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/repo-hooks (your worktree; never touch the main checkout)
ALLOWED_PATHS: .claude/settings.json (new), .claude/hooks/** (new), .githooks/pre-commit, .githooks/commit-msg (new), tools/repo-guard.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit), AGENTS.md (only the verification section, one line per new hook)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh (must pass)
HARD_CONSTRAINTS: no git write commands, no claude -p, no SPAI writes; do not touch agent/velin-agent.mjs (it is at its 731-line limit) nor agent/bundled/**; Node only, no jq (it is not installed everywhere); comments in English; files under 400 lines, lines under 140 chars.

Goal: rules that today live only as text in CLAUDE.md / AGENTS.md are enforced mechanically. Claude Code PreToolUse hooks in the repo's .claude/settings.json (so the main checkout and every worktree get them), implemented as one Node script .claude/hooks/repo-guard.mjs <check> that reads the hook JSON from stdin and denies with a clear reason (exit 2 + stderr, or the documented JSON deny output; follow the existing hook style in agent/bundled/roles/.claude/hooks/*.sh and the Claude Code hooks docs). Invoke it as node "$CLAUDE_PROJECT_DIR/.claude/hooks/repo-guard.mjs" <check>. The role is env CC_ROLE (empty = the orchestrator or a plain user session).

Rules:
1. one-line (Bash, every role): deny a velin-agent agent start|send command whose --message value or send text contains a newline (velin-agent.cmd cuts it at the first one). Reason: keep the message on one line.
2. no-code-edit (Edit|Write|MultiEdit|NotebookEdit, only when CC_ROLE is empty or orchestrator): deny writes under mods/, shared/, agent/, tools/, layouts/, claude/, .githooks/, .claude/hooks/ (relative to the repo or worktree root). Reason: every code change goes to a coder. Docs (*.md outside those folders), CLAUDE.md, AGENTS.md and docs/ stay allowed.
3. spai-files (Edit|Write|MultiEdit, every role): deny writes under docs/spai/. Reason: use the spai CLI.
4. generated-themes (Edit|Write|MultiEdit, every role): deny writes to themes/velin-*.json. Reason: run node tools/themes.mjs.
5. no-cd-worktree (Bash, only when CC_ROLE is empty or orchestrator): deny a command that cd's (cd, pushd, Set-Location) into a path containing .claude/worktrees or .claude\worktrees. Reason: use git -C and absolute paths.
6. .githooks/commit-msg: the first line must start with an emoji (gitmoji) followed by a space and type(scope): or type: (e.g. ✨ feat(side): …, 🔀 merge: …). Reject with the expected form otherwise.
7. .githooks/pre-commit: keep running tools/check.sh; when the staged files include themes/ or tools/themes.mjs or tools/palette.mjs, also run node tools/contrast.mjs and fail unless its output says 0 pairs below their minimum.

Steps:
1. Tests first: tools/repo-guard.test.mjs runs the script as a child process (like tools/hooks.test.mjs) with an allow case and a deny case for each of rules 1-5, plus the role cases (coder may edit mods/, orchestrator may not; coder may cd into its worktree). Run bash tools/check.sh and keep the red output.
2. Implement repo-guard.mjs and .claude/settings.json; make the tests green.
3. Add the commit-msg hook and extend pre-commit; test both by running them by hand on a temp message file and on the current staged state (do not commit).
4. Add one line per hook to the verification section of AGENTS.md.
5. Run the GATE.

Report: red and green test output, the diff summary, how you tested rules 6 and 7, anything you could not verify (a live Claude Code session loading the hooks is checked by the orchestrator, not by you).
Commit proposal: 🔒 feat(hooks): enforce one-line messages, no orchestrator code edits, spai and theme files, worktree cd, gitmoji and contrast

## Log
- 2026-12-08 14:22 (spai) done: 5f98f4d (d59f522, a143745), check.sh ok, commit-msg rejects bad message live, claude -p haiku: Write mods/ denied, PowerShell multi-line send denied, review Approve
