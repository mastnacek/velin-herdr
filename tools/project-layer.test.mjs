// Velín's per-project roles layer: the key of the project folder and the merge order. node tools/project-layer.test.mjs
import assert from "node:assert/strict";
import { projectKey, merge } from "../agent/project-layer.mjs";

// computed with Velín's LayerFiles.projectFile (Java)
assert.equal(projectKey("", "D:/01_programovani/notes-port"), "D_01_programovani_notes-port-73f482b71e96", "test vector");

const long = `/${"a".repeat(40)}/${"b".repeat(40)}`;
const k = projectKey("", long);
assert.equal(k.slice(0, -13), `${"a".repeat(19)}_${"b".repeat(40)}`, "last 60 readable characters");
assert.equal(k.slice(0, -13).length, 60, "60 characters");
assert.notEqual(k, projectKey("", long.replace("a", "c")), "hash covers the whole id");

assert.equal(projectKey("", "D:\\x\\y"), projectKey("", "D:/x/y"), "backslashes are slashes");
assert.match(projectKey("h", "/p"), /^h_.p-[0-9a-f]{12}$/, "host in the readable part");

const bundled = { roles: { coder: { model: "b", effort: "b", label: "b" } } };
const repo = { roles: { coder: { model: "r", effort: "r" } } };
const user = { roles: { coder: { model: "u", effort: "u" } } };
const project = { roles: { coder: { model: "p" } } };
const all = merge(merge(merge(bundled, repo), user), project);
assert.deepEqual(all.roles.coder, { model: "p", effort: "u", label: "b" }, "project > user > repo > bundled; a missing field stays");
console.log("project-layer: ok");
