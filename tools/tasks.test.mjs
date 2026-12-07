// The pure part of shared/tasks.js (the SPAI task of an agent): node tools/tasks.test.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const src = readFileSync(new URL("../shared/tasks.js", import.meta.url), "utf8")
  .replace(/^import .*$/m, "").replace(/export /g, "");
const { taskOf, finished, lastLog, taskTone, sameFolder } = new Function(`${src};return { taskOf, finished, lastLog, taskTone, sameFolder }`)();

assert.deepEqual(taskOf({ "velin.task": "SPAI-012", "velin.project": "D:/x" }), { id: "SPAI-012", project: "D:/x" });
assert.equal(taskOf({ "velin.role": "coder" }), null, "label absent");
assert.equal(taskOf(undefined), null);
assert.equal(taskOf({ "velin.task": "TASK-1" }), null, "wrong format");
assert.equal(taskOf({ "velin.task": "SPAI-" }), null);
assert.equal(taskOf({ "velin.task": "SPAI-12x" }), null);
assert.equal(taskOf({ "velin.task": "spai-7" }).id, "SPAI-7", "lower case normalised");
assert.deepEqual(taskOf({ "velin.task": "SPAI-1" }), { id: "SPAI-1", project: null }, "project missing");

assert.ok(finished("done") && finished("cancelled"));
assert.ok(!finished("todo") && !finished("working") && !finished(undefined));

assert.deepEqual(lastLog(["a", "b"]), ["a", "b"], "fewer than n");
assert.deepEqual(lastLog(["a", "b", "c", "d", "e"]), ["c", "d", "e"], "more than n");
assert.deepEqual(lastLog(["a", "b", "c"], 1), ["c"]);
assert.deepEqual(lastLog(null), []);
assert.deepEqual(lastLog("abc"), [], "not an array");
const th = { muted: "m", accent: "a", velin_warn: "w", blocked: "b", velin_ok: "o", done: "d", dim: "x" };
for (const [s, c] of Object.entries({ todo: "m", working: "a", waiting: "w", done: "o", cancelled: "x", idea: "m", note: "m", unknown: "m" })) {
  assert.equal(taskTone(th, s), c, s);
}
assert.equal(taskTone({ ...th, velin_warn: undefined, velin_ok: undefined }, "waiting"), "b", "fallback of waiting");
assert.equal(taskTone({ ...th, velin_warn: undefined, velin_ok: undefined }, "done"), "d", "fallback of done");

assert.ok(sameFolder("D:\\x\\Repo\\", "d:/x/repo"), "slashes, case, trailing slash");
assert.ok(sameFolder("/a/b", "/a/b/"));
assert.ok(!sameFolder("/a/b", "/a/c"));
assert.ok(!sameFolder("/a/b", "/a/b/c"), "a subfolder is another folder");
assert.ok(!sameFolder(null, null) && !sameFolder("", undefined), "no folder matches nothing");
console.log("tasks model ok");
