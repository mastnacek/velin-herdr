// Where `agent start` puts the new tab: labels that pin it to the starter's project. node tools/place.test.mjs
import assert from "node:assert/strict";
import { tabLabels, tabIdOf, nameTab } from "../agent/place.mjs";

const id = "tb" + "0123456789abcdef".repeat(2);
const want = ["--label", "herdr.space=spd67e", "--label", `herdr.tab=${id}`];
assert.deepEqual(tabLabels({ "herdr.space": "spd67e", "herdr.tab": "tb1d96" }, id), want, "starter space");
assert.deepEqual(tabLabels({ "herdr.space": "pc/spd67e" }, id), want, "remote machine prefix stripped");
assert.deepEqual(tabLabels({}, id), [], "no label");
assert.deepEqual(tabLabels({ "herdr.space": "" }, id), [], "empty label");
assert.deepEqual(tabLabels(undefined, id), [], "no starter");
const fresh = tabLabels({ "herdr.space": "s" })[3];
assert.match(fresh, /^herdr\.tab=tb[0-9a-f]{32}$/, "generated tab id");
assert.notEqual(fresh, tabLabels({ "herdr.space": "s" })[3], "ids differ");
assert.equal(tabIdOf(want), id, "tab id from labels");
assert.equal(tabIdOf([]), null, "no labels, no tab id");
assert.equal(nameTab([], "x", () => assert.fail("no sleep")), false, "nothing to name without labels");
console.log("place.test: ok");
