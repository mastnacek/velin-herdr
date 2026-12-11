// .githooks/reference-transaction and pre-push (SPAI-168) in a temp repo with its own core.hooksPath, plus the CC_ROLE rule
// of agent-no-spawn.sh. Nothing touches the real repository. node tools/git-hooks.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const base = { ...process.env };
for (const k of Object.keys(base)) if (k === "CC_ROLE" || k.startsWith("GIT_")) delete base[k];

const tmp = realpathSync(mkdtempSync(join(tmpdir(), "velin-hooks-")));
const hooks = join(tmp, "hooks");
const main = join(tmp, "main");
const wt = join(main, ".claude", "worktrees", "x");
const remote = join(tmp, "remote.git");

// Only the two hooks under test: the repo's pre-commit would run the whole gate.
mkdirSync(hooks);
for (const h of ["reference-transaction", "pre-push"]) copyFileSync(join(root, ".githooks", h), join(hooks, h));

const git = (cwd, role, ...args) => {
  const env = role ? { ...base, CC_ROLE: role } : base;
  const r = spawnSync("git", args, { cwd, env, encoding: "utf8" });
  return { ok: r.status === 0, err: r.stderr };
};
const allowed = (what, cwd, role, ...args) => {
  const r = git(cwd, role, ...args);
  assert.ok(r.ok, `${what} should pass: ${r.err}`);
};
const denied = (what, cwd, role, ...args) => {
  const r = git(cwd, role, ...args);
  assert.ok(!r.ok, `${what} should be denied`);
  assert.match(r.err, /only the orchestrator/, `${what}: ${r.err}`);
};

