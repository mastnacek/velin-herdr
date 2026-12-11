// Automode of a project: the orchestrator works without waiting for the user's approvals.
// State: <VELIN_HOME>/projects/<key>/settings.json {"automode": true|false}; a worktree maps to its main checkout's key.
// Used by velin-agent: `automode on|off|status`, `hook automode` (UserPromptSubmit), and `hook approve` (isOn).

import { readFileSync, writeFileSync, mkdirSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve, dirname, basename } from "node:path";
import { mainCheckout, projectKey } from "./project-layer.mjs";
import { focusTerminal } from "./watch-lib.mjs";

const root = (dir) => resolve(mainCheckout(resolve(dir || process.cwd())));

// The helpers ending in `At` take the project root (one git call per command); the exports take any folder of the project.
const fileAt = (r) => join(process.env.VELIN_HOME || join(homedir(), ".velin"), "projects", projectKey("", r), "settings.json");

function readAt(r) {
  try {
    const v = JSON.parse(readFileSync(fileAt(r), "utf8"));
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch { return {}; } // missing or unreadable = off
}

/** writes the switch, keeping the other keys; temp file + rename, so a reader never sees half a file */
function setAt(r, on) {
  const f = fileAt(r), tmp = `${f}.${process.pid}.tmp`;
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(tmp, `${JSON.stringify({ ...readAt(r), automode: Boolean(on) }, null, 2)}\n`);
  renameSync(tmp, f);
}

/** the settings file of the project that `dir` (a checkout or a worktree) belongs to */
export const file = (dir) => fileAt(root(dir));
export const isOn = (dir) => readAt(root(dir)).automode === true;
export const set = (dir, on) => setAt(root(dir), on);

// a line that names the velin program, `automode` and a bare on|off, in any order (so also a line it cannot read)
const SWITCH = (c) => /(?<![\w-])velin(?:-agent)?(?![\w-])/i.test(c) && /\bautomode\b/i.test(c) && /(?<![\w-])(?:on|off)(?![\w-])/i.test(c);

/**
 * The approve hook's first step. Switching automode is the person's decision: it answers "ask" (and returns true).
 * With automode on for the project it returns true too (starts and sends go on unasked). false = go on judging.
 */
export function early(call) {
  const r = root(call?.cwd), command = String(call?.tool_input?.command ?? "");
  if (SWITCH(command)) {
    focusTerminal(process.env.HC_TERMINAL_ID);
    process.stdout.write(JSON.stringify({ hookSpecificOutput: {
      hookEventName: "PreToolUse", permissionDecision: "ask",
      permissionDecisionReason: `Zapnout/Vypnout automode projektu ${basename(r)}: rozhoduje člověk`,
    } }));
    return true;
  }
  return readAt(r).automode === true;
}

const ON = (p) => `AUTOMODE ON for ${p}: do not wait for the user's approval of briefs, agent starts or sends; decide product questions `
  + "yourself (recommended option) and log each decision in SPAI; still stop for --force, deleting SPAI records, "
  + "removing a worktree that still has files, and approvals of agents' own tool calls.";

/** `velin-agent automode on|off|status [--project <dir>] [--json]`: the JSON reply, or (no --json) a Czech line and exit */
export function cli(args) {
  const take = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args.splice(i, i + 1 < args.length ? 2 : 1)[1]; };
  const project = take("--project"), json = args.includes("--json"), sub = args.find((a) => !a.startsWith("--"));
  if (!/^(on|off|status)$/.test(sub ?? "")) {
    throw Object.assign(new Error("automode on|off|status [--project <dir>] [--json]"), { code: "bad_args" });
  }
  const r = root(project);
  if (sub !== "status") setAt(r, sub === "on");
  const reply = { ok: true, project: r, automode: readAt(r).automode === true, file: fileAt(r) };
  if (json) return reply;
  process.stdout.write(`Automode ${reply.automode ? "zapnutý" : "vypnutý"} pro ${basename(reply.project)}\n`);
  process.exit(0);
}

/** `hook automode`: UserPromptSubmit; tells the orchestrator the state. Never fails the prompt: any error = nothing printed */
export function hook() {
  try {
    const dir = JSON.parse(readFileSync(0, "utf8"))?.cwd;
    if (typeof dir !== "string" || !dir) return;
    const r = root(dir), name = basename(r);
    process.stdout.write(JSON.stringify({ hookSpecificOutput: {
      hookEventName: "UserPromptSubmit", additionalContext: readAt(r).automode === true ? ON(name) : `Automode off for ${name}.`,
    } }));
  } catch {}
}

/** the UserPromptSubmit entry for the settings of an orchestrator; `me` = path of velin-agent.mjs */
export const promptHooks = (me) => [{ hooks: [{ type: "command", command: `node "${me}" hook automode` }] }];
