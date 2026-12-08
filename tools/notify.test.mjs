// The notify decision of parent-watch (agent/watch-lib.mjs note): node tools/notify.test.mjs
import assert from "node:assert/strict";
import { note } from "../agent/watch-lib.mjs";

for (const prev of ["working"]) for (const now of ["idle", "done"]) {
  assert.equal(note("parent", prev, now), "done", `parent ${prev}->${now}`);
  assert.equal(note("blocked", prev, now), null, `blocked ${prev}->${now}: no DONE line`);
  assert.equal(note("none", prev, now), null);
}
for (const prev of ["working", "idle", "done", null]) {
  assert.equal(note("parent", prev, "blocked"), "blocked", `parent ${prev}->blocked`);
  assert.equal(note("blocked", prev, "blocked"), "blocked", `blocked ${prev}->blocked`);
  assert.equal(note("none", prev, "blocked"), null);
}
for (const mode of ["parent", "blocked", "none"]) {
  assert.equal(note(mode, "blocked", "blocked"), null, `${mode}: still blocked`);
  assert.equal(note(mode, "idle", "working"), null, `${mode}: a turn starts`);
  assert.equal(note(mode, "idle", "idle"), null);
  assert.equal(note(mode, "idle", "done"), null, `${mode}: idle->done is not a finished turn`);
  assert.equal(note(mode, "blocked", "idle"), null, `${mode}: unblocked, no DONE`);
}
console.log("notify ok");
