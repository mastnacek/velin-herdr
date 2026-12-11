// Reviewer guard: exactly the knowledge base read tools and LSP are allowed besides Read/Grep/Glob/Bash.
// The test only feeds the hook JSON, it never runs a tool. node tools/guard-reviewer-kb.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const hook = join(root, "agent/bundled/roles/.claude/hooks/reviewer-guard.sh");

const decision = (tool_name, tool_input = {}) => {
  const r = spawnSync("bash", [hook], {
    input: JSON.stringify({ tool_name, tool_input, cwd: root.replaceAll("\\", "/") }),
    env: { ...process.env, CC_ROLE: "reviewer", NO_REVIEWER_GUARD: "" },
    encoding: "utf8",
  });
  const out = r.stdout.trim();
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecision : "allow";
};

const cases = [
  ["mcp__knowledge-base__kb_search", "allow"],
  ["mcp__knowledge-base__kb_read_source", "allow"],
  ["mcp__knowledge-base__kb_list_collections", "allow"],
  ["LSP", "allow"],
  ["mcp__knowledge-base__kb_write", "deny"],
  ["mcp__knowledge-base__kb_search_x", "deny"],
  ["mcp__knowledge-base-x__kb_search", "deny"],
  ["mcp__knowledge-base__KB_SEARCH", "deny"],
  ["MCP__knowledge-base__kb_search", "deny"],
  ["lsp", "deny"],
  ["mcp__serena__find_symbol", "deny"],
  ["WebFetch", "deny"],
  ["Write", "deny"],
  ["Bash", "allow", { command: "git status" }],
  ["Bash", "deny", { command: "rm -rf x" }],
];

let bad = 0;
for (const [tool, want, input] of cases) {
  const got = decision(tool, input);
  if (got !== want) {
    bad++;
    console.log(`FAIL ${tool}: ${got}, wanted ${want}`);
  }
}
assert.equal(bad, 0, `${bad} reviewer kb cases wrong`);
console.log("guard-reviewer-kb: ok");
