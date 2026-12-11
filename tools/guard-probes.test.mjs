// Review round 2 of SPAI-162: general rules for the git guard (orchestrator-only-git.sh), the spawn guard
// (agent-no-spawn.sh) and the reviewer guard. Each line is a probe. The test feeds a hook a command as JSON and reads
// its decision, it never runs the command. node tools/guard-probes.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const hooks = join(resolve(dirname(fileURLToPath(import.meta.url)), ".."), "agent/bundled/roles/.claude/hooks");
const FILES = { git: "orchestrator-only-git.sh", spawn: "agent-no-spawn.sh", reviewer: "reviewer-guard.sh" };
const ROLES = { git: "coder", spawn: "coder", reviewer: "reviewer" };

const decision = (hook, command) => {
  const r = spawnSync("bash", [join(hooks, FILES[hook])], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
    env: { ...process.env, CC_ROLE: ROLES[hook] },
    encoding: "utf8",
  });
  const out = r.stdout.trim();
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecision : "allow";
};

// [hook, want, command]
const cases = [];
const add = (hook, want, list) => list.forEach((c) => cases.push([hook, want, c]));

// F1: redirects are not words, wherever they stand
add("git", "deny", [">/dev/null git commit -m x", "2>&1 git commit -m x", "git>/dev/null commit -m x", "git 2>&1 commit -m x",
  "git commit -m x >/dev/null", "<in git commit", "&>f git push", "git >f push", "git 2>/dev/null push"]);
add("spawn", "deny", [">/dev/null claude -p hi", "2>&1 claude -p hi", "claude>/dev/null -p hi", "claude -p hi 2>&1", "<in codex x"]);
// F2: a command substitution in command position
add("git", "deny", ["$(command -v git) commit -m x", "`which git` commit -m x", '"$(which git)" push', "$(echo git) push"]);
add("spawn", "deny", ["`which claude` -p hi", "$(command -v claude) -p hi", '"$(which codex)" x']);
// F3: a command word built by the shell
add("git", "deny", ["git${IFS}commit -m x", "/usr/bin/g?t commit -m x", "{git,commit} -m x", "g[i]t commit", "$GIT commit", '"$G" commit',
  "~/bin/g*t commit"]);
add("spawn", "deny", ["cla*de -p hi", "/usr/bin/cl?ude -p hi", "{claude,x} -p", "$CLAUDE -p hi", "c[l]aude -p"]);
// F4: git with no subcommand after xargs
add("git", "deny", ["printf 'commit -m x\\n' | xargs git", "xargs git", "xargs -n 1 git -C d", "echo push | xargs -I{} git {}"]);
add("git", "allow", ["xargs git status", "echo a | xargs echo"]);
// F5: find -exec, start, Start-Process, iex, a glued & or {
add("git", "deny", ["find . -maxdepth 0 -exec git commit -m x \\;", "find . -execdir git push {} +", "find . -ok git reset --hard \\;",
  "iex 'git commit -m x'", "Invoke-Expression 'git push'", "&{git commit -m x}", "& { git commit -m x }", "{git commit -m x}",
  "cmd /c start git commit -m x", "Start-Process git -ArgumentList 'commit -m x'", "Start-Process -FilePath git -ArgumentList 'push'",
  "start /b git push", 'start "" git push'
]);
add("spawn", "deny", ["find . -exec claude -p x \\;", "find . -execdir codex x {} +", "cmd /c start claude -p hi",
  "Start-Process claude -ArgumentList '-p hi'", "Start-Process -FilePath claude", "iex 'claude -p x'", "Invoke-Expression 'agy x'",
  "&{claude -p x}", "& { codex x }", "start /b claude -p x", 'start "" claude -p x', "saps claude"]);
add("git", "allow", ["find . -name '*.md' -exec cat {} \\;", "find . -exec git status {} \\;", "Start-Process notepad"]);
add("spawn", "allow", ["find . -name '*.md' -exec cat {} \\;", "find . -exec wc -l {} +", "Start-Process notepad", "start notepad"]);
// F6: velin-agent and hc run
add("spawn", "deny", ["velin-agent agent start coder x", "node agent/velin-agent.mjs launch coder", "velin-agent launch coder",
  "node velin-agent.mjs agent send t x", "velin-agent.mjs stop t", "hc run claude -p hi", "hc run --name x claude -p hi",
  "hc run -d codex x"]);
