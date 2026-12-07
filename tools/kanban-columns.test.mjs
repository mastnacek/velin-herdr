// The fold rule of the SPAI Kanban columns (mods/velin-kanban/model/board.js): node tools/kanban-columns.test.mjs
import assert from "node:assert/strict";
import { isCollapsed } from "../mods/velin-kanban/model/board.js";

assert.equal(isCollapsed("done", 0, {}), true, "empty, no override: collapsed");
assert.equal(isCollapsed("done", 3, {}), false, "not empty, no override: open");
assert.equal(isCollapsed("done", 0, { done: false }), false, "empty, opened by the person");
assert.equal(isCollapsed("done", 3, { done: true }), true, "not empty, folded by the person");
assert.equal(isCollapsed("done", 0, undefined), true, "undefined overrides, empty");
assert.equal(isCollapsed("done", 2, undefined), false, "undefined overrides, not empty");
assert.equal(isCollapsed("done", 0, { todo: false }), true, "override of another column is ignored");
console.log("kanban-columns: ok");
