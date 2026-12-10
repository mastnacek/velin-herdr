// A broken settings.json is never overwritten with defaults. node tools/settings.test.mjs
import assert from "node:assert/strict";
import { DEFAULTS, nextSettings } from "../shared/settings-model.js";

assert.deepEqual(nextSettings("", { robot: false }).next, { ...DEFAULTS, robot: false }, "empty file");
assert.deepEqual(nextSettings(null, { robot: false }).next, { ...DEFAULTS, robot: false }, "missing file");
assert.deepEqual(nextSettings("  \n", { robot: false }).next, { ...DEFAULTS, robot: false }, "blank file");

const hand = JSON.stringify({ place: "brno", spai: "/opt/spai", extra: 1 });
assert.deepEqual(nextSettings(hand, { robot: false }).next,
  { ...DEFAULTS, place: "brno", spai: "/opt/spai", extra: 1, robot: false }, "hand-set keys survive");
assert.equal(nextSettings(hand, { place: "praha" }).next.place, "praha", "patch overrides the file");

for (const bad of ['{"place": "brno",}', "[1]", "42", "null", '"x"']) {
  const r = nextSettings(bad, { robot: false });
  assert.equal(r.next, undefined, `no next for ${bad}`);
  assert.ok(typeof r.error === "string" && r.error, `error for ${bad}`);
}
console.log("settings.test.mjs ok");
