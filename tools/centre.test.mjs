// shared/centre.js: node tools/centre.test.mjs
import assert from "node:assert/strict";
import { centred, popup } from "../shared/centre.js";

const vp = { width: 1920, height: 1032 };
assert.deepEqual(centred({ mod: "m", width: 380, height: 420 }, vp),
  { mod: "m", kind: "popup", width: 380, height: 420, at: { x: 770, y: 306 } }, "px");
const share = centred({ width: 520, height: 0.6 }, vp);
assert.equal(share.height, 619, "share of the window height");
assert.deepEqual(share.at, { x: 700, y: 207 }, "share: centred");
assert.deepEqual(centred({ width: 640, height: 450 }, { width: 500, height: 300 }).at, { x: 0, y: 0 }, "viewport smaller: clamped");
assert.equal(popup({ width: 1, height: 1 }).kind, "popup", "no viewport: still a popup");
console.log("centre ok");
