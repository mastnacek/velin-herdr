// Automode of a project: the orchestrator works without waiting for the user's approvals.
// State: <VELIN_HOME>/projects/<key>/settings.json {"automode": true|false}; a worktree maps to its main checkout's key.
// Used by velin-agent: `automode on|off|status`, `hook automode` (UserPromptSubmit), and `hook approve` (isOn).

import { readFileSync, writeFileSync, mkdirSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve, dirname, basename } from "node:path";
import { mainCheckout, projectKey } from "./project-layer.mjs";

const root = (dir) => resolve(mainCheckout(resolve(dir || process.cwd())));

/** the settings file of the project that `dir` (a checkout or a worktree) belongs to */
export const file = (dir) =>
  join(process.env.VELIN_HOME || join(homedir(), ".velin"), "projects", projectKey("", root(dir)), "settings.json");

function read(dir) {
  try {
    const v = JSON.parse(readFileSync(file(dir), "utf8"));
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch { return {}; } // missing or unreadable = off
}

export const isOn = (dir) => read(dir).automode === true;

/** writes the switch, keeping the other keys; temp file + rename, so a reader never sees half a file */
export function set(dir, on) {
  const f = file(dir), tmp = `${f}.${process.pid}.tmp`;
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(tmp, `${JSON.stringify({ ...read(dir), automode: Boolean(on) }, null, 2)}\n`);
  renameSync(tmp, f);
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
  if (sub !== "status") set(project, sub === "on");
  const reply = { ok: true, project: root(project), automode: isOn(project), file: file(project) };
  if (json) return reply;
  process.stdout.write(`Automode ${reply.automode ? "zapnutý" : "vypnutý"} pro ${basename(reply.project)}\n`);
  process.exit(0);
}

/** `hook automode`: UserPromptSubmit; tells the orchestrator the state. Never fails the prompt: any error = nothing printed */
export function hook() {
  try {
    const dir = JSON.parse(readFileSync(0, "utf8"))?.cwd;
    if (typeof dir !== "string" || !dir) return;
    const name = basename(root(dir));
    process.stdout.write(JSON.stringify({ hookSpecificOutput: {
      hookEventName: "UserPromptSubmit", additionalContext: isOn(dir) ? ON(name) : `Automode off for ${name}.`,
    } }));
  } catch {}
}

/** the UserPromptSubmit entry for the settings of an orchestrator; `me` = path of velin-agent.mjs */
export const promptHooks = (me) => [{ hooks: [{ type: "command", command: `node "${me}" hook automode` }] }];
