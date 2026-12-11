// Arch rules R8-R11 (Herdr pitfalls) and R2 for shell hooks. node tools/arch-pitfalls.test.mjs
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { check } from "./arch.test.mjs";

// Findings "<rule>:<line>" of one fixture file.
function found(file, text, rules = /^R(8|9|10|11)$/) {
  const root = mkdtempSync(join(tmpdir(), "arch-pitfalls-"));
  try {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
    return check(root).filter((v) => rules.test(v.rule)).map((v) => `${v.rule}:${v.line}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
const mod = (body, file = "mods/velin-x/main.js") => found(file, `export default class X extends View {\n${body}\n}\n`);

// R8
assert.deepEqual(mod("  render(cx) {\n    this.s = InputState.new({});\n  }"), ["R8:3"], "InputState.new in render");
assert.deepEqual(mod("  load() {\n    this.e = EditorState.new({});\n  }"), ["R8:3"], "EditorState.new in another method");
assert.deepEqual(found("shared/x.js", "export const s = InputState.new({});\n"), ["R8:1"], "outside any method");
assert.deepEqual(mod("  init(_p, cx) {\n    this.s = InputState.new({});\n    this.e = EditorState.new({});\n  }"), [], "inside init");
assert.deepEqual(mod("  render(cx) {\n    return \"InputState.new(\";\n  }"), [], "in a string");
assert.deepEqual(found("tools/x.mjs", "const s = InputState.new({});\n"), [], "outside mods and shared");

// R9
assert.deepEqual(found("tools/x.mjs", "await readTextFile(p, undefined);\n"), ["R9:1"], "undefined second argument");
assert.deepEqual(found("tools/x.mjs", "await readTextFile(join(a, b),\n  undefined);\n"), ["R9:1"], "nested call, split line");
assert.deepEqual(found("tools/x.mjs", "await readTextFile(p);\nawait readTextFile(p, \"utf8\");\n"), [], "no second argument, utf8");
assert.deepEqual(found("tools/x.mjs", "await readTextFile(p, f(undefined));\nreadTextFile(undefined);\n"), [], "undefined nested or first");

// R10
const ch = (e) => mod(`  render() {\n    return div()${e};\n  }`);
assert.deepEqual(ch(".child(null).child( undefined )"), ["R10:3", "R10:3"], "child(null), child(undefined)");
assert.deepEqual(ch(".child(x).child(a ?? null).children([null])"), [], "variable, expression, children");

// R11
const popup = (arg) => mod(`  open() {\n    openOverlay(${arg});\n  }`);
assert.deepEqual(popup('{ mod: "m", kind: "popup", width: 1 }'), ["R11:3"], "kind popup");
assert.deepEqual(popup("{ mod: 'm', width: 1,\n      kind : 'popup' }"), ["R11:3"], "split, single quotes");
assert.deepEqual(popup('popup({ mod: "m", width: 1 })'), [], "through popup()");
assert.deepEqual(popup('{ mod: "m", kind: "dialog" }'), [], "dialog");
assert.deepEqual(found("tools/x.mjs", 'openOverlay({ kind: "popup" });\n'), [], "outside mods and shared");

// R2 of shell hooks: 140 characters pass, 141 do not, other files of the hooks folder are not scanned
const sh = (n) => `#!/bin/sh\n${"x".repeat(n)}\n`;
const hooks = "agent/bundled/roles/.claude/hooks";
assert.deepEqual(found(`${hooks}/a.sh`, sh(141), /^R2$/), ["R2:2"], "141 chars in a role hook");
assert.deepEqual(found(`${hooks}/a.sh`, sh(140), /^R2$/), [], "140 chars in a role hook");
assert.deepEqual(found(`${hooks}/a.json`, sh(200), /^R2$/), [], "not a .sh");
assert.deepEqual(found(".githooks/pre-commit", sh(141), /^R2$/), ["R2:2"], "141 chars in a git hook");
assert.deepEqual(found(".githooks/pre-commit", sh(140).replace(/\n/g, "\r\n"), /^R2$/), [], "CRLF is not counted");

// the repo itself has no R8-R11
const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
assert.deepEqual(check(repo).filter((v) => /^R(8|9|10|11)$/.test(v.rule)).map((v) => `${v.path}:${v.line}`), [], "the repo has none");
console.log("arch-pitfalls: ok");