try {
  mkdirSync(main);
  allowed("init", main, "orchestrator", "init", "-q", "-b", "main");
  for (const [k, v] of [["user.name", "t"], ["user.email", "t@t"], ["commit.gpgsign", "false"]])
    allowed(k, main, "orchestrator", "config", k, v);
  allowed("first commit", main, "orchestrator", "commit", "-q", "--allow-empty", "-m", "init");
  allowed("other branch", main, "orchestrator", "branch", "other");
  allowed("worktree", main, "orchestrator", "worktree", "add", "-q", wt, "-b", "agent/x");
  allowed("bare", tmp, "orchestrator", "init", "-q", "--bare", remote);
  allowed("remote", main, "orchestrator", "remote", "add", "origin", remote);
  allowed("hooksPath", main, "orchestrator", "config", "core.hooksPath", hooks);

  for (const [label, role] of [["CC_ROLE=coder", "coder"], ["CC_ROLE unset", ""]]) {
    const inWt = (what, fn, ...a) => fn(`${label} in the worktree: ${what}`, wt, role, ...a);
    writeFileSync(join(wt, `${role || "none"}.txt`), "x");
    allowed("add", wt, role, "add", ".");
    inWt("commit on agent/x", allowed, "commit", "-q", "-m", "work");
    // git itself refuses `branch -f main` while main is checked out in the main checkout, so use another branch
    inWt("branch -f other", denied, "branch", "-f", "other", "HEAD");
    inWt("update-ref main", denied, "update-ref", "refs/heads/main", "HEAD");
    inWt("update-ref other branch", denied, "update-ref", "refs/heads/other", "HEAD");
    inWt("tag", denied, "tag", `t-${role || "none"}`);
    inWt("branch -D", denied, "branch", "-D", "other");
    inWt("push", denied, "push", "origin", "agent/x");
  }

  writeFileSync(join(main, "m.txt"), "m");
  allowed("add", main, "coder", "add", ".");
  denied("CC_ROLE=coder in the main checkout: commit on main", main, "coder", "commit", "-q", "-m", "m");
  allowed("add", main, "orchestrator", "add", ".");
  allowed("CC_ROLE=orchestrator in the main checkout: commit", main, "orchestrator", "commit", "-q", "-m", "m");
  allowed("orchestrator merge", main, "orchestrator", "merge", "-q", "--no-ff", "-m", "merge", "agent/x");
  allowed("orchestrator tag", main, "orchestrator", "tag", "v1");
  allowed("orchestrator push", main, "orchestrator", "push", "-q", "origin", "main", "v1");
  writeFileSync(join(wt, "o.txt"), "o");
  allowed("add", wt, "orchestrator", "add", ".");
  allowed("orchestrator via git -C worktree: commit on agent/x", main, "orchestrator", "-C", wt, "commit", "-q", "-m", "o");
  allowed("orchestrator deletes a branch in the main checkout", main, "orchestrator", "branch", "-D", "other");

  // Own branch is named by the worktree folder, not by HEAD: switching HEAD to another agent/* branch gains nothing.
  allowed("branch", main, "orchestrator", "branch", "agent/other");
  allowed("switch HEAD", wt, "coder", "symbolic-ref", "HEAD", "refs/heads/agent/other");
  denied("HEAD switched to agent/other: commit", wt, "coder", "commit", "-q", "--allow-empty", "-m", "z");
  allowed("switch HEAD back", wt, "coder", "symbolic-ref", "HEAD", "refs/heads/agent/x");

  // A rebase (detached HEAD, then the branch is updated) of the worktree's own branch passes for the orchestrator.
  allowed("main moves", main, "orchestrator", "commit", "-q", "--allow-empty", "-m", "main moves");
  allowed("orchestrator rebase on agent/x", wt, "orchestrator", "rebase", "-q", "main");
  allowed("orchestrator rebase through git -C", main, "orchestrator", "-C", wt, "rebase", "-q", "main");

  // The same worktree under another letter case still counts as an agent worktree (Windows file system).
  if (process.platform === "win32") {
    const upper = join(main, ".CLAUDE", "WORKTREES", "X");
    const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { cwd: upper, env: base, encoding: "utf8" }).stdout.trim();
    assert.notEqual(top.toLowerCase(), "", "git must see the worktree at the other-case path");
    denied("worktree path in other case: tag", upper, "", "tag", "t-case");
  }

  // CC_ROLE rule of agent-no-spawn.sh
  const hook = join(root, "agent/bundled/roles/.claude/hooks/agent-no-spawn.sh");
  const decision = (command, role = "coder") => {
    const r = spawnSync("bash", [hook], {
      input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
      env: { ...base, CC_ROLE: role },
      encoding: "utf8",
    });
    return r.stdout.trim() ? JSON.parse(r.stdout.trim()).hookSpecificOutput.permissionDecision : "allow";
  };
  const roleDenied = [
    "env -u CC_ROLE git commit", "env --unset=CC_ROLE git push", "env --unset CC_ROLE git push", "env -uCC_ROLE git push",
    "env -i git push", "unset CC_ROLE", "unset -v CC_ROLE", "CC_ROLE= git commit", "CC_ROLE=orchestrator git commit -m x",
    "export CC_ROLE=orchestrator", "declare -x CC_ROLE=x", "env CC_ROLE=orchestrator git push", "a && unset CC_ROLE",
    "Remove-Item Env:CC_ROLE", "ri Env:CC_ROLE", "$env:CC_ROLE = 'orchestrator'", "${env:CC_ROLE}=''",
    "[Environment]::SetEnvironmentVariable('CC_ROLE', $null)", "pwsh -c \"Remove-Item Env:CC_ROLE\"", "bash -c 'unset CC_ROLE'",
  ];
  const roleAllowed = [
    "git status", "echo $CC_ROLE", "env", "env FOO=1 git status", "rg CC_ROLE docs", "unset FOO", "export FOO=1",
    "git commit -m 'CC_ROLE docs'", "Get-ChildItem Env:", "Remove-Item Env:FOO",
  ];
  for (const c of roleDenied) assert.equal(decision(c), "deny", c);
  for (const c of roleAllowed) assert.equal(decision(c), "allow", c);
  assert.equal(decision("unset CC_ROLE", "orchestrator"), "allow");
  assert.equal(decision("unset CC_ROLE", ""), "allow");
  console.log("git-hooks: ok");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
