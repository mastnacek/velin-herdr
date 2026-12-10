// The INSIGHT line of agent/kolega-watch.mjs: node tools/insight-line.test.mjs
import assert from "node:assert/strict";
import { insightLine } from "../agent/insight-line.mjs";

assert.equal(
  insightLine("SPAI-5", "u", "a title", "/home/u"),
  "INSIGHT SPAI-5 @u: a title (spai show SPAI-5 --project /home/u --json)",
);
assert.equal(insightLine("SPAI-5", "u", "  a \n\t b\r\n c  ", "/h"), "INSIGHT SPAI-5 @u: a b c (spai show SPAI-5 --project /h --json)");
assert.equal(insightLine("SPAI-5", "u", "", "/h"), "INSIGHT SPAI-5 @u:  (spai show SPAI-5 --project /h --json)");
assert.match(insightLine("SPAI-5", "u", "t", "C:\\Users\\u"), /--project C:\/Users\/u --json\)$/);
const line = insightLine("SPAI-129", "jaroslav", "x\ny", "C:\\Users\\u");
assert.ok(!/[\r\n]/.test(line));
assert.ok(line.startsWith("INSIGHT SPAI-129 @jaroslav:"));
console.log("insight-line tests ok");