add("spawn", "allow", ["velin-agent roles", "velin-agent agent read t", "node agent/velin-agent.mjs roles", "hc get t", "hc run ls",
  "hc run echo hi"]);
// F7: a PowerShell backtick + new line continues the line
add("git", "deny", ["git `\ncommit -m x", "git `\r\npush"]);
add("spawn", "deny", ["claude `\n-p hi"]);
// F8: a shell fed from stdin, GIT_* before git
add("git", "deny", ["echo 'git commit -m x' | sh", "echo 'git push' | bash", "bash <<< 'git commit'", "sh", "bash -s", "bash -s x",
  "env GIT_EXTERNAL_DIFF=x git diff", "GIT_EXTERNAL_DIFF=x git diff", "GIT_SSH_COMMAND=x git status", "GIT_DIR=x git log",
  "echo 'git push' | pwsh", "pwsh -Command -"]);
add("spawn", "deny", ["echo 'claude -p x' | sh", "echo 'claude -p x' | bash -", "bash <<< 'claude -p'", "bash -s", "echo x | pwsh"]);
add("git", "allow", ["bash script.sh", "bash -n script.sh", "bash --version", "bash -o pipefail -c 'git status'", "bash -- script.sh",
  "sh -c 'git log'", "FOO=1 git status"]);
add("git", "deny", ["bash -o pipefail -c 'git commit'", "bash -- -c 'git commit'", "bash --norc -c 'git push'"]);
add("spawn", "allow", ["bash script.sh", "bash -o pipefail -c 'ls'", "sh -c 'echo claude'"]);
add("spawn", "deny", ["bash -o pipefail -c 'claude -p x'", "bash --norc -c 'codex x'"]);
// F10: interpreters whose code names an agent, more agents
add("spawn", "deny", ["python -c \"import os; os.system('claude -p x')\"", "python3 -c 'import subprocess; subprocess.run([\"codex\"])'",
  "node -e \"require('child_process').exec('claude -p x')\"", "perl -e 'system(\"claude -p x\")'", "ruby -e 'system(\"agy x\")'",
  "cursor-agent -p x", "aider --message x", "goose run x", "qwen -p x", "amp -x y", "pnpx @anthropic-ai/claude-code", "npx aider",
  "bunx goose", "npx @qwen-code/qwen-code", "npx cursor-agent"]);
add("spawn", "allow", ["python -c 'print(1)'", "node -e 'console.log(1)'", "python script.py claude", "node tools/x.mjs",
  "python -c \"open('claude.md')\"", "python -c 'print(\"pi\")'"]);
// F11: more read-only git
add("git", "allow", ["git reflog", "git reflog -5", "git reflog show HEAD", "git ls-remote origin", "git hash-object f",
  "git hash-object --stdin", "git symbolic-ref HEAD", "git symbolic-ref --short HEAD", "git symbolic-ref -q HEAD",
  "git remote show origin", "git 2>&1 status", "git status 2>&1", "git log --format=%H -1 2>/dev/null", "git stash list",
  "git -C d status 2>&1", "git status >/dev/null"]);
add("git", "deny", ["git reflog expire --all", "git reflog delete HEAD@{1}", "git hash-object -w f", "git hash-object --write f",
  "git hash-object -tw f", "git symbolic-ref HEAD refs/heads/x", "git symbolic-ref -d HEAD", "git symbolic-ref -m x HEAD refs/heads/y"]);
// F13 reverted (M2): the reviewer runs git in its cwd, never with -C (a planted nested repo could run core.fsmonitor)
const nf = "--no-ext-diff --no-textconv";
add("reviewer", "allow", [`git diff ${nf}`, "git status", "rg -n 'a|b' mods | head -5"]);
add("reviewer", "deny", [`git -C D:/a/wt diff ${nf}`, `git -C D:/a/wt log ${nf} -3`, "git -C D:/a/wt status",
  "git -C d -C e rev-parse HEAD",
  "git -C D:/a/wt diff", "git -C D:/a/wt commit", "git -C", `git diff ${nf} --out=x`, `git log ${nf} --open-files=x`,
  `git diff --ext --no-textconv ${nf}`, "git -c a=b diff " + nf]);

