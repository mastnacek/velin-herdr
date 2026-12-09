// The exceptions ratchet (tools/arch.test.mjs ratchet): a branch may only lower the excused numbers. node tools/arch-ratchet.test.mjs
import assert from "node:assert/strict";
import { ratchet } from "./arch.test.mjs";

const base = "# header\na.js R1=500  # why\nb.js R2=3  # why\n";

assert.deepEqual(ratchet(base, base), [], "same file");
assert.deepEqual(ratchet(base, base.replace("R1=500", "R1=501")), ["a.js R1: 500 -> 501"], "raised n");
assert.deepEqual(ratchet(base, base + "c.js R5=1\n"), ["c.js R5: new -> 1"], "new pair");
assert.deepEqual(ratchet(base, base + "a.js R2=1\n"), ["a.js R2: new -> 1"], "same path, new rule");
assert.deepEqual(ratchet(base, base.replace("R1=500", "R1=400")), [], "lowered n");
assert.deepEqual(ratchet(base, "b.js R2=3\n"), [], "removed line");
assert.deepEqual(ratchet(base, "# other\na.js R1=500 # changed why\n\nb.js R2=3\n"), [], "comment-only change");
assert.deepEqual(ratchet("", "a.js R1=1\n"), ["a.js R1: new -> 1"], "empty base");
assert.deepEqual(
  ratchet(base, base.replace("R1=500", "R1=600").replace("R2=3", "R2=4")),
  ["a.js R1: 500 -> 600", "b.js R2: 3 -> 4"],
  "several violations",
);
console.log("arch-ratchet: ok");
