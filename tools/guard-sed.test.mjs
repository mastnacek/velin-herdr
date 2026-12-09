// sed rule of the reviewer and kolega guards: only `sed -n <N[,M]p> [files]`, no options after the script.
// The test only feeds the hooks a command as JSON, it never runs sed. node tools/guard-sed.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const hooks = join(root, "agent/bundled/roles/.claude/hooks");
const scratch = join(root, ".claude/tmp");
mkdirSync(scratch, { recursive: true });
const home = mkdtempSync(join(scratch, "guard-sed-"));
const dir = join(home, ".claude/projects");
mkdirSync(dir, { recursive: true });
const file = join(dir, "t.jsonl").replaceAll("\\", "/");
writeFileSync(file, "a\nb\n");

const decision = (role, command) => {
  const r = spawnSync("bash", [join(hooks, `${role === "kolega" ? "kolega" : "reviewer"}-guard.sh`)], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command }, cwd: dir.replaceAll("\\", "/") }),
    env: { ...process.env, CC_ROLE: role, KOLEGA_HOME: home.replaceAll("\\", "/") },
    encoding: "utf8",
  });
  const out = r.stdout.trim();
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecision : "allow";
};

const allowed = [`sed -n 5p ${file}`, `sed -n 1,20p ${file}`, `sed -n '1,$p' ${file} | head -3`];
const denied = [
  `sed -n 1p -e '1e touch x' ${file}`,
  `sed -n 1p -i ${file}`,
  `sed -n 1p --in-place ${file}`,
  `sed -n 1p --expression=1e ${file}`,
  `sed -n 1p -f s.sed ${file}`,
  `sed -n 1p -- ${file}`,
  `sed -n 1p -s ${file}`,
  `sed -n 1p -E ${file}`,
];

let bad = 0;
for (const role of ["reviewer", "kolega"]) {
  for (const [list, want] of [[allowed, "allow"], [denied, "deny"]]) {
    for (const c of list) {
      const got = decision(role, c);
      if (got !== want) {
        bad++;
        console.log(`FAIL ${role}: ${c} -> ${got}, wanted ${want}`);
      }
    }
  }
}
assert.equal(bad, 0, `${bad} sed cases wrong`);
console.log("guard-sed: ok");
