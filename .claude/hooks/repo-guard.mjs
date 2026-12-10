// PreToolUse hook of the repo: node repo-guard.mjs <check>. Reads the hook JSON from stdin and denies with a reason
// (JSON deny output, exit 0, like agent/bundled/roles/.claude/hooks/*.sh). No output = allowed.
// CC_ROLE is the role of the agent; empty or "orchestrator" = the orchestrator or a plain user session.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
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
  return rel.replace(/^\.claude\/worktrees\/[^/]+\//i, "");
}

// True when root is a worktree (<main>/.claude/worktrees/<name>) and file is inside <main> but not inside that worktree.
function outsideWorktree(file, root, cwd) {
  const norm = (p) => path.resolve(cwd || root, p).replaceAll("\\", "/").toLowerCase().replace(/\/$/, "");
  const wt = norm(root);
  const main = /^(.*)\/\.claude\/worktrees\/[^/]+$/.exec(wt)?.[1];
  if (!file || main === undefined) return false;
  const abs = norm(file);
  const inside = (dir) => abs === dir || abs.startsWith(dir + "/");
  return inside(main) && !inside(wt);
}

// shortcut: a quote scanner, not a shell parser; escapes inside quotes and here-docs are not understood.
// Scans one command only: stops at the first unquoted ; & | or newline.
function newlineInQuotes(text) {
  let quote = "";
  for (const ch of text) {
    if (quote) {
      if (ch === quote) quote = "";
      else if (ch === "\n") return true;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (";&|\n".includes(ch)) return false;
  }
  return false;
}

const checks = {
  "one-line"(input) {
    const cmd = input.command ?? "";
    if ([...cmd.matchAll(/velin-agent\S*\s+agent\s+(start|send)\b/g)].some((m) => newlineInQuotes(cmd.slice(m.index)))) {
      deny("Keep the --message or send text on one line: velin-agent.cmd cuts it at the first newline.");
    }
  },
  // The orchestrator may make small Edits (at most 5 lines each side) of code on main; never in a worktree or in gate/guard files.
  "no-code-edit"(input, cwd, tool) {
    if (!orchestrator) return;
    const rel = relative(input, cwd).toLowerCase();
    if (!/^(mods|shared|agent|tools|layouts|claude|\.githooks|\.claude\/hooks)\//.test(rel)) return;
    const small = (e) => typeof e?.old_string === "string" && typeof e?.new_string === "string" &&
      e.old_string.split("\n").length <= 5 && e.new_string.split("\n").length <= 5;
    const edits = tool === "Edit" ? [input] : tool === "MultiEdit" && Array.isArray(input.edits) && input.edits.length ? input.edits : null;
    const low = rel.toLowerCase();
    const guarded = low === "tools/check.sh" || low === "tools/arch-exceptions.txt" || /^tools\/[^/]*\.test\.mjs$/.test(low) ||
      low.startsWith(".githooks/") || /(^|\/)\.claude\/hooks\//.test(low) ||
      /\.claude[\\/]+worktrees[\\/]/i.test(input.file_path ?? "");
    if (edits?.every(small) && !guarded) return;
    deny(`Do not edit code yourself (${rel}). Small edits only (at most 5 lines, no worktree, no gate or guard file): ` +
      "give this change to a coder (CLAUDE.md, Orchestrace).");
  },
  "spai-files"(input, cwd) {
    if (relative(input, cwd).toLowerCase().startsWith("docs/spai/")) deny("Do not edit docs/spai by hand: use the spai CLI.");
  },
  "generated-themes"(input, cwd) {
    if (/^themes\/velin-[^/]*\.json$/.test(relative(input, cwd).toLowerCase())) {
      deny("themes/velin-*.json is generated: change tools/palette.mjs or tools/themes.mjs and run node tools/themes.mjs.");
    }
  },
  // Coder and tester may not edit the files that judge their own branch, unless the orchestrator lists the path in
  // .claude/allow-gate (one repo-relative path per line, # comments). A guard against mistakes, not a security boundary.
  "gate-files"(input, cwd) {
    if (role !== "coder" && role !== "tester") return;
    const root = process.env.CLAUDE_PROJECT_DIR || cwd || process.cwd();
    if (outsideWorktree(input.file_path ?? input.notebook_path, root, cwd)) deny(`outside your worktree: edit only files of ${root}`);
    const rel = relative(input, cwd);
    if (!rel) return;
    const low = rel.toLowerCase(); // the Windows filesystem ignores letter case
    let gated = low === "tools/check.sh" || low === "tools/arch.test.mjs" || low.startsWith(".githooks/") ||
      (low.startsWith(".claude/") && !low.startsWith(".claude/tmp/") && !low.startsWith(".claude/worktrees/"));
    if (!gated && /^tools\/[^/]*\.test\.mjs$/.test(low)) {
      // shortcut: a test file counts as existing when main has it; without git or main every test file is gated.
      const ls = spawnSync("git", ["-C", root, "ls-tree", "--name-only", "main", "tools/"], { encoding: "utf8" });
      gated = ls.status !== 0 || ls.stdout.split(/\r?\n/).some((f) => f.toLowerCase() === low);
    }
    if (!gated) return;
    let allowed = [];
    try {
      allowed = readFileSync(path.join(root, ".claude", "allow-gate"), "utf8").split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim().toLowerCase());
    } catch { /* no list: nothing allowed */ }
    if (low !== ".claude/allow-gate" && allowed.includes(low)) return;
    deny(`${rel} is a gate file: ask the orchestrator to list it in .claude/allow-gate`);
  },
  "no-cd-worktree"(input) {
    if (!orchestrator) return;
    if (/(?:^|[;&|(\s])(?:cd|chdir|pushd|push-location|set-location|sl)\s+(?:-\w+(?::\S+)?\s+)*["']?[^;&|\n]*\.claude[\\/]+worktrees/i.test(input.command ?? "")) {
      deny("Do not cd into a worktree: use git -C <worktree> and absolute paths.");
    }
  },
  // Coder and tester may not edit repo files or .claude/allow-gate through the shell (that skips gate-files and the others).
  // shortcut: text matching, not a shell parser; a ">" inside a quoted string counts as a redirect, node -e / python -c
  // with a write is allowed only when the first argument of every write call is one quoted literal in .claude/tmp or outside
  // the repo (variables, expressions, templates are denied). Upgrade only if it blocks real work.
  "no-shell-edit"(input, cwd) {
    if (role !== "coder" && role !== "tester") return;
    const cmd = input.command ?? "";
    const root = process.env.CLAUDE_PROJECT_DIR || cwd || process.cwd();
    const outside = (target) => {
      // Win32 device prefix (//?/D:/x) and Git Bash / Cygwin drives (/d/x, /cygdrive/d/x) become D:/x
      const t = target.replace(/^["']|["']$/g, "").replaceAll("\\", "/").replace(/^\/\/[?.]\//, "")
        .replace(/^\/(?:cygdrive\/)?([a-z])(?=\/)/i, "$1:");
      if (!t.trim() || /^(\/dev\/null|nul|\$null|&\d+)$/i.test(t)) return true;
      if (/[$%]/.test(t)) return t.includes(".claude/tmp/") && !t.includes("..");
      // normalized first, so ".." cannot climb out of .claude/tmp; a relative path is only judged by its own form
      // (the real cwd of the command is unknown, e.g. after cd)
      if (!/^([A-Za-z]:)?\//.test(t)) return path.posix.normalize(t).startsWith(".claude/tmp/");
      if (outsideWorktree(t, root, cwd)) return false;
      const abs = path.resolve(t);
      if (abs.replaceAll("\\", "/").includes("/.claude/tmp/")) return true;
      const rel = path.relative(path.resolve(root), abs);
      return rel.startsWith("..") || path.isAbsolute(rel);
    };
    // scan = cmd without here-doc bodies and quoted contents (a ">" or "sed -i" inside a string is data), except a quoted
    // target right after a write operator
    const bare = cmd.replace(/(<<-?\s*(['"]?)(\w+)\2[^\n]*\n)[\s\S]*?(\n\s*\3\b)/g, "$1$4");
    let scan = "";
    let keep = false;
    for (let i = 0, quote = ""; i < bare.length; i++) {
      const ch = bare[i];
      if (quote) {
        scan += ch === quote || ch === "\n" || keep ? ch : " ";
        if (ch === quote) quote = "";
      } else {
        if (ch === '"' || ch === "'") {
          quote = ch;
          keep = /(?:>|\btee(?:\s+-\S+)*|\b(?:set-content|add-content|out-file)(?:\s+-\w+)?)\s*$/i.test(scan);
        }
        scan += ch;
      }
    }
    const targets = [];
    for (const m of scan.matchAll(/(?<![=\-<>])>>?\s*("[^"]*"|'[^']*'|[^\s;&|)]+)/g)) targets.push(m[1]);
    for (const m of scan.matchAll(/\btee((?:\s+[^\s;&|)]+)+)/gi)) targets.push(...m[1].trim().split(/\s+/).filter((t) => !t.startsWith("-")));
    for (const m of scan.matchAll(/\b(?:set-content|add-content|out-file)((?:\s+[^\s;&|)]+)*)/gi)) {
      const t = m[1].trim().split(/\s+/);
      const named = t.findIndex((x) => /^-(path|literalpath|filepath)$/i.test(x));
      const target = named >= 0 ? t[named + 1] : t.find((x) => !x.startsWith("-"));
      if (target) targets.push(target);
    }
    // inline code that writes is fine when the first argument of every write call is one quoted literal that passes outside()
    const code = /\s(?:-e|--eval|-p|--print|-c)\s+(["'])([\s\S]*)\1/.exec(cmd)?.[2] || cmd;
    // "(" + one quoted literal + "," or ")" right at position `at`; true when that literal is a safe target
    const literalArg = (at) => {
      const re = /\s*\(\s*(["'])((?:(?!\1)[^\n])*)\1\s*[,)]/y;
      re.lastIndex = at;
      const m = re.exec(code);
      return !!m && outside(m[2]);
    };
    const nodeWrites = [...code.matchAll(/\b(?:writeFileSync|writeFile|appendFileSync|appendFile|createWriteStream|writeSync)\b/g)];
    const pyWrites = [...code.matchAll(/\bopen(?=\([^)]*,\s*['"][wa])|\bwrite_(?:text|bytes)\b/g)];
    // pathlib: only Path('literal').write_text(...) is understood
    const pathLiteral = (at) => {
      const m = /Path\(\s*(["'])((?:(?!\1)[^\n])*)\1\s*\)\.$/.exec(code.slice(0, at));
      return !!m && outside(m[2]);
    };
    const inline = /\bnode(?:js)?(?:\s+-\S+)*\s+(?:-e|--eval|-p|--print)\b/.test(cmd) &&
        !nodeWrites.every((w) => literalArg(w.index + w[0].length)) ||
      /\bpython3?\s+-c\b/.test(cmd) &&
        !pyWrites.every((w) => w[0] === "open" ? literalArg(w.index + 4) : pathLiteral(w.index));
    if (/allow-gate/i.test(cmd) || /\b(?:sed|perl)\b[^;&|\n]*\s(?:-[a-z]*i[a-z]*|--in-place)(?![\w-])/.test(scan) ||
      inline || targets.some((t) => !outside(t))) {
      deny("no-shell-edit: do not edit repo files or .claude/allow-gate through the shell; edit with the Edit/Write tools, put outputs in .claude/tmp.");
    }
  },
  // Coder and tester: python without a script reads its program from stdin and hangs the agent (a heredoc sent through PowerShell).
  // shortcut: text matching; here-doc bodies are dropped, "< file" counts as fed, "&" and "2>&1" split a segment. Upgrade if it blocks real work.
  "no-stdin-python"(input) {
    if (role !== "coder" && role !== "tester") return;
    const cmd = (input.command ?? "").replace(/(<<-?\s*(['"]?)(\w+)\2[^\n]*\n)[\s\S]*?(\n\s*\3\b)/g, "$1$4");
    const parts = cmd.split(/(\|\||&&|[;&|\n])/);
    for (let i = 0; i < parts.length; i += 2) {
      const piped = i > 0 && parts[i - 1] === "|";
      const [prog = "", first] = parts[i].trim().split(/\s+/);
      if (piped || !/^(?:.*[\\/])?(?:python[\d.]*|py)(?:\.exe)?["']?$/i.test(prog) || /(?<!<)<(?!<)/.test(parts[i])) continue;
      if (first === undefined || first === "-") {
        deny("no-stdin-python: python waiting on stdin hangs the agent; write the script to .claude/tmp/<name>.py and run python on that file.");
      }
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
checks[check](event.tool_input ?? {}, event.cwd, event.tool_name);