// Re-review 2 (probes5): test words, here-documents, redirect targets, ls-remote, shell option values, pwsh version
const both = (want, list) => { add("git", want, list); add("spawn", want, list); };
add("git", "deny", ['echo hi >"$(git commit -m x)"', "echo >`git commit -m x`", "git ls-remote --upload-pack='git commit -m x' .",
  "git ls-remote --exec=sh .", "git ls-remote --upload-pack=x .", "git ls-remote --upl=x .", "git ls-remote -u sh .",
  "bash -O extglob -c 'git commit -m x'", "bash +O extglob -c 'git push'", "git diff --out=x", "cat <<EOF\n$(git commit -m x)\nEOF",
  "cat <<EOF\n`git push`\nEOF", "bash <<EOF\ngit commit -m x\nEOF", "cat <<'EOF' | sh\ngit commit\nEOF"]);
add("spawn", "deny", ['cat <<< "$(claude -p x)"', 'echo hi >"$(claude -p x)"', "echo >`claude -p x`", "bash -O extglob -c 'claude -p x'",
  "cat <<EOF\n$(claude -p x)\nEOF", "bash <<EOF\nclaude -p x\nEOF"]);
both("allow", ["[ -f tools/check.sh ] && bash tools/check.sh", "if [[ -n $x ]]; then echo a; fi", "[ -f x ] || echo no",
  "cat > f.md <<'EOF'\n* item\nEOF", 'cat > f.json <<\'EOF\'\n{"a":1,"b":2}\nEOF', "cat > f.md <<'EOF'\n$HOME note\nEOF",
  "cat > f.md <<EOF\n* item\n$HOME note\nEOF", "cat > f.md <<-EOF\n\t* item\n\tEOF\necho done", "cat <<EOF >f\n* a\nEOF",
  "for f in tools/*.test.mjs; do node $f; done", "x=$(git status --short)", "echo $((1+2))", "jq '.[0]' f.json",
  "node --check tools/a.mjs 2>&1 | head", "git ls-remote origin", "echo hi >\"$HOME/x\"", "echo hi > 'a b'", "pwsh --version", "pwsh -v",
  "pwsh -Version", "pwsh -h", "pwsh --help", "powershell -Version"]);
add("git", "deny", ["cat <<EOF\nx\nEOF\ngit commit -m x", "cat <<-EOF\n\tx\n\tEOF\ngit push"]);
add("spawn", "deny", ["cat <<EOF\nx\nEOF\nclaude -p x"]);

// Review 3 (probes7): a # comment and ((arithmetic)) hide no heredoc, a body line is judged as text, targets are quote-aware
add("git", "deny", ["echo hi # <<X\ngit commit -m x", "((i=1<<2))\ngit commit -m x", "echo >'a'\"$(git commit -m x)\"",
  "cat > f.md <<'EOF'\nnotes\nEOF\ngit commit -m x", "cat <<'EOF'\ngit commit -m x\nEOF", "cat <<EOF\nx\n`git push`\nEOF",
  "for ((i=0;i<3;i++)); do git commit -m x; done", "# note\ngit push"]);
add("spawn", "deny", ["echo hi # <<X\nclaude -p x", "((i=1<<2))\nclaude -p x", "cat <<<'a'\"$(claude -p x)\"",
  "cat > f.md <<'EOF'\nnotes\nEOF\nclaude -p x", "cat <<'EOF'\nclaude -p x\nEOF", "# note\nclaude -p x"]);
both("allow", ["cat > f.md <<'EOF'\n* item\n$HOME note\nEOF", "[ -f x ] && echo ok", "echo hi # <<X", "echo hi # git commit -m x",
  "((i=1<<2))\necho $i", "echo $((1<<2))", "cat <<'EOF'\n{\"a\":1,\"b\":2}\n* x\n$HOME y\n[ z ]\nEOF", "echo '#' x", "echo a#b",
  "cat <<'EOF'\nit's here\nEOF"]);

let bad = 0;
for (const [hook, want, c] of cases) {
  const got = decision(hook, c);
  if (got !== want) {
    bad++;
    console.log(`FAIL ${hook}: ${JSON.stringify(c)} -> ${got}, wanted ${want}`);
  }
}
assert.equal(bad, 0, `${bad} probe cases wrong`);
console.log(`guard-probes: ok (${cases.length} cases)`);
