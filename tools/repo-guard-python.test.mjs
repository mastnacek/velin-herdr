// no-stdin-python of .claude/hooks/repo-guard.mjs run as a child process: node tools/repo-guard-python.test.mjs
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");
const guard = `${root}/.claude/hooks/repo-guard.mjs`;

// Returns the deny reason, or "" when the call is allowed.
function run(tool_name, command, role) {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: root, CC_ROLE: role };
  const input = JSON.stringify({ tool_name, tool_input: { command }, cwd: root });
  const r = spawnSync("node", [guard, "no-stdin-python"], { input, encoding: "utf8", env });
  assert.equal(r.status, 0, `exit ${r.status}: ${r.stderr}`);
  const out = r.stdout.trim();
  if (!out) return "";
  const o = JSON.parse(out).hookSpecificOutput;
  assert.equal(o.permissionDecision, "deny");
  return o.permissionDecisionReason;
}

const denied = ["python -", "python3 - <<'EOF'\nprint(1)\nEOF", "py -", "python", "python.exe -", "C:/Python313/python.exe -",
  "cd x && python -"];
const allowed = ["python .claude/tmp/x.py", "python3 tools/a.py --flag", 'python -c "print(1)"', "python -m json.tool f.json",
  "python --version", "python -V", "echo 1 | python -", "python agent/bundled/roles/scripts/kolega-read.py t.jsonl 1 2",
  "python a.py || python b.py",
  "cat > .claude/tmp/x.py <<'EOF'\nprint(1)\nEOF\npython .claude/tmp/x.py"];

for (const role of ["coder", "tester"]) {
  for (const tool of ["Bash", "PowerShell"]) {
    for (const c of denied) assert.match(run(tool, c, role), /^no-stdin-python: /, `${role} ${tool} deny ${c}`);
    for (const c of allowed) assert.equal(run(tool, c, role), "", `${role} ${tool} allow ${c}`);
  }
}
for (const role of ["", "orchestrator"]) assert.equal(run("Bash", "python -", role), "", `role "${role}" is not restricted`);
console.log("repo-guard-python: ok");
