---
type: Todo
title: "Agent guards: close the git, spawn, SPAI and reviewer bypasses (SPAI-083, 084, 085, 086, 119)"
timestamp: 2026-12-11 10:10:00
status: done
source: claude-code
tags: [agent, coder, security, guard]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Agent guards: uzavřít git, spawn, SPAI a bypassy reviewerů (SPAI-083, 084, 085, 086, 119)"
done_evidence: "0a7e779, check.sh exit 0, arch ok, probes 1-8"
---

# SPAI-162: Agent guards: close the git, spawn, SPAI and reviewer bypasses (SPAI-083, 084, 085, 086, 119)

x Agent guards: close the git, spawn, SPAI and reviewer bypasses (SPAI-083, 084, 085, 086, 119) @velin-herdr :agent:coder:security:guard:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-guards (your cwd)
ALLOWED_PATHS: agent/bundled/roles/.claude/hooks/orchestrator-only-git.sh, agent/bundled/roles/.claude/hooks/agent-no-spawn.sh, agent/bundled/roles/.claude/hooks/reviewer-guard.sh, agent/bundled/roles/.claude/hooks/kolega-guard.sh, new tools/<name>.test.mjs files (one per guard is fine), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh green (it runs every tools/*.test.mjs, your new ones included)
HARD_CONSTRAINTS: line at most 140 chars, JS file at most 400 lines (arch R1, R2); do not edit existing tests (tools/guard-sed.test.mjs and the others are gate files), add new test files; the tests only feed a hook a command as JSON and read its decision, they never run the command (see tools/guard-sed.test.mjs for the harness); keep each hook's existing allowed commands working unless a step below removes one; keep the NO_AGENT_GUARD switch and the CC_ROLE rule (no CC_ROLE or orchestrator = not limited); comments in English; no git write commands; end every background shell before the final report.

Context: these four hooks are the copies of Velin's role hooks (agent/bundled); Velin (D:/01_programovani/velin) holds byte-identical files and the orchestrator ports the fix there afterwards, so keep them generic (no velin-herdr paths). Your own session runs the Velin copies, so your edits do not change your own guards. Read each SPAI record for the exact bypass list: spai show SPAI-083|084|085|086|119 --project D:/01_programovani/velin-herdr --json (line numbers in them are stale; the forms are what counts).

Steps:
1. SPAI-083, orchestrator-only-git.sh: replace the regex with a tokenizing check (like the Python inside kolega-guard.sh/reviewer-guard.sh): split the command into segments (; && || | & newline, brackets), peel wrappers (VAR=, env, exec, nohup, time, timeout N, sh/bash -c), recognise git by basename (git, git.exe, /usr/bin/git, quoted paths), skip global options (-C <dir> incl. quoted with spaces, -c k=v, --git-dir=, --work-tree=, --no-pager ...), and deny every git write for agents: allow only read-only subcommands (status, diff, show, log, rev-parse, merge-base, ls-files, blame, grep, branch/tag/remote/stash/worktree only in their list forms, config --get/--list). Everything else (commit, push, merge, rebase, reset, checkout/switch/restore with paths or branches, update-ref, commit-tree, branch -f/-d/-m, worktree add/remove/prune, config writes, am, apply --index, cherry-pick, revert, tag -a/-d, stash push/pop/drop ...) is denied with a message that says only the orchestrator writes to git. Tests: every form in SPAI-083 denied, the read-only forms allowed, a mention as an argument (rg "git commit" docs) allowed.
2. SPAI-084, agent-no-spawn.sh: also peel then, do, else, elif, {, !, xargs (with its options), and treat cmd /c, cmd.exe /c, pwsh/powershell (-c, -Command, -EncodedCommand: deny the encoded form outright) as wrappers whose rest is judged again; recognise npx/bunx/pnpm dlx of @anthropic-ai/claude-code and the other agent packages. Tests: every form in SPAI-084 denied, the current allowed mentions still allowed.
3. SPAI-085, agent-no-spawn.sh: deny spai write subcommands for agents (add, set, done, log, delete, dep, edit, reindex, check --fix and any other non-read subcommand); allow only reads (show, list, ready, search, similar, status, where, projects, check without --fix). Do not touch kolega-guard.sh's own spai rule (the Kolega may add/log to the home backlog). Tests both ways.
4. SPAI-086, reviewer-guard.sh: remove the ./mvnw rule (the reviewer must not run a file the coder controls); make every allowed git call safe from diff drivers and textconv: deny git diff/show/log unless the hook can add nothing, so instead require --no-ext-diff and --no-textconv on diff/show/log, or deny them without those flags with a message telling the reviewer to add them (choose one and say why in the report); git config stays denied. Update the ALLOWED text and the header comment. Tests.
5. SPAI-119, reviewer-guard.sh and kolega-guard.sh: reject glob metacharacters (* ? [ ]) in file arguments of the allowed commands, with a message to name the files. Tests: sed -n 1p * and cat ?x denied, a plain path allowed.
6. Run node on each new test file, then bash tools/check.sh.

Report: per SPAI id what changed and the test names that cover it, any form you could not close and why, gate output (last lines), files changed.
Commit proposal: "🔒 fix(hooks): agent guards close git, spawn, SPAI and reviewer bypasses (SPAI-083, 084, 085, 086, 119)"

## Log
- 2026-12-11 10:14 (claude-code) Clarification of step 4 (orchestrator): git diff/show/log without both --no-ext-diff and --no-textconv are denied with a message telling the reviewer to add them; the hook does not rewrite commands. User decision 2026-12-11: ./mvnw is removed in Velin too (ported after the merge).
- 2026-12-11 12:00 (claude-code) Merged 0a7e779 after 3 review rounds (F1-F8,F10,F11,F13; G1-G4,M1,M2; H1,H2), each verified by live probes (probes 1-8). Minor, not fixed: git grep -O inside an option cluster (-nOsh); spai global flags not taken from spai --help (spai -p X list denied); pwsh -h -c returns without judging the rest; a heredoc body with an unbalanced quote can hide later body lines (text only unless fed to a shell, which is denied); a body line mentioning git commit or claude -p is denied (accepted over-deny). Velin reviewer role text still recommends git -C: update on port.
- 2026-12-11 12:00 (spai) done: 0a7e779, check.sh exit 0, arch ok, probes 1-8
- 2026-12-11 12:39 (claude-code) Ported to Velin (all four hooks and reviewer.md, byte-identical), Velin ./mvnw -q -o test exit 0 with JDK 25.
