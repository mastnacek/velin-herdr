// agent-no-spawn.sh: an agent may read `velin-agent automode status` but not switch automode (the user's approvals).
// node tools/guard-automode.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const hook = join(resolve(dirname(fileURLToPath(import.meta.url)), ".."), "agent/bundled/roles/.claude/hooks/agent-no-spawn.sh");

const decision = (command, role = "coder") => {
  const r = spawnSync("bash", [hook], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
    env: { ...process.env, CC_ROLE: role }, encoding: "utf8",
  });
  const out = r.stdout.trim();
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecision : "allow";
};

const denied = [
  "velin-agent automode on", "velin-agent automode off", "velin-agent automode on --json", "velin-agent automode --json off",
  "velin-agent automode on --project /x", "velin-agent.mjs automode on", "velin-agent.cmd automode off", "VELIN-AGENT automode ON",
  "node agent/velin-agent.mjs automode on", "node /a/b/velin-agent.mjs automode off --project /x",
  "/usr/bin/velin-agent automode on", "FOO=1 velin-agent automode on", "env velin-agent automode on",
  "sh -c 'velin-agent automode on'", "echo x && velin-agent automode off", "timeout 5 node velin-agent.mjs automode on",
];
const allowed = [
  "velin-agent automode status", "velin-agent automode status --json", "node agent/velin-agent.mjs automode status --project /x",
  "velin-agent roles", "cat notes/automode.md", "echo automode on",
];

for (const c of denied) assert.equal(decision(c), "deny", `should deny: ${c}`);
for (const c of allowed) assert.equal(decision(c), "allow", `should allow: ${c}`);
for (const role of ["orchestrator", ""]) assert.equal(decision("velin-agent automode on", role), "allow", `role '${role}' is not limited`);
console.log(`guard-automode: ${denied.length} denied, ${allowed.length} allowed ok`);
