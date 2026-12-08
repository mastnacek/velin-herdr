// PreToolUse hook of the repo: node repo-guard.mjs <check>. Reads the hook JSON from stdin and denies with a reason
// (JSON deny output, exit 0, like agent/bundled/roles/.claude/hooks/*.sh). No output = allowed.
// CC_ROLE is the role of the agent; empty or "orchestrator" = the orchestrator or a plain user session.
import { readFileSync } from "node:fs";
import path from "node:path";

const check = process.argv[2];
const role = process.env.CC_ROLE ?? "";
const orchestrator = role === "" || role === "orchestrator";

function deny(reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason },
  }) + "\n");
  process.exit(0);
}

// Path of the written file relative to the repo (or worktree) root, with / separators; "" when outside or unknown.
function relative(input, cwd) {
  const file = input.file_path ?? input.notebook_path;
  if (!file) return "";
  const root = process.env.CLAUDE_PROJECT_DIR || cwd || process.cwd();
  const rel = path.relative(path.resolve(root), path.resolve(cwd || root, file)).replaceAll("\\", "/");
  if (rel.startsWith("..") || path.isAbsolute(rel)) return "";
  // a worktree of this repo (.claude/worktrees/<name>/...) counts as the repo itself
  return rel.replace(/^\.claude\/worktrees\/[^/]+\//, "");
}

// shortcut: a quote scanner, not a shell parser; escapes inside quotes and here-docs are not understood.
function newlineInQuotes(text) {
  let quote = "";
  for (const ch of text) {
    if (quote) {
      if (ch === quote) quote = "";
      else if (ch === "\n") return true;
    } else if (ch === '"' || ch === "'") quote = ch;
  }
  return false;
}

const checks = {
  "one-line"(input) {
    const m = /velin-agent\S*\s+agent\s+(start|send)\b/.exec(input.command ?? "");
    if (m && newlineInQuotes(input.command.slice(m.index))) {
      deny("Keep the --message or send text on one line: velin-agent.cmd cuts it at the first newline.");
    }
  },
  "no-code-edit"(input, cwd) {
    if (!orchestrator) return;
    const rel = relative(input, cwd);
    if (/^(mods|shared|agent|tools|layouts|claude|\.githooks|\.claude\/hooks)\//.test(rel)) {
      deny(`Do not edit code yourself (${rel}): every code change goes to a coder (CLAUDE.md, Orchestrace).`);
    }
  },
  "spai-files"(input, cwd) {
    if (relative(input, cwd).startsWith("docs/spai/")) deny("Do not edit docs/spai by hand: use the spai CLI.");
  },
  "generated-themes"(input, cwd) {
    if (/^themes\/velin-[^/]*\.json$/.test(relative(input, cwd))) {
      deny("themes/velin-*.json is generated: change tools/palette.mjs or tools/themes.mjs and run node tools/themes.mjs.");
    }
  },
  "no-cd-worktree"(input) {
    if (!orchestrator) return;
    if (/(?:^|[;&|(\s])(?:cd|chdir|pushd|push-location|set-location|sl)\s+(?:-\w+\s+)?["']?[^;&|\n]*\.claude[\\/]+worktrees/i.test(input.command ?? "")) {
      deny("Do not cd into a worktree: use git -C <worktree> and absolute paths.");
    }
  },
};

if (!checks[check]) {
  process.stderr.write(`repo-guard: unknown check "${check}"\n`);
  process.exit(1);
}
let event = {};
try {
  event = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0); // unreadable input: never block the session
}
checks[check](event.tool_input ?? {}, event.cwd);
