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
// A short timeout shrinks the grace to half of it, so an idle agent still returns idle before the timeout.
const short = { name: "a", until: "idle", live: true, sawWorking: false, timeoutMs: 10000 };
assert.deepEqual(waitStep({ ...short, state: "idle", elapsedMs: 5000 }), { done: { ok: true, state: "idle" } }, "10 s timeout");
assert.deepEqual(waitStep({ ...short, state: "idle", elapsedMs: 4000 }), { next: true }, "10 s timeout, within grace");
assert.deepEqual(waitStep({ ...short, timeoutMs: 1800000, state: "idle", elapsedMs: 29000 }), { next: true }, "default timeout keeps 30 s");
assert.deepEqual(waitStep({ ...short, timeoutMs: 1800000, state: "idle", elapsedMs: 30000 }), { done: { ok: true, state: "idle" } });
console.log("wait ok");
