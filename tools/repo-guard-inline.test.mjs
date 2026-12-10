// no-shell-edit of .claude/hooks/repo-guard.mjs: inline node -e / python -c writes, allowed only into .claude/tmp or outside the repo.
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");
const guard = `${root}/.claude/hooks/repo-guard.mjs`;

// Returns the deny reason, or "" when the call is allowed.
function run(tool_name, command, role = "coder") {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: root, CC_ROLE: role };
  const input = JSON.stringify({ tool_name, tool_input: { command }, cwd: root });
  const r = spawnSync("node", [guard, "no-shell-edit"], { input, encoding: "utf8", env });
  assert.equal(r.status, 0, `exit ${r.status}: ${r.stderr}`);
  const out = r.stdout.trim();
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecisionReason : "";
}

const allowed = [
  `node -e "require('fs').writeFileSync('.claude/tmp/x.json','{}')"`,
  `node -e "require('fs').writeFileSync('C:/Users/u/AppData/Local/Temp/x.txt','a')"`,
  `python -c "open('.claude/tmp/x.txt','w').write('a')"`,
];
const denied = [
  `node -e "require('fs').writeFileSync('mods/x.js','x')"`,
  `node -e "require('fs').writeFileSync(p,'x')"`,
  `node -e "require('fs').writeFileSync('.claude/tmp/a','x');require('fs').appendFileSync('shared/b.js','x')"`,
  `python -c "open('mods/x.js','w').write('a')"`,
  // review bypasses: only the first argument of a write call counts, and it must be one quoted literal
  `node -e "require('fs').writeFileSync(process.argv[1],'/tmp/a.txt')" mods/x.js`, // A
  `node -e "const d='mods';require('fs').writeFileSync(d+'/x.js','x')"`, // B
  `python -c "d='mods';open(d+'/x.js','w').write('a')"`, // C
  "node -e \"require('fs').writeFileSync(`mods/${1}.js`,'/tmp/a.txt')\"", // D
  `node -e "require('fs').writeFileSync('.claude/tmp/../../mods/x.js','x')"`, // E
  `node -e "const w=require('fs').writeFileSync;w('mods/x.js','x')"`,
  `echo x > .claude/tmp/../mods/x.js`, // redirect climbing out of .claude/tmp
  `cd .claude/tmp && node -e "require('fs').writeFileSync('../../mods/x.js','x')"`, // relative to a changed cwd
  `cd .claude/tmp && echo x > ../../mods/x.js`,
];
for (const tool of ["Bash", "PowerShell"]) {
  for (const c of allowed) assert.equal(run(tool, c), "", `${tool} allow: ${c}`);
  for (const c of denied) assert.match(run(tool, c), /no-shell-edit/, `${tool} deny: ${c}`);
}
assert.equal(run("Bash", denied[0], "orchestrator"), "", "the orchestrator is not checked");
console.log("repo-guard-inline: ok");
