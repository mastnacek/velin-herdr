// roleOf: the hc label velin.role wins when it names a known role, else the name rule, else "other".
// roles.js imports gpui-kit (a Herdr module): stub it for plain node.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const src = readFileSync(new URL("../shared/roles.js", import.meta.url), "utf8")
  .replace(/^import .*gpui-kit.*$/m, "const div = null, svg = null;");
const { roleOf } = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));

assert.equal(roleOf(["tp-task"], "tester"), "tester");
assert.equal(roleOf(["kolega-x"], "coder"), "coder"); // the label wins over the name
assert.equal(roleOf(["coder-1"], "nonsense"), "coder"); // unknown label ignored
assert.equal(roleOf(["coder-1"], "other"), "coder"); // "other" label ignored
assert.equal(roleOf(["coder-1"], undefined), "coder");
assert.equal(roleOf(["main"]), "other"); // no first-session fallback
assert.equal(roleOf(["main"], "toString"), "other"); // not a key of ROLES
assert.equal(roleOf(["x"], "orchestrator"), "orchestrator"); // the label names it
// `roles set <role> plugins <json>` and the launch that reads it: velin-agent runs as a child with every
// directory it touches (user roles, app settings, cache) in a temp folder.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync as read, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const cli = fileURLToPath(new URL("../agent/velin-agent.mjs", import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), "velin-roles-"));
const env = { ...process.env, VELIN_HOME: join(tmp, "velin"), HERDR_APP_HOME: join(tmp, "app"), XDG_CACHE_HOME: join(tmp, "cache") };
delete env.VELIN_REPO;
const run = (...a) => {
  const r = spawnSync(process.execPath, [cli, ...a], { env, encoding: "utf8" });
  return JSON.parse(r.stdout);
};
const userRoles = () => JSON.parse(read(join(tmp, "velin", "roles.json"), "utf8")).roles;
try {
  const map = { "caveman@caveman": false, "ponytail@ponytail": true };
  assert.equal(run("roles", "set", "coder", "plugins", JSON.stringify(map)).ok, true);
  assert.deepEqual(userRoles().coder.plugins, map);
  for (const bad of ['["x"]', '{"a":"yes"}', '"x"', "3", "true"]) {
    const r = run("roles", "set", "coder", "plugins", bad);
    assert.equal(r.ok, false, bad);
    assert.ok(["bad_args", "refused"].includes(r.code), bad);
  }
  assert.deepEqual(userRoles().coder.plugins, map); // refused values changed nothing
  // launch: the same map reaches enabledPlugins; the prompt translator stays off (coder has no translate)
  const p = run("argv", "coder");
  const settings = JSON.parse(read(p.argv[p.argv.indexOf("--settings") + 1], "utf8"));
  assert.deepEqual(settings.enabledPlugins, { "cc-prompt-translate@mastnacek": false, ...map });
  assert.equal(run("roles", "set", "coder", "plugins", "null").ok, true);
  assert.equal(userRoles().coder?.plugins, undefined);
} finally { rmSync(tmp, { recursive: true, force: true }); }

console.log("roles.test: ok");
