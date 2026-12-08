// The decision of `agent wait` (agent/wait.mjs waitStep): node tools/wait.test.mjs
import assert from "node:assert/strict";
import { waitStep } from "../agent/wait.mjs";

const base = { name: "a", until: "idle", live: true, sawWorking: false, elapsedMs: 0, graceMs: 30000 };
const step = (o) => waitStep({ ...base, ...o });

// The bug: a fresh agent is idle before its first turn starts.
assert.deepEqual(step({ state: "idle", elapsedMs: 2000 }), { next: true }, "idle before working, within grace");
assert.deepEqual(step({ state: "done", elapsedMs: 2000 }), { next: true }, "done before working, within grace");
assert.deepEqual(step({ state: "idle", sawWorking: true, elapsedMs: 5000 }), { done: { ok: true, state: "idle" } });
assert.deepEqual(step({ state: "done", sawWorking: true }), { done: { ok: true, state: "done" } });
assert.deepEqual(step({ state: "idle", elapsedMs: 30000 }), { done: { ok: true, state: "idle" } }, "idle past grace");
assert.deepEqual(step({ state: "working" }), { next: true });
assert.deepEqual(step({ state: "blocked" }).fail[1], "approval");
assert.deepEqual(step({ state: "blocked", sawWorking: true }).fail[1], "approval");
assert.deepEqual(step({ live: false, until: "ended" }), { done: { ok: true, state: "ended" } });
assert.equal(step({ live: false, state: "ended" }).fail[1], "ended");
assert.deepEqual(step({ until: "approval", state: "blocked" }), { done: { ok: true, state: "blocked" } });
assert.deepEqual(step({ until: "approval", state: "idle", elapsedMs: 99999 }), { next: true });
assert.deepEqual(step({ until: "ended", state: "idle", elapsedMs: 99999 }), { next: true });
console.log("wait ok");
