// no-code-edit of .claude/hooks/repo-guard.mjs: the orchestrator may make small edits (at most 5 lines).
// Run: node tools/repo-guard-small-edit.test.mjs
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");
const guard = `${root}/.claude/hooks/repo-guard.mjs`;

// Returns the deny reason, or "" when allowed. Paths are relative: the repo may itself live in a worktree.
function run(tool_name, tool_input, role = "") {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: root, CC_ROLE: role };
  const input = JSON.stringify({ tool_name, tool_input, cwd: root });
  const r = spawnSync("node", [guard, "no-code-edit"], { input, encoding: "utf8", env });
  assert.equal(r.status, 0, `exit ${r.status}: ${r.stderr}`);
  const out = r.stdout.trim();
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecisionReason : "";
}
const lines = (n) => Array.from({ length: n }, (_, i) => `l${i}`).join("\n");
const edit = (file_path, n, role) => run("Edit", { file_path, old_string: lines(n), new_string: lines(n) }, role);

for (const role of ["", "orchestrator"]) {
  assert.equal(edit("mods/x.js", 1, role), "", "1-line edit");
  assert.equal(edit("shared/y.js", 5, role), "", "5-line edit");
  const two = { old_string: lines(2), new_string: lines(2) };
  assert.equal(run("MultiEdit", { file_path: "mods/x.js", edits: [two, two] }, role), "", "MultiEdit of small edits");

  assert.match(edit("mods/x.js", 6, role), /coder/, "6-line edit");
  const big = { old_string: lines(6), new_string: "a" };
  assert.match(run("MultiEdit", { file_path: "mods/x.js", edits: [two, big] }, role), /coder/, "big MultiEdit part");
  assert.match(run("Write", { file_path: "mods/x.js", content: "a" }, role), /coder/, "Write");
  assert.match(run("Edit", { file_path: "mods/x.js" }, role), /coder/, "size unknown");
  assert.match(edit("tools/check.sh", 1, role), /coder/, "gate file");
  assert.match(edit("tools/arch.test.mjs", 1, role), /coder/, "gate file");
  assert.match(edit(".claude/hooks/repo-guard.mjs", 1, role), /coder/, "guard file");
  assert.match(edit(".githooks/pre-commit", 1, role), /coder/, "git hook");
  assert.match(edit("agent/bundled/roles/.claude/hooks/reviewer-guard.sh", 1, role), /coder/, "nested hooks folder");
  assert.match(edit("tools/arch-exceptions.txt", 1, role), /coder/, "arch exceptions");
  assert.match(edit("tools/repo-guard.test.mjs", 1, role), /coder/, "any test file");
  assert.match(edit(`${root}/.claude/worktrees/t/mods/a.js`, 1, role), /coder/, "worktree");
}
assert.equal(edit("mods/x.js", 1, "coder"), "", "coder is not affected");
assert.equal(run("Write", { file_path: "mods/x.js", content: "a" }, "tester"), "", "tester is not affected");
console.log("repo-guard small-edit: ok");
