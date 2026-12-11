// check.sh stamps a green tree; pre-commit skips check.sh only for exactly that tree. Runs in a temp repo.
// node tools/gate-stamp.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = mkdtempSync(join(tmpdir(), "gate-stamp-"));
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const run = (cmd, args) => spawnSync(cmd, args, { cwd: repo, env, encoding: "utf8" });
const git = (...args) => run("git", args);

try {
  git("init", "-q");
  mkdirSync(join(repo, "tools"));
  mkdirSync(join(repo, ".githooks"));
  mkdirSync(join(repo, "agent"));
  writeFileSync(join(repo, "agent/x.mjs"), "export {};\n");
  copyFileSync(join(root, "tools/check.sh"), join(repo, "tools/check.sh"));
  copyFileSync(join(root, ".githooks/pre-commit"), join(repo, ".githooks/pre-commit"));
  writeFileSync(join(repo, "tools/a.test.mjs"), "process.exit(0);\n");
  const stamp = join(repo, ".git/velin-gate-ok");
  const hook = () => run("bash", [".githooks/pre-commit"]);
  const skipped = (r) => r.stdout.includes("pre-commit: gate already green for tree");

  // No stamp: the hook runs the gate, which writes the stamp (the id of the working tree).
  let r = hook();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(!skipped(r) && r.stdout.includes("test ok: tools/a.test.mjs"), r.stdout);
  const id = readFileSync(stamp, "utf8");
  assert.match(id, /^[0-9a-f]{40,64}\n$/);
  assert.equal(id.trim(), run("bash", ["tools/check.sh", "--tree-id"]).stdout.trim());

  // Same tree: check.sh is skipped.
  r = hook();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(skipped(r) && r.stdout.includes(id.trim()) && !r.stdout.includes("test ok:"), r.stdout);

  // A changed tracked file reruns the gate and restamps.
  git("add", "-A");
  git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "init", "--no-verify");
  writeFileSync(join(repo, "tools/a.test.mjs"), "process.exit(0); // changed\n");
  r = hook();
  assert.ok(!skipped(r) && r.stdout.includes("test ok:"), r.stdout);
  const id2 = readFileSync(stamp, "utf8");
  assert.notEqual(id2, id);

  // An untracked new file reruns the gate too.
  assert.ok(skipped(hook()));
  writeFileSync(join(repo, "tools/b.test.mjs"), "process.exit(0);\n");
  r = hook();
  assert.ok(!skipped(r) && r.stdout.includes("test ok: tools/b.test.mjs"), r.stdout);

  // A failing test: non-zero exit, its output is shown, the stamp stays as it was.
  const before = readFileSync(stamp, "utf8");
  writeFileSync(join(repo, "tools/c.test.mjs"), 'console.log("boom-output"); process.exit(1);\n');
  r = hook();
  assert.notEqual(r.status, 0);
  assert.ok(r.stdout.includes("test FAILED: tools/c.test.mjs") && r.stdout.includes("boom-output"), r.stdout);
  assert.equal(readFileSync(stamp, "utf8"), before);

  // Without any earlier stamp a failing gate writes none.
  rmSync(stamp);
  r = hook();
  assert.notEqual(r.status, 0);
  assert.ok(!existsSync(stamp));
} finally {
  rmSync(repo, { recursive: true, force: true });
}
console.log("gate-stamp ok");
