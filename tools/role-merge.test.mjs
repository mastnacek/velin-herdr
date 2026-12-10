// Role layers merge maps key by key like Velín (LayerFiles), everything else replaces. node tools/role-merge.test.mjs
import assert from "node:assert/strict";
import { merge } from "../agent/project-layer.mjs";

const user = { roles: { coder: {
  plugins: { a: false, b: true, c: false }, env: { X: "1", Y: "2" }, tools: ["Read", "Edit"], model: "u", gone: 1,
  deep: { l1: { keep: 1, over: 1 } },
} } };

const m = merge(user, { roles: { coder: {
  plugins: { b: false, d: true }, env: { Y: "3" }, tools: ["Bash"], gone: null, deep: { l1: { over: 2, add: 3 } },
} } }).roles.coder;
assert.deepEqual(m.plugins, { a: false, b: false, c: false, d: true }, "plugins merge key by key, project wins");
assert.deepEqual(m.env, { X: "1", Y: "3" }, "env merges key by key");
assert.deepEqual(m.tools, ["Bash"], "arrays replace whole");
assert.equal(m.model, "u", "untouched field stays");
assert.ok(!("gone" in m), "null field removes the field");
assert.deepEqual(m.deep, { l1: { keep: 1, over: 2, add: 3 } }, "two levels deep merge");

const n = merge(user, { roles: { coder: { plugins: { a: null } } } }).roles.coder.plugins;
assert.deepEqual(n, { b: true, c: false }, "null inside a map removes the key");
assert.deepEqual(merge(user, { roles: { coder: null } }).roles, {}, "null role removes the role");
assert.equal(merge(user, { roles: { coder: { model: { x: 1 } } } }).roles.coder.model.x, 1, "object over scalar replaces");
const top = merge({ roles: {}, a: { x: 1 }, s: 1 }, { a: { y: 2 }, s: { z: 1 } });
assert.deepEqual(top, { roles: {}, a: { x: 1, y: 2 }, s: { z: 1 } }, "top level");
assert.ok(!("a" in merge({ a: 1 }, { a: null })), "top-level null removes");

const L = (plugins) => ({ roles: { coder: { plugins } } });
const all = merge(merge(merge(L({ a: 1, b: 1, c: 1, d: 1 }), L({ b: 2, c: 2, d: 2 })), L({ c: 3, d: 3 })), L({ d: 4 }));
assert.deepEqual(all.roles.coder.plugins, { a: 1, b: 2, c: 3, d: 4 }, "bundled < repo < user < project");

const src = { roles: { coder: { plugins: { a: 1 } } } };
merge(src, L({ a: 2 }));
assert.equal(src.roles.coder.plugins.a, 1, "base is not mutated");
console.log("role-merge ok");
