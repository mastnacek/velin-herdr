// "Obnovit v roli": agent/restore.mjs (needsRestore, restoreLine) and its twin in the mod: node tools/restore.test.mjs
import assert from "node:assert/strict";
import { needsRestore, restoreLine } from "../agent/restore.mjs";
import { needsRestore as modNeeds } from "../mods/velin-sessions/features/restore/needs.js";

const shell = (name, argv0 = name) => ({ name, argv: [argv0, "-NoExit"] });
const pwsh = shell("pwsh.exe", "C:\\Program Files\\PowerShell\\7\\pwsh.exe");
const term = (o = {}) => ({ state: "live", labels: { "velin.role": "coder" }, foreground: pwsh, ...o });

const cases = [
  [term(), true, "pwsh by name"],
  [term({ foreground: shell("bash") }), true, "bash"],
  [term({ foreground: shell("sh") }), true, "sh"],
  [term({ foreground: shell("cmd.exe") }), true, "cmd.exe"],
  [term({ foreground: shell("powershell.exe") }), true, "powershell.exe"],
  [term({ foreground: { name: "x", argv: ["C:\\Windows\\System32\\cmd.exe"] } }), true, "shell by argv[0]"],
  [term({ labels: {} }), false, "no role label"],
  [term({ labels: undefined }), false, "no labels"],
  [term({ state: "finished" }), false, "not live"],
  [term({ foreground: { name: "claude.exe", argv: ["claude"] } }), false, "claude runs"],
  [term({ foreground: { name: "node.exe", argv: ["node", "velin-agent.mjs", "launch", "coder"] } }), false, "launch runs"],
  [term({ foreground: undefined }), false, "no foreground"],
];
for (const [t, want, what] of cases) {
  assert.equal(needsRestore(t), want, what);
  assert.equal(modNeeds(t), want, `mod: ${what}`);
}

const a = { node: "C:\\Program Files\\nodejs\\node.exe", cli: "C:\\Users\\o'neil\\velin agent\\velin-agent.mjs" };
a.role = "coder"; a.sessionId = "abc-123";
const ps = "& 'C:\\Program Files\\nodejs\\node.exe' 'C:\\Users\\o''neil\\velin agent\\velin-agent.mjs' 'launch' 'coder'";
assert.equal(restoreLine("pwsh.exe", a), `${ps} '--resume' 'abc-123'`);
assert.equal(restoreLine("powershell", { ...a, sessionId: undefined }), ps);
assert.equal(restoreLine("bash", { ...a, node: "node", cli: "/home/o'neil/a b/velin-agent.mjs" }),
  "'node' '/home/o'\\''neil/a b/velin-agent.mjs' 'launch' 'coder' '--resume' 'abc-123'");
assert.equal(restoreLine("sh", { ...a, node: "node", cli: "/x/c.mjs", sessionId: "" }), "'node' '/x/c.mjs' 'launch' 'coder'");
assert.equal(restoreLine("cmd.exe", { ...a, node: "node", cli: "C:\\a b\\c.mjs" }),
  '"node" "C:\\a b\\c.mjs" "launch" "coder" "--resume" "abc-123"');
console.log("restore ok");
