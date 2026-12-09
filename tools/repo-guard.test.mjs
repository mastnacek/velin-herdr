// .claude/hooks/repo-guard.mjs run as a child process, one allow and one deny case per rule: node tools/repo-guard.test.mjs
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync, rmSync } from "node:fs";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1").replace(/\/$/, "");
const guard = `${root}/.claude/hooks/repo-guard.mjs`;

// Returns the deny reason, or "" when the call is allowed. role "" = orchestrator or plain user session.
function run(check, tool_name, tool_input, role = "") {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: root, CC_ROLE: role };
  const r = spawnSync("node", [guard, check], { input: JSON.stringify({ tool_name, tool_input, cwd: root }), encoding: "utf8", env });
  assert.equal(r.status, 0, `${check} exit ${r.status}: ${r.stderr}`);
  const out = r.stdout.trim();
  if (!out) return "";
  const o = JSON.parse(out).hookSpecificOutput;
  assert.equal(o.permissionDecision, "deny");
  return o.permissionDecisionReason;
}
const bash = (check, command, role) => run(check, "Bash", { command }, role);
const edit = (check, file_path, role, tool = "Edit") => run(check, tool, { file_path }, role);

// 1. one-line
const msg = 'velin-agent agent start x --role coder --message "Read SPAI-1\nand go"';
assert.match(bash("one-line", msg), /one line/);
assert.match(bash("one-line", msg, "coder"), /one line/, "every role");
assert.match(bash("one-line", "velin-agent agent send x 'a\nb'"), /one line/);
assert.match(run("one-line", "PowerShell", { command: msg }), /one line/, "PowerShell tool");
assert.equal(bash("one-line", 'velin-agent agent start x --role coder --message "Read SPAI-1 and go"'), "");
assert.equal(bash("one-line", 'velin-agent agent send x "hi"\nvelin-agent agent read x'), "", "newline between commands");
assert.equal(bash("one-line", "git commit -m 'a\nb'"), "", "other commands may be multi-line");

// 2. no-code-edit
for (const p of ["mods/velin-side/main.js", "shared/theme.js", "agent/hc.mjs", "tools/check.sh", "layouts/velin.json", "claude/hook.js",
  ".githooks/pre-commit", ".claude/hooks/repo-guard.mjs"]) {
  assert.match(edit("no-code-edit", `${root}/${p}`), /coder/, `deny ${p}`);
}
assert.match(edit("no-code-edit", "mods/x.js"), /coder/, "relative path");
assert.match(edit("no-code-edit", `${root}/.claude/worktrees/t/mods/a.js`), /coder/, "a worktree of the repo");
assert.match(edit("no-code-edit", `${root}\\mods\\a.js`, "orchestrator", "Write"), /coder/, "backslashes, orchestrator role");
assert.match(run("no-code-edit", "NotebookEdit", { notebook_path: `${root}/tools/a.ipynb` }), /coder/);
for (const p of ["CLAUDE.md", "AGENTS.md", "README.md", "docs/herdr-orchestrace.md", "docs/spai/x.md", ".claude/settings.json"]) {
  assert.equal(edit("no-code-edit", `${root}/${p}`), "", `allow ${p}`);
}
assert.equal(edit("no-code-edit", `${root}/mods/a.js`, "coder"), "", "coder may edit code");
assert.equal(edit("no-code-edit", `${root}/mods/a.js`, "tester"), "");

// 3. spai-files (every role)
assert.match(edit("spai-files", `${root}/docs/spai/2026-x.md`), /spai/);
assert.match(edit("spai-files", `${root}/docs/spai/2026-x.md`, "coder", "MultiEdit"), /spai/);
assert.equal(edit("spai-files", `${root}/docs/herdr/AGENTS.md`), "");
assert.match(edit("spai-files", `${root}/Docs/SPAI/x.md`), /spai/, "letter case is ignored (Windows)");

// 4. generated-themes (every role)
assert.match(edit("generated-themes", `${root}/themes/velin-light.json`), /themes\.mjs/);
assert.match(edit("generated-themes", `${root}/themes/velin-dark.json`, "coder"), /themes\.mjs/);
assert.match(edit("generated-themes", `${root}/Themes/Velin-dark.json`), /themes\.mjs/, "letter case is ignored (Windows)");
assert.equal(edit("generated-themes", `${root}/themes/other.json`), "");
assert.equal(edit("generated-themes", `${root}/tools/themes.mjs`), "");

