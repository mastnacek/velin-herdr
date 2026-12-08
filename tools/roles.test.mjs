// roleOf: the hc label velin.role wins when it names a known role, else the name rule, else "other".
// roles.js imports gpui-kit (a Herdr module): stub it for plain node.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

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
console.log("roles.test: ok");
