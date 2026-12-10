// Arch rule R7: no cx.spawn / cx.timer with render's own cx inside a render method. node tools/arch-render.test.mjs
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { check } from "./arch.test.mjs";

// R7 findings of one fixture: a mod file with the given class body.
function r7(body, file = "mods/velin-x/main.js") {
  const root = mkdtempSync(join(tmpdir(), "arch-render-"));
  try {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), `export default class X extends View {\n${body}\n}\n`);
    return check(root).filter((v) => v.rule === "R7").map((v) => `${v.line}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// flagged
assert.deepEqual(r7("  render(cx) {\n    cx.spawn(async () => {});\n    return div();\n  }"), ["3"], "cx.spawn in render");
assert.deepEqual(r7("  render(cx) {\n    cx.timer.after(10, () => {});\n    return div();\n  }"), ["3"], "cx.timer.after in render");
assert.deepEqual(r7("  render(c) {\n    c.spawn(async () => {});\n    return div();\n  }"), ["3"], "other name of cx");
assert.deepEqual(
  r7("  readAll(cx) {\n    cx.spawn(async () => {});\n  }\n  render(cx) {\n    this.readAll(cx);\n    return div();\n  }"),
  ["6"],
  "a helper of the class that spawns, called with render's cx",
);
assert.deepEqual(
  r7("  render(cx) {\n    const f = (a) => a.x;\n    cx.spawn(async () => {});\n    return div();\n  }"),
  ["4"],
  "an arrow without cx does not shadow it",
);

// allowed
const spawnIn = "  readAll(cx) {\n    cx.spawn(async () => {});\n  }\n";
assert.deepEqual(r7("  render(cx) {\n    return div().on_click((_e, cx) => cx.spawn(async () => {}));\n  }"), [], "on_click");
assert.deepEqual(
  r7("  render(cx) {\n    return div().on_click((_e, cx) => {\n      cx.spawn(async () => {});\n    });\n  }"),
  [],
  "block handler",
);
assert.deepEqual(
  r7("  init(_p, cx) {\n    cx.spawn(async () => {});\n    cx.timer.every(1, (cx) => cx.spawn(async () => {}));\n  }"),
  [],
  "init",
);
assert.deepEqual(
  r7(`  init(_p, cx) {\n    cx.timer.every(1, (cx) => this.readAll(cx));\n  }\n${spawnIn}` +
    "  render(cx) {\n    return div().on_click((_e, cx) => this.readAll(cx));\n  }"),
  [],
  "a spawn in a timer callback and a helper called from a handler",
);
assert.deepEqual(r7(`${spawnIn}  render(cx) {\n    return div().child(this.other(cx));\n  }`), [], "helper that does not spawn");
assert.deepEqual(r7("  render(cx) {\n    return div().child('render(cx) { cx.spawn(1); }');\n  }"), [], "inside a string");
assert.deepEqual(r7("  render(cx) {\n    cx.spawn(async () => {});\n  }", "tools/x.mjs"), [], "outside mods");

// the repo itself
const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
assert.deepEqual(check(repo).filter((v) => v.rule === "R7").map((v) => `${v.path}:${v.line}`), [], "the repo has no R7");
console.log("arch-render: ok");
