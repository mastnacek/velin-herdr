// agent-no-spawn.sh (SPAI-084 spawn forms, SPAI-085 spai writes). The test feeds the hook a command as JSON and reads
// its decision, it never runs the command. node tools/guard-spawn.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const hook = join(root, "agent/bundled/roles/.claude/hooks/agent-no-spawn.sh");

const decision = (command, role = "coder", extra = {}) => {
  const r = spawnSync("bash", [hook], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
    env: { ...process.env, CC_ROLE: role, ...extra },
    encoding: "utf8",
  });
  const out = r.stdout.trim();
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecision : "allow";
};

const spawnDenied = [
  "claude -p hi", "claude", "claude.exe -p x", "/usr/bin/claude -p x", '"C:/Program Files/claude.cmd" -p x', "agy run", "codex exec x",
  "opencode run x", "copilot -p x", "hermes chat", "omp -p x", "pi -p hi", "pi --print x", "pi --model m x",
  "velin agent start coder", "velin agent send t x", "velin agent stop t", "velin agent end t",
  "{ claude -p x; }", "if true; then claude -p x; fi", "if claude -p x; then echo; fi", "for i in 1 2; do claude -p x; done",
  "while true; do claude -p x; done", "a; else claude -p", "! claude -p x", "x && ! claude -p x",
  "pwsh -c claude", 'pwsh -c "claude -p x"', "powershell -Command claude -p x", "pwsh -NoProfile -command 'codex x'",
  "pwsh -EncodedCommand AAAA", "powershell -enc AAAA", "pwsh -e AAAA", "pwsh -ec AAAA", "pwsh claude -p x",
  "cmd /c claude -p x", 'cmd.exe /c "claude -p x"', "cmd /d /s /c claude",
  "npx @anthropic-ai/claude-code -p x", "npx -y @anthropic-ai/claude-code@latest -p x", "bunx @anthropic-ai/claude-code",
  "pnpm dlx @anthropic-ai/claude-code -p x", "npx -p @anthropic-ai/claude-code claude -p x", "npx claude -p x",
  "npx @openai/codex x", "npx opencode-ai run", "npx @google/gemini-cli -p x", "npm exec @anthropic-ai/claude-code",
  "xargs claude -p", "xargs -n 1 claude -p", "xargs -I{} claude -p {}", "echo x | xargs -0 codex", "find . | xargs -P 4 pi -p",
  "env claude -p x", "env -u A claude -p x", "FOO=1 claude -p", "exec claude -p", "nohup claude -p &", "time claude -p x",
  "timeout 5 claude -p x", "timeout -s KILL 5 claude -p x", "nice -n 5 claude -p x", "sudo -u x claude -p x",
  "sh -c 'claude -p x'", 'bash -lc "claude -p x"', "bash -c 'bash -c \"claude -p\"'", "eval 'claude -p x'", "echo $(claude -p x)",
  'echo "$(claude -p x)"', "echo `claude -p x`", "c\\laude -p x", "'claude' -p x", "env -S 'claude -p x'",
  "node node_modules/@anthropic-ai/claude-code/cli.js -p x",
];
const spawnAllowed = [
  "cat notes.md", "rg claude", "rg 'claude -p' docs", "wc -l f", "ls", "grep -r codex .", "echo claude", "cat claude.md",
  "claude plugin list", "claude --help", "claude -v", "claude --version", "pi", "pi --help", "velin agent list", "velin agent read t",
  "velin agent wait t", "ls pi", "npx prettier --check f", "npx -y eslint .", "pnpm dlx cowsay x", "npm exec -- tsc", "xargs rg x",
  "xargs -n 1 echo", "find . -name '*.md' | xargs wc -l", "bash script.sh", "bash -n script.sh",
  "pwsh -File x.ps1", "pwsh -NoProfile -c ls",
  "cmd /c dir", "env FOO=1 node x.js", "timeout 5 ls", "if true; then echo; fi", "for i in 1 2; do echo $i; done", "{ ls; }",
  "git status", "node tools/check.mjs", "command -v claude", "which claude", "echo 'a; claude -p'",
];
const spaiDenied = [
  "spai add x", "spai set SPAI-1 --status done", "spai done SPAI-1", "spai log SPAI-1 text", "spai delete SPAI-1", "spai dep SPAI-1 SPAI-2",
  "spai edit SPAI-1", "spai reindex", "spai check --fix", "spai check --fix=all", "spai frobnicate", "spai --project D:/x add t",
  "spai.exe add x", "/usr/bin/spai add x", "echo hi | spai add x", "xargs spai done", "timeout 5 spai set SPAI-1", "sh -c 'spai add x'",
  'spai log SPAI-1 "show"', "env X=1 spai delete SPAI-1",
];
const spaiAllowed = [
  "spai show SPAI-1", "spai show SPAI-1 --project D:/x --json", "spai list", "spai list --status todo", "spai ready", "spai search foo",
  "spai similar x", "spai status", "spai where", "spai projects", "spai check", "spai --project D:/x show SPAI-1", "spai --help", "spai",
  "rg 'spai add' docs", "echo spai add", "cat spai.md",
];

let bad = 0;
const check = (list, want, role = "coder", extra = {}) => {
  for (const c of list) {
    const got = decision(c, role, extra);
    if (got !== want) {
      bad++;
      console.log(`FAIL ${role}: ${JSON.stringify(c)} -> ${got}, wanted ${want}`);
    }
  }
};
check(spawnDenied, "deny");
check(spawnAllowed, "allow");
check(spaiDenied, "deny");
check(spaiAllowed, "allow");
// Not limited: the orchestrator, a session without a role, and the NO_AGENT_GUARD switch.
check(["claude -p x", "spai add x"], "allow", "orchestrator");
check(["claude -p x", "spai add x"], "allow", "");
check(["claude -p x", "spai add x"], "allow", "coder", { NO_AGENT_GUARD: "1" });
assert.equal(bad, 0, `${bad} spawn guard cases wrong`);
console.log("guard-spawn: ok");
