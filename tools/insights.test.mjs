// The pure part of shared/insights.js (the notes of the Kolega): node tools/insights.test.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const src = readFileSync(new URL("../shared/insights.js", import.meta.url), "utf8")
  .replace(/^import .*$/m, "").replace(/export /g, "");
const { mangle, belongs, unseen, newestFirst } = new Function(`${src};return { mangle, belongs, unseen, newestFirst }`)();

assert.equal(mangle("D:\\01_programovani\\velin-herdr"), "D--01-programovani-velin-herdr");
assert.ok(belongs("C:\\Users\\x\\.claude\\projects\\D--01-programovani-velin-herdr\\a.jsonl:12", "D:\\01_programovani\\velin-herdr"));
assert.ok(belongs("projects/D--01-programovani-velin-herdr--claude-worktrees-t1/x.jsonl", "D:/01_programovani/velin-herdr"));
assert.ok(!belongs("projects/D--01-programovani-velin/x.jsonl", "D:/01_programovani/velin-herdr"), "another project");
assert.ok(!belongs("projects/D--01-programovani-velin-herdr2/x.jsonl", "D:/01_programovani/velin-herdr"), "a longer name");
assert.ok(!belongs("", "D:/x") && !belongs("x", ""));
assert.equal(unseen([{ id: "a" }, { id: "b" }], ["a"]), 1);
assert.deepEqual(newestFirst([{ id: 1, timestamp: "2026-01-01" }, { id: 2, timestamp: "2026-02-01" }]).map((n) => n.id), [2, 1]);
console.log("insights model ok");
