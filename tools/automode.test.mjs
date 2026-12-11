// Automode of a project: velin-agent automode on|off|status, hook automode, hook approve. node tools/automode.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "..", "agent", "velin-agent.mjs");
const tmp = realpathSync(mkdtempSync(join(tmpdir(), "automode-")));
const main = join(tmp, "main"), wt = join(tmp, "wt"), home = join(tmp, "velin");
mkdirSync(main); mkdirSync(home);

// no GIT_* (a pre-commit hook sets GIT_DIR): git must only see the temporary repo
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const git = (cwd, ...a) => {
  const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd, encoding: "utf8", env: clean });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
};
const run = (cwd, args, input) => spawnSync("node", [CLI, ...args], { cwd, input, encoding: "utf8", env: { ...clean, VELIN_HOME: home } });
const status = (cwd, ...extra) => JSON.parse(run(cwd, ["automode", "status", "--json", ...extra]).stdout);
const hook = (input) => run(main, ["hook", "automode"], input);
const start = "node velin-agent.mjs agent start coder --role coder";
const approve = (cwd) => run(cwd, ["hook", "approve"], JSON.stringify({ cwd, tool_name: "Bash", tool_input: { command: start } }));

try {
  git(main, "init", "-q");
  writeFileSync(join(main, "a.txt"), "a");
  git(main, "add", "a.txt"); git(main, "commit", "-q", "-m", "init");
  git(main, "worktree", "add", "-q", wt, "-b", "task");

  // default off, and the approval hook asks
  const s0 = status(main);
  assert.deepEqual([s0.ok, s0.automode, s0.project], [true, false, main]);
  assert.match(approve(main).stdout, /"permissionDecision":"ask"/, "off: a start is asked");

  // on / status / off round trip; the worktree and the main checkout share the file
  assert.equal(JSON.parse(run(main, ["automode", "on", "--json"]).stdout).automode, true);
  const sw = status(wt);
  assert.equal(sw.automode, true);
  assert.equal(sw.file, s0.file, "worktree = main checkout");
  assert.equal(sw.project, main);
  assert.equal(status(tmp, "--project", wt).automode, true, "--project");
  assert.match(run(main, ["automode", "status"]).stdout, /^Automode zapnutý pro main\n$/);

  // other keys survive
  writeFileSync(s0.file, JSON.stringify({ keep: [1], automode: true }));
  run(wt, ["automode", "off"]);
  assert.deepEqual(JSON.parse(readFileSync(s0.file, "utf8")), { keep: [1], automode: false });
  run(wt, ["automode", "on"]);
  assert.deepEqual(JSON.parse(readFileSync(s0.file, "utf8")), { keep: [1], automode: true });

  // the UserPromptSubmit hook
  const on = JSON.parse(hook(JSON.stringify({ cwd: wt })).stdout).hookSpecificOutput;
  assert.equal(on.hookEventName, "UserPromptSubmit");
  assert.match(on.additionalContext, /^AUTOMODE ON for main: do not wait for the user's approval of briefs/);
  assert.equal(approve(wt).stdout, "", "on: a start goes on unasked");

  run(main, ["automode", "off"]);
  assert.equal(JSON.parse(hook(JSON.stringify({ cwd: wt })).stdout).hookSpecificOutput.additionalContext, "Automode off for main.");
  assert.match(approve(main).stdout, /"permissionDecision":"ask"/, "off again: asked");

  // bad input: nothing printed, exit 0
  for (const bad of ["", "not json", "{}", JSON.stringify({ cwd: 5 })]) {
    const r = hook(bad);
    assert.deepEqual([r.status, r.stdout], [0, ""], `bad input ${JSON.stringify(bad)}`);
  }

  // an unreadable file = off
  writeFileSync(s0.file, "{ broken");
  assert.equal(status(main).automode, false);
  assert.match(approve(main).stdout, /"permissionDecision":"ask"/);
  assert.equal(run(main, ["automode", "maybe"]).status, 1);
  console.log("automode: ok");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
