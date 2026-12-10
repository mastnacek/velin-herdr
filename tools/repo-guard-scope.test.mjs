// repo-guard scope fixes (SPAI-116), hook run as a child process: node tools/repo-guard-scope.test.mjs
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");
const guard = `${root}/.claude/hooks/repo-guard.mjs`;
const wt = `${root}/.claude/worktrees/t`;

// Returns the deny reason, or "" when allowed. The project dir is the worktree unless the role is the orchestrator.
function run(check, tool_name, tool_input, role = "") {
  const dir = role === "" ? root : wt;
  const env = { ...process.env, CLAUDE_PROJECT_DIR: dir, CC_ROLE: role };
  const r = spawnSync("node", [guard, check], { input: JSON.stringify({ tool_name, tool_input, cwd: dir }), encoding: "utf8", env });
  assert.equal(r.status, 0, `${check} exit ${r.status}: ${r.stderr}`);
  const out = r.stdout.trim();
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecisionReason : "";
}
const bash = (check, command, role) => run(check, "Bash", { command }, role);

// 1. gate-files: a worktree session stays inside its worktree
for (const role of ["coder", "tester"]) {
  for (const p of ["tools/check.sh", "docs/spai/x.md", "mods/x.js", ".claude/worktrees/other/mods/x.js"]) {
    for (const [tool, key] of [["Edit", "file_path"], ["Write", "file_path"], ["NotebookEdit", "notebook_path"]]) {
      assert.match(run("gate-files", tool, { [key]: `${root}/${p}` }, role), /outside your worktree/, `${role} ${tool} ${p}`);
    }
  }
}
for (const p of [`${wt}/mods/x.js`, "mods/x.js", `${wt}/.claude/tmp/x.txt`, "C:/Users/u/AppData/Local/Temp/x.txt"]) {
  assert.equal(run("gate-files", "Edit", { file_path: p }, "coder"), "", `allow ${p}`);
}

// 2. no-code-edit ignores letter case (orchestrator)
assert.match(run("no-code-edit", "Write", { file_path: `${root}/MODS/X.JS` }), /coder/, "MODS/X.JS");

// 3. one-line scans only the velin-agent command
assert.equal(bash("one-line", 'velin-agent agent send x "hi" && git commit -m "a\nb"'), "", "later quoted newline");
assert.match(bash("one-line", 'velin-agent agent send x "a\nb" && ls'), /one line/, "own quoted newline");

assert.match(bash("one-line", 'velin-agent agent send a "hi" && velin-agent agent send b "x\ny"'), /one line/, "second send");

// 4. no-cd-worktree: switch forms
for (const c of ["Set-Location -Path:D:/r/.claude/worktrees/x", "Set-Location -LiteralPath -PassThru D:/r/.claude/worktrees/x"]) {
  assert.match(bash("no-cd-worktree", c), /git -C/, `deny: ${c}`);
}
// 5. no-shell-edit: absolute paths in main are not outside
for (const c of [`echo x > ${root}/mods/x.js`, `node -e "require('fs').writeFileSync('${root}/tools/check.sh','x')"`]) {
  assert.match(bash("no-shell-edit", c, "coder"), /no-shell-edit/, `deny: ${c}`);
}
const gitBash = root.replace(/^([A-Za-z]):/, (_, d) => `/${d.toLowerCase()}`);
for (const c of [`echo x > ${gitBash}/tools/check.sh`, `echo x > //?/${root}/mods/x.js`, `echo x > /cygdrive${gitBash}/mods/x.js`]) {
  assert.match(bash("no-shell-edit", c, "coder"), /no-shell-edit/, `deny: ${c}`);
}
assert.equal(bash("no-shell-edit", "echo x > /c/Users/u/AppData/Local/Temp/x.txt", "coder"), "", "git bash temp path allowed");
assert.equal(bash("no-shell-edit", "echo x > C:/Users/u/AppData/Local/Temp/x.txt", "coder"), "", "temp path allowed");
console.log("repo-guard-scope: ok");
