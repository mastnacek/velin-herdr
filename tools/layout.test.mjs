// shared/layout.js (pure, imports nothing from herdr): node tools/layout.test.mjs
import assert from "node:assert/strict";
import { isHidden, isFullScreen, toggleFullScreen, SIDE_BLOCKS } from "../shared/layout.js";

const tree = (hid = {}, omit = []) => ({
  id: "root",
  children: SIDE_BLOCKS.filter((id) => !omit.includes(id)).map((id) => ({ id, ...(hid[id] ? { hidden: true } : {}) })),
});
const store = (v = []) => ({ v, get() { return this.v; }, set(x) { this.v = x; } });
const rec = () => { const calls = []; const run = (c, a) => calls.push([c, a.id]); run.calls = calls; return run; };

assert.equal(isHidden(tree({ side: true }), "side"), true);
assert.equal(isHidden(tree(), "side"), false);
assert.equal(isHidden(tree(), "nope"), false, "missing node is not hidden");

for (const s of [false, true]) for (const d of [false, true]) for (const p of [false, true]) {
  assert.equal(isFullScreen(tree({ sessions: s, side: d, panel: p })), s && d, `s=${s} d=${d} p=${p}`);
}

{ // on from the default state (panel hidden)
  const run = rec(), st = store();
  toggleFullScreen(run, tree({ panel: true }), st);
  assert.deepEqual(st.v, ["sessions", "side"]);
  assert.deepEqual(run.calls, [["layout.hide", "sessions"], ["layout.hide", "side"], ["layout.hide", "panel"]]);
  // off restores exactly them
  const run2 = rec();
  toggleFullScreen(run2, tree({ sessions: true, side: true, panel: true }), st);
  assert.deepEqual(run2.calls, [["layout.show", "sessions"], ["layout.show", "side"]]);
  assert.deepEqual(st.v, []);
}
{ // panel shown before: restored too
  const run = rec(), st = store();
  toggleFullScreen(run, tree(), st);
  assert.deepEqual(st.v, ["sessions", "side", "panel"]);
  const run2 = rec();
  toggleFullScreen(run2, tree({ sessions: true, side: true, panel: true }), st);
  assert.deepEqual(run2.calls.map((c) => c[1]), ["sessions", "side", "panel"]);
}
{ // no panel node: untouched
  const run = rec(), st = store();
  toggleFullScreen(run, tree({}, ["panel"]), st);
  assert.deepEqual(run.calls, [["layout.hide", "sessions"], ["layout.hide", "side"]]);
  assert.deepEqual(st.v, ["sessions", "side"]);
}
{ // empty store restores sessions and side
  const run = rec();
  toggleFullScreen(run, tree({ sessions: true, side: true, panel: true }), store([]));
  assert.deepEqual(run.calls, [["layout.show", "sessions"], ["layout.show", "side"]]);
}
console.log("layout ok");
