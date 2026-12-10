// An agent started in a git worktree loads no "local" settings and no prompts/<role>.local.md from it. node tools/worktree-launch.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "..", "agent", "velin-agent.mjs");
const tmp = realpathSync(mkdtempSync(join(tmpdir(), "wt-launch-")));
const main = join(tmp, "main"), wt = join(tmp, "wt"), home = join(tmp, "velin");
mkdirSync(main); mkdirSync(home);

// no GIT_* (a pre-commit hook sets GIT_DIR, GIT_INDEX_FILE): git must only see the temporary repo
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const git = (cwd, ...a) => {
  const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd, encoding: "utf8", env: clean });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
};
const argv = (cwd, role) => {
  const r = spawnSync("node", [CLI, "argv", role], { cwd, encoding: "utf8", env: { ...clean, VELIN_HOME: home } });
  const res = JSON.parse(r.stdout);
  assert.ok(res.ok, r.stdout);
  return res.argv;
};
const after = (a, flag) => a[a.indexOf(flag) + 1];
const rules = (a) => readFileSync(after(a, "--append-system-prompt-file") ?? after(a, "--system-prompt-file"), "utf8");
const prompt = (dir, role, text) => {
  mkdirSync(join(dir, "prompts"), { recursive: true });
  writeFileSync(join(dir, "prompts", `${role}.local.md`), text);
};

try {
  git(main, "init", "-q");
  writeFileSync(join(main, "a.txt"), "a");
  git(main, "add", "a.txt"); git(main, "commit", "-q", "-m", "init");
  git(main, "worktree", "add", "-q", wt, "-b", "task");

  for (const role of ["coder", "reviewer"]) {
    assert.equal(after(argv(wt, role), "--setting-sources"), "user,project", `${role} in a worktree: no local source`);
    assert.ok(!argv(main, role).includes("--setting-sources"), `${role} in the main checkout: nothing added`);
  }

  mkdirSync(join(main, "sub"));
  assert.ok(!argv(join(main, "sub"), "coder").includes("--setting-sources"), "a subfolder of the main checkout is not a worktree");

  writeFileSync(join(home, "roles.json"), JSON.stringify({ roles: { coder: { settingSources: ["user", "project", "local"] } } }));
  assert.equal(after(argv(wt, "coder"), "--setting-sources"), "user,project", "role list loses local in a worktree");
  assert.equal(after(argv(main, "coder"), "--setting-sources"), "user,project,local", "role list kept in the main checkout");

  prompt(wt, "coder", "WORKTREE-ONLY-PROMPT");
  assert.ok(!rules(argv(wt, "coder")).includes("WORKTREE-ONLY-PROMPT"), "worktree prompt is not read from the worktree");
  assert.ok(!rules(argv(main, "coder")).includes("WORKTREE-ONLY-PROMPT"), "worktree prompt is not read from the main checkout");
  prompt(main, "coder", "MAIN-PROMPT");
  assert.ok(rules(argv(wt, "coder")).includes("MAIN-PROMPT"), "worktree reads the main checkout's local prompt");
  assert.ok(rules(argv(main, "coder")).includes("MAIN-PROMPT"), "main checkout reads its own local prompt");
  console.log("worktree-launch: ok");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