// 5. no-cd-worktree (orchestrator only)
for (const c of ["cd D:/x/.claude/worktrees/t", "cd .claude\\worktrees\\t && ls", 'cd "D:/x/.claude/worktrees/t"',
  "ls; pushd .claude/worktrees/t", "Set-Location D:\\x\\.claude\\worktrees\\t", "sl .claude\\worktrees\\t",
  "Set-Location -Path D:\\x\\.claude\\worktrees\\t", 'Set-Location -LiteralPath "D:\\x\\.claude\\worktrees\\t"',
  "cd -Path .claude/worktrees/t; git status", "Push-Location .claude\\worktrees\\t", "pushd -LiteralPath '.claude\\worktrees\\t'"]) {
  assert.match(bash("no-cd-worktree", c), /git -C/, `deny: ${c}`);
}
assert.match(run("no-cd-worktree", "PowerShell", { command: "Set-Location -Path .claude\\worktrees\\t" }), /git -C/);
assert.equal(bash("no-cd-worktree", "cd .claude/worktrees/t", "coder"), "", "coder may cd into its worktree");
assert.equal(bash("no-cd-worktree", "Set-Location -Path D:\\x\\mods; ls .claude\\worktrees"), "");
assert.equal(bash("no-cd-worktree", "git -C D:/x/.claude/worktrees/t status"), "");
assert.equal(bash("no-cd-worktree", "cd D:/x/mods && ls .claude/worktrees"), "");
assert.equal(bash("no-cd-worktree", "ls .claude/worktrees"), "");

// 6. gate-files (coder and tester only)
const gate = (p, role, tool) => edit("gate-files", `${root}/${p}`, role, tool);
// the orchestrator's real list must not influence the cases: set it aside and put it back afterwards
const allowFile = `${root}/.claude/allow-gate`;
const realAllow = existsSync(allowFile) ? readFileSync(allowFile) : null;
rmSync(allowFile, { force: true });
try {
for (const p of ["tools/check.sh", "tools/arch.test.mjs", "tools/repo-guard.test.mjs", ".githooks/pre-commit", ".claude/allow-gate",
  ".claude/hooks/repo-guard.mjs"]) {
  assert.match(gate(p, "coder"), /gate file: ask the orchestrator to list it in \.claude\/allow-gate/, `deny coder ${p}`);
}
for (const p of ["Tools/check.sh", "TOOLS/arch.test.mjs", ".Claude/settings.json", ".GITHOOKS/pre-commit"]) {
  assert.match(gate(p, "coder"), /gate file/, `deny coder ${p}, letter case is ignored (Windows)`);
}
assert.match(gate(".Claude/Worktrees/x/tools/check.sh", "coder"), /gate file/, "worktree prefix in other letter case");
assert.match(gate(".claude/settings.json", "tester", "Write"), new RegExp(".claude/settings.json"), "tester, path named");
assert.match(gate("tools/check.sh", "coder", "MultiEdit"), /gate file/);
assert.match(run("gate-files", "NotebookEdit", { notebook_path: `${root}/.claude/x.ipynb` }, "coder"), /gate file/);
for (const p of ["tools/x-new.test.mjs", "tools/arch-exceptions.txt", ".claude/tmp/a.txt", "mods/a.js", ".claude/worktrees/t/a.txt"]) {
  assert.equal(gate(p, "coder"), "", `allow coder ${p}`);
}
for (const role of ["", "orchestrator", "reviewer", "advisor"]) {
  assert.equal(gate("tools/check.sh", role), "", `no gate-files for ${role || "plain"}`);
}
writeFileSync(allowFile, "# listed by the orchestrator\ntools/check.sh\n.claude/hooks/repo-guard.mjs\n.claude/allow-gate\n");
assert.equal(gate("tools/check.sh", "coder"), "", "listed path");
assert.equal(gate(".claude/hooks/repo-guard.mjs", "tester"), "", "listed path, tester");
assert.equal(gate("Tools/check.sh", "coder"), "", "listed path, edit in other letter case");
assert.match(gate(".Claude/Allow-Gate", "coder"), /gate file/, "the list stays gated in any letter case");
assert.match(gate("tools/arch.test.mjs", "coder"), /gate file/, "unlisted path still denied");
assert.match(gate(".claude/allow-gate", "coder"), /gate file/, "the list itself stays gated, even when listed");
} finally {
  if (realAllow) writeFileSync(allowFile, realAllow);
  else rmSync(allowFile, { force: true });
}

