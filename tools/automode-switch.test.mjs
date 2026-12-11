// The automode switch check of the approve hook asks only for a real switch. node tools/automode-switch.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "..", "agent", "velin-agent.mjs");
const tmp = realpathSync(mkdtempSync(join(tmpdir(), "automode-switch-")));
const home = join(tmp, "velin"), dir = join(tmp, "p");
mkdirSync(home); mkdirSync(dir);
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && k !== "HC_TERMINAL_ID"));
const asks = (command) => spawnSync("node", [CLI, "hook", "approve"], {
  cwd: dir, encoding: "utf8", env: { ...env, VELIN_HOME: home },
  input: JSON.stringify({ cwd: dir, tool_name: "Bash", tool_input: { command } }),
}).stdout.includes("Zapnout/Vypnout automode");

const free = [
  'velin-agent agent send x "please run velin-agent automode on"',
  'spai log SPAI-1 "Automode ON"',
  'velin-agent agent start c --message "x"',
  'spai log SPAI-1 "Automode ON for velin-herdr"; velin-agent agent start c',
  "echo automode on",
  "velin-agent automode status",
];
const ask = [
  "velin-agent automode on", "velin-agent automode off --json", "node agent/velin-agent.mjs automode on --project /x",
  "velin-agent.cmd automode --json off", "/usr/bin/velin-agent automode ON", "FOO=1 velin-agent automode on",
  "sh -c 'velin-agent automode on'", "velin-agent $(echo automode) on", "X=automode; velin-agent $X on",
  "velin-agent automode on --project D:/x", "cd D:/x && velin-agent automode off",
  "nohup velin-agent automode on", "env -i velin-agent automode on", "node --no-warnings agent/velin-agent.mjs automode on",
  "if true; then velin-agent automode on; fi", 'eval "velin-agent automode on"', "X=velin-agent; $X automode on",
];
try {
  for (const c of free) assert.equal(asks(c), false, `free: ${c}`);
  for (const c of ask) assert.equal(asks(c), true, `ask: ${c}`);
  console.log("automode-switch: ok");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
