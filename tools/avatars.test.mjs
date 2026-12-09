// sheetOf(role, set): a figure of the set wins, a role the set lacks keeps its robot, unknown input the default robot.
// robot.js imports gpui-kit (a Herdr module): take just the sheetOf function and bind it to the generated sheets.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sheetsUrl = new URL("../mods/velin-sessions/features/avatar/sheets/sheets.js", import.meta.url).href;
const fn = readFileSync(new URL("../mods/velin-sessions/features/avatar/robot.js", import.meta.url), "utf8")
  .match(/export function sheetOf[\s\S]*?\r?\n}\r?\n/)[0];
const code = `import { SHEETS, SETS } from "${sheetsUrl}";\n${fn}`;
const { sheetOf } = await import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));
const { SHEETS, SETS } = await import(sheetsUrl);

assert.equal(sheetOf("orchestrator", "meiji"), SETS.meiji.orchestrator); // the figure
assert.equal(sheetOf("orchestrator", "robot"), SHEETS[""]); // robot set: the default robot
assert.equal(sheetOf("orchestrator"), SHEETS[""]); // no set given
assert.equal(sheetOf("coder", "meiji"), SETS.meiji.coder); // the carpenter
assert.equal(sheetOf("coder", "robot"), SHEETS.coder); // robot set: its own robot
for (const role of ["tester", "reviewer", "advisor"]) {
  assert.equal(sheetOf(role, "meiji"), SHEETS[role]); // no figure in the set: its own robot
}
// the Kolega: the helmet with its eye in the robot set and by default, Velín's own robot in the meiji set
assert.equal(sheetOf("kolega", "robot"), SHEETS.kolega);
assert.equal(sheetOf("kolega"), SHEETS.kolega);
assert.match(SHEETS.kolega.image, /eye_sheet\.png$/);
assert.equal(sheetOf("kolega", "meiji"), SETS.meiji.kolega);
assert.match(SETS.meiji.kolega.image, /robot_kolega_sheet\.png$/);
assert.equal(sheetOf("", "meiji"), SHEETS[""]);
assert.equal(sheetOf("nonsense", "meiji"), SHEETS[""]);
assert.equal(sheetOf("orchestrator", "toString"), SHEETS[""]); // not a key of SETS
assert.equal(sheetOf("toString", "meiji"), SHEETS[""]); // not a key of the sheets

// the figure has the sequences the avatar asks for; the others fall back to idle (Robot.has)
// the orchestrator's station master is rigged: all 14 sequences of Velín's robot (names, order, frame counts)
const RIG = { idle: 40, event: 24, read: 30, think: 24, blocked: 24, done: 24, error: 24, sleep: 32, wake: 17, ride: 77,
  talk: 16, glasses_on: 29, read_g: 30, glasses_off: 29 };
assert.deepEqual(Object.keys(SETS.meiji.orchestrator.seq), Object.keys(RIG));
for (const [name, n] of Object.entries(RIG)) assert.equal(SETS.meiji.orchestrator.seq[name][1], n, name);
for (const name of ["wake", "ride", "glasses_on", "glasses_off"]) {
  assert.equal(SETS.meiji.orchestrator.seq[name][2], false, `${name} runs once`);
}
// the carpenter is rigged too: the same 14 sequences
assert.deepEqual(Object.keys(SETS.meiji.coder.seq), Object.keys(RIG));
for (const [name, n] of Object.entries(RIG)) assert.equal(SETS.meiji.coder.seq[name][1], n, `coder ${name}`);
for (const name of ["wake", "ride", "glasses_on", "glasses_off"]) {
  assert.equal(SETS.meiji.coder.seq[name][2], false, `coder ${name} runs once`);
}
for (const m of [SETS.meiji.orchestrator, SETS.meiji.coder]) {
  assert.deepEqual(m.cell, [80, 72]);
  for (const [first, n] of Object.values(m.seq)) assert.ok(Math.floor((first + n - 1) / m.cols) < m.rows);
}
console.log("avatars.test: ok");