// 7. no-shell-edit (coder and tester only)
const shell = (c, role = "coder", tool = "Bash") => run("no-shell-edit", tool, { command: c }, role);
for (const c of ["sed -i s/a/b/ mods/x.js", "sed -i.bak s/a/b/ mods/x.js", "sed --in-place s/a/b/ mods/x.js",
  "perl -pi -e s/a/b/ mods/x.js", "sed -ni s/a/b/p mods/x.js", "echo x > mods/x.js", "echo x >> tools/check.sh", "echo x>mods/x.js",
  "cat a | tee mods/x.js", "tee -a mods/x.js",
  "echo x > $OUT", "echo x &> mods/x.js", `echo x > ${root}/mods/x.js`, "echo x > .claude/tmpx/a.txt",
  `node -e "require('fs').writeFileSync('mods/x.js','x')"`, `python -c "open('mods/x.js','w').write('x')"`,
  "node -p \"require('fs').appendFileSync('a','x')\"", "echo tools/check.sh >> .claude/allow-gate", "cp f .claude/allow-gate",
  "cat .claude/Allow-Gate", 'echo x > "mods/x.js"', "echo x | tee 'mods/x.js'", "cat > mods/x.js <<'EOF'\nsed -i\nEOF"]) {
  assert.match(shell(c), /no-shell-edit.*Edit\/Write.*\.claude\/tmp/, `deny coder: ${c}`);
}
for (const c of ["Set-Content mods/x.js x", "Add-Content -Path mods/x.js -Value x", '"x" | Out-File mods/x.js',
  "Set-Content -LiteralPath mods/x.js -Value x", "x | Out-File -FilePath tools/check.sh", "x | Set-Content -Path $f"]) {
  assert.match(shell(c, "coder", "PowerShell"), /no-shell-edit/, `deny PowerShell: ${c}`);
}
assert.match(shell("echo x > mods/x.js", "tester"), /no-shell-edit/, "tester");
assert.match(shell("sed -i s/a/b/ mods/x.js", "tester", "PowerShell"), /no-shell-edit/, "tester, PowerShell");
for (const c of ["bash tools/check.sh > .claude/tmp/gate.txt 2>&1", "node tools/x.test.mjs 2>/dev/null",
  "echo hi >&2", "ls > /dev/null", "dir > NUL", "x | Out-Null",
  "grep -n foo mods/a.js > C:/Users/u/AppData/Local/Temp/out.txt", "ls > C:\\Users\\u\\out.txt", "echo x > /tmp/out.txt",
  "echo x > .claude\\tmp\\a.txt", "sed -n 1,20p mods/a.js", "node tools/robot.mjs", "node tools/avatars/eye.mjs", "perl -Mstrict -e 1",
  "node -e \"console.log(1)\"", "python -c \"print(1)\"", "node -p \"[1].map(x => x)\"",
  "git log --format=%H", "rg 'List<String>' src", "grep -n 'a > b' mods/x.js", 'node -p "[1,2].filter(x => x >= 1)"',
  `python -c "print(open('agent/roles.json').read())"`, "git log --grep='perl -i'", 'echo x > ""', "cat <<EOF\na > b\nEOF"]) {
  assert.equal(shell(c), "", `allow coder: ${c}`);
}
assert.equal(shell("x | Set-Content -Path .claude/tmp/a.txt", "coder", "PowerShell"), "", "PowerShell, tmp");
assert.equal(shell("x > $null", "coder", "PowerShell"), "", "$null");
for (const role of ["", "orchestrator", "reviewer"]) {
  assert.equal(shell("echo x > mods/x.js", role), "", `no no-shell-edit for ${role || "plain"}`);
  assert.equal(shell("echo tools/check.sh >> .claude/allow-gate", role), "", `allow-gate named by ${role || "plain"}`);
}

console.log("repo-guard tests ok");
