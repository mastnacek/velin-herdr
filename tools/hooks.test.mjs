// The approval and no-spawn hooks of agent/velin-agent.mjs, run as child processes: node tools/hooks.test.mjs
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const cli = new URL("../agent/velin-agent.mjs", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const scratch = new URL("../.claude/tmp/hooks-test", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
mkdirSync(scratch, { recursive: true });
// no HC_TERMINAL_ID: the approve hook must never focus a real terminal
// a temporary VELIN_HOME: the user's real automode state must not decide what the approve hook does
const env = { ...process.env, HERDR_APP_HOME: scratch, VELIN_HOME: join(scratch, "velin-home") };
delete env.HC_TERMINAL_ID;
delete env.NO_AGENT_GUARD;

function run(hook, command) {
  const r = spawnSync("node", [cli, "hook", hook], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command }, cwd: scratch }), encoding: "utf8", env,
  });
  assert.equal(r.status, 0, `${hook} exit: ${r.stderr}`);
  return r.stdout.trim();
}
const decision = (out) => (out ? JSON.parse(out).hookSpecificOutput.permissionDecision : "");

// hook approve
const ask = [
  "velin-agent agent start x --role coder",
  'node "C:/Users/u/.config/herdr-app/velin/agent/velin-agent.mjs" agent send x hello',
  'velin-agent agent st""art x --role coder',
  'velin-""agent agent start x --role coder',
  ";velin-agent agent start x --role coder",
  "(velin-agent agent send x hi)",
  "velin-agent agent\\\nstart x --role coder", // line continuation: backslash and a real newline
];
const pass = [
  "velin-agent agent start r --role reviewer",
  "velin-agent agent read x",
  "W=D:/01_programovani/velin-herdr/.claude/worktrees/x; sed -n 1,16p $W/agent/watch-lib.mjs | grep -n import",
  "git -C D:/01_programovani/velin/docs log --oneline | head -3",
  "cat agent/velin-agent.mjs | grep -n approve",
  "git status",
  // agent/ in a path after the program word is not the agent subcommand
  "for f in agent/velin-agent.mjs agent/kolega-watch.mjs; do cmp $f x; done",
  "diff agent/velin-agent.mjs agent/watch-lib.mjs | head",
];
for (const c of ask) assert.equal(decision(run("approve", c)), "ask", `approve should ask: ${c}`);
for (const c of pass) assert.equal(run("approve", c), "", `approve should pass: ${c}`);

// hook no-spawn
const deny = [
  "velin-agent agent end x",
  "node C:/a/velin-agent.mjs agent start x --role coder",
  "hc run velin-coder task",
  ";velin-agent agent end x",
  "true&&velin-agent agent end x",
  "(velin-agent agent end x)",
  "echo|velin-agent agent stop x",
];
const allow = [
  "git -C D:/x/velin-herdr log --grep 'agent end'",
  "grep -rn 'agent start' D:/01_programovani/velin/docs",
  "velin-agent agent list",
  "for f in agent/velin-agent.mjs agent/kolega-watch.mjs; do cmp $f x; done",
  "diff agent/velin-agent.mjs agent/watch-lib.mjs | head",
  "rg 'hc run' docs",
  'grep "hc keys" file',
  "hc run --help",
  "hc label -h",
  "velin-agent agent start --help",
];
for (const c of deny) assert.equal(decision(run("no-spawn", c)), "deny", `no-spawn should deny: ${c}`);
for (const c of allow) assert.equal(run("no-spawn", c), "", `no-spawn should allow: ${c}`);

console.log(`hooks ok: ${ask.length + pass.length + deny.length + allow.length} cases`);
