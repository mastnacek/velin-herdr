// Finding the project root from a subfolder (mods/velin-kanban/model/root.js): node tools/kanban-root.test.mjs
import assert from "node:assert/strict";
import { ancestors, projectName } from "../mods/velin-kanban/model/root.js";

assert.deepEqual(
  ancestors("D:\\01_programovani\\velin-herdr\\mods"),
  ["D:/01_programovani/velin-herdr/mods", "D:/01_programovani/velin-herdr", "D:/01_programovani", "D:"],
  "windows path, drive without a trailing slash",
);
assert.deepEqual(ancestors("D:\\a\\b\\"), ["D:/a/b", "D:/a", "D:"], "trailing backslash ignored");
assert.deepEqual(ancestors("D:/a/b//"), ["D:/a/b", "D:/a", "D:"], "trailing slashes ignored");
assert.deepEqual(ancestors("/home/u/p/sub"), ["/home/u/p/sub", "/home/u/p", "/home/u", "/home"], "posix path stops below /");
assert.equal(ancestors("/a/b/c/d/e/f/g/h/i/j").length, 8, "at most 8");
assert.deepEqual(ancestors(""), [], "empty folder");
assert.equal(projectName("D:\\x\\velin-herdr"), "velin-herdr", "name from a backslash root");
assert.equal(projectName("/home/u/velin/"), "velin", "name from a posix root");
console.log("kanban-root: ok");
