// The pure part of shared/insights.js (the notes of the Kolega): node tools/insights.test.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const src = readFileSync(new URL("../shared/insights.js", import.meta.url), "utf8")
  .replace(/^import .*$/m, "").replace(/export /g, "");
const { mangle, belongs, unseen, newestFirst, byStatus, RESOLVED, shouldClose } = new Function(
  `${src};return { mangle, belongs, unseen, newestFirst, byStatus, RESOLVED, shouldClose }`)();

assert.equal(mangle("D:\\01_programovani\\velin-herdr"), "D--01-programovani-velin-herdr");
assert.ok(belongs("C:\\Users\\x\\.claude\\projects\\D--01-programovani-velin-herdr\\a.jsonl:12", "D:\\01_programovani\\velin-herdr"));
assert.ok(belongs("projects/D--01-programovani-velin-herdr--claude-worktrees-t1/x.jsonl", "D:/01_programovani/velin-herdr"));
assert.ok(!belongs("projects/D--01-programovani-velin/x.jsonl", "D:/01_programovani/velin-herdr"), "another project");
assert.ok(!belongs("projects/D--01-programovani-velin-herdr2/x.jsonl", "D:/01_programovani/velin-herdr"), "a longer name");
assert.ok(!belongs("", "D:/x") && !belongs("x", ""));
assert.equal(unseen([{ id: "a" }, { id: "b" }], ["a"]), 1);
assert.deepEqual(newestFirst([{ id: 1, timestamp: "2026-01-01" }, { id: 2, timestamp: "2026-02-01" }]).map((n) => n.id), [2, 1]);

// status order: todo, working, waiting, inbox, idea, note, unknown, then the resolved ones; newest first inside one
const order = ["todo", "working", "waiting", "inbox", "idea", "note", "weird", "done", "cancelled"];
const mixed = order.flatMap((status, i) => [
  { id: `${status}-old`, status, timestamp: `2026-01-0${i + 1}` },
  { id: `${status}-new`, status, timestamp: `2026-02-0${i + 1}` },
]).reverse();
assert.deepEqual(byStatus(mixed).map((n) => n.id), order.flatMap((s) => [`${s}-new`, `${s}-old`]));
const noStatus = byStatus([{ id: "x", timestamp: "1" }, { id: "d", status: "done", timestamp: "2" }]);
assert.deepEqual(noStatus.map((n) => n.id), ["x", "d"], "no status = unknown");
assert.deepEqual([...RESOLVED].sort(), ["cancelled", "done"]);
const all = [{ id: "a", status: "done" }, { id: "b", status: "cancelled" }, { id: "c", status: "todo" }, { id: "d" }];
assert.equal(unseen(all, []), 2, "resolved notes are not counted");
// the popup closes once the pointer has been away from both the row and the popup for a poll (Velín's HoverPopup.away)
assert.equal(shouldClose(true, false, 1000), false, "on the row");
assert.equal(shouldClose(false, true, 1000), false, "on the popup");
assert.equal(shouldClose(false, false, 0), false, "just left: the move row -> popup may still report");
assert.equal(shouldClose(false, false, 150), true, "away from both");
console.log("insights model ok");
