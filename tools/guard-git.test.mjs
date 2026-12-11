// orchestrator-only-git.sh (SPAI-083): agents get only read-only git. The test feeds the hook a command as JSON
// and reads its decision, it never runs the command. node tools/guard-git.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const hook = join(root, "agent/bundled/roles/.claude/hooks/orchestrator-only-git.sh");

const decision = (command, role = "coder") => {
  const r = spawnSync("bash", [hook], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
    env: { ...process.env, CC_ROLE: role },
    encoding: "utf8",
  });
  const out = r.stdout.trim();
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecision : "allow";
};

const denied = [
  "git commit -m x", "git push", "git push origin main", 'git -C "D:/a b" commit -m x', "git -C /tmp/x commit",
  "git.exe commit -m x", "/usr/bin/git commit -m x", '"C:/Program Files/Git/bin/git.exe" commit -m x',
  "git\tcommit -m x", "echo hi\ngit commit -m x", "a && git commit -m x", "a; git push", "a | git commit", "(git commit -m x)",
  "git merge feature", "git reset --hard", "git reset --hard HEAD~1", "git update-ref refs/heads/main HEAD",
  "git commit-tree HEAD^{tree} -m x", "git branch -f main HEAD", "git branch -d x", "git branch -D x", "git branch -m a b",
  "git branch newname", "git branch -dr x", "git worktree add ../w", "git worktree remove w", "git worktree prune",
  "git checkout main", "git checkout -- file", "git switch main", "git restore file", "git config user.name x",
  "git config --global --unset user.name", "git config --add a.b c", "git config -e", "git am p.patch",
  "git apply --index p.patch", "git apply p.patch", "git cherry-pick abc", "git revert abc", "git tag -a v1 -m x", "git tag -d v1",
  "git tag v1", "git stash", "git stash push", "git stash pop", "git stash drop", "git rebase main", "git pull", "git fetch",
  "git add .", "git rm f", "git clean -fd", "git remote add o url", "git remote set-url o url", "git diff --output=x",
  "git grep -O vi x", "git -c core.pager=x log", "git -ccore.pager=x log", "git --config-env=a=b log",
  "env GIT_DIR=x git commit", "FOO=1 git commit", "exec git commit", "nohup git commit", "time git commit",
  "timeout 5 git commit", "timeout -s KILL 5 git commit", "sh -c 'git commit -m x'", 'bash -lc "git push"',
  "xargs git commit", "xargs -n 1 git push", "if true; then git commit -m x; fi", "{ git commit -m x; }", "! git commit",
  "cmd /c git commit -m x", "cmd.exe /c git push", 'pwsh -c "git commit -m x"', "powershell -Command git push",
  "pwsh -EncodedCommand AAAA", "eval 'git commit'", "echo $(git commit -m x)", 'echo "$(git push)"', "echo `git push`",
  "g\\it commit -m x", "'git' commit", '"git" commit', "git -C d --no-pager commit", "git --git-dir=.git --work-tree=. commit",
  "git --git-dir .git commit", "git --no-pager -C x branch -f a b", "$G commit", "env -S 'git commit'",
  "sudo -u x git push", "git remote show origin", "git reflog expire --all", "git bundle create x HEAD",
];
const allowed = [
  "git status", "git diff", "git diff --stat HEAD~1", "git show HEAD:file", "git log --oneline -5", "git log --grep 'agent end'",
  "git rev-parse HEAD", "git merge-base main HEAD", "git ls-files", "git blame file", "git grep foo", "git -C D:/x log",
  'git -C "D:/a b" status', "git.exe status", "/usr/bin/git diff", "git --no-pager log", "git branch", "git branch -a",
  "git branch --list 'a*'", "git branch --show-current", "git branch --contains abc", "git branch -vv", "git tag",
  "git tag -l 'v*'", "git tag --contains abc", "git remote", "git remote -v", "git remote get-url origin", "git stash list",
  "git stash show", "git worktree list", "git config --get user.name", "git config --list", "git config -l",
  "git config --get-regexp remote", "git apply --check p.patch", "git status | head -3", "git diff && git log -1",
  "git cat-file -p HEAD", "git for-each-ref refs/heads", "git --version", "git",
  'rg "git commit" docs', "echo git commit", "cat notes-git-commit.md", "ls git", "grep -r 'git push' .", "echo 'git reset --hard'",
  "node tools/check.sh", "man git", "which git", "command -v git",
];

let bad = 0;
const check = (list, want, role = "coder") => {
  for (const c of list) {
    const got = decision(c, role);
    if (got !== want) {
      bad++;
      console.log(`FAIL ${role}: ${JSON.stringify(c)} -> ${got}, wanted ${want}`);
    }
  }
};
check(denied, "deny");
check(allowed, "allow");
// Not limited: the orchestrator and a session without a role.
check(["git commit -m x", "git push"], "allow", "orchestrator");
check(["git commit -m x"], "allow", "");
assert.match(
  JSON.parse(spawnSync("bash", [hook], {
    input: JSON.stringify({ tool_input: { command: "git commit" } }), env: { ...process.env, CC_ROLE: "coder" }, encoding: "utf8",
  }).stdout).hookSpecificOutput.permissionDecisionReason,
  /only the orchestrator writes to git/,
);
assert.equal(bad, 0, `${bad} git guard cases wrong`);
console.log("guard-git: ok");
