#!/usr/bin/env node
// velin-agent: Velín's agent roles and `velin agent ...` for Herdr (Node, no dependencies).
//
// The roles are Velín's own layers, the same files Velín reads, so an edit counts in both apps:
//   bundled  roles.json (+ roles/prompts, roles/.claude/hooks, roles/scripts) of the Velín repo when velinRepo is set,
//            else the copy in agent/bundled (installed beside this file)
//   repo     <orchestrationRepo>/.velin/roles.json (when the bundled or user file names one)
//   user     ~/.velin/roles.json, prompt copies ~/.velin/roles/prompts/<role>.md (user > repo > bundled)
//   project  ~/.velin/projects/<key>/roles.json of the main checkout (project-layer.mjs), wins over all
// velinRepo: ~/.config/herdr-app/velin/settings.json "velinRepo", else $VELIN_REPO; optional (a path without roles.json is ignored).
//
// Commands (one JSON line out; exit 0 = ok, 1 = {"ok":false,"error":...,"code":...}):
//   launch <role> [--model m] [--resume id]   exec claude for the role (Velín's LaunchPlan.local)
//   argv <role> [--model m]            that command and its environment, nothing started
//   agent list [--all]
//   agent start <name> --role r [--cwd d] [--worktree task] [--task SPAI-NNN] [--project repo] [--model m] [--message text]
//               [--notify parent|blocked|none] [--pane right|down] [--no-kolega]   (blocked: BLOCKED lines, no DONE lines)
//         a new session (a tab in the starter's project); a pane beside it only with --pane
//   agent send <name> <text> | wait <name> [--until idle|approval|ended] [--timeout ms]
//   agent read <name> [--last n] | stop <name> | end <name> | restore <name> (a recovered shell: relaunch in its role)
//   roles show [--project d] | set <role> <field> <json> | add <id> | duplicate <id> | delete <id> | default <id>
//   prompt show <role> | save <role> <file> | reset <role> | diff <role> <file>
//   templates                          Herdr templates velin-<role> (hc run velin-coder "task")

import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync, unlinkSync, chmodSync, statSync, realpathSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { focusTerminal, markSeen, CACHE } from "./watch-lib.mjs";
import { waitStep } from "./wait.mjs";
import { tabLabels, nameTab } from "./place.mjs";
import { restoreAgent } from "./restore.mjs";
import { merge, mainCheckout, projectLayer, settingSources } from "./project-layer.mjs";
import * as automode from "./automode.mjs";

const HOME = homedir();
const VELIN_HOME = process.env.VELIN_HOME || join(HOME, ".velin");
const USER_FILE = join(VELIN_HOME, "roles.json");
const USER_PROMPTS = join(VELIN_HOME, "roles", "prompts");
const APP = process.env.HERDR_APP_HOME || join(HOME, ".config", "herdr-app");
// On Windows herdr-core reads templates from %APPDATA%\herdr-core\templates (next to its config.toml), not ~/.config.
const TEMPLATES = process.platform === "win32" && process.env.APPDATA
  ? join(process.env.APPDATA, "herdr-core", "templates")
  : join(process.env.XDG_CONFIG_HOME || join(HOME, ".config"), "herdr-core", "templates");
const ME = realpathSync(fileURLToPath(import.meta.url)), HERE = dirname(ME);
const ROLES_DIR_TOKEN = "{ROLES_DIR}";
const ID = /^[a-z][a-z0-9-]{1,31}$/, NAME = /^[a-z0-9_-]{1,32}$/;
const ORDER = ["orchestrator", "coder", "tester", "advisor", "reviewer", "kolega", "maintainer"];
// the fields the editor may write; the rest of a role stays as the layers say
const FIELDS = new Set(["label", "color", "icon", "robot", "disabled", "model", "effort", "permissionMode", "tools",
  "allowedTools", "disallowedTools", "hooks", "addDirs", "noMcp", "mcpServers", "env", "fallbackModels", "autocompact",
  "maxBudgetUsd", "translate", "worktree", "scratch", "cwd", "promptMode", "isolation", "plugins", "claudeMd"]);

class Fail extends Error {
  constructor(message, code = "error") { super(message); this.code = code; }
}

const out = (obj, code = 0) => { process.stdout.write(`${JSON.stringify(obj)}\n`); process.exit(code); };
const expand = (p) => (typeof p === "string" && (p === "~" || p.startsWith("~/")) ? HOME + p.slice(1) : p);
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const lf = (s) => s.replace(/\r\n/g, "\n");

function readJson(path) {
  let text;
  try { text = readFileSync(path, "utf8"); } catch (e) { if (e.code === "ENOENT") return null; throw new Fail(`${path}: ${e.message}`, "bad_file"); }
  try { return JSON.parse(text); } catch (e) { throw new Fail(`${path}: ${e.message}`, "bad_file"); }
}

function readText(path) {
  try { return readFileSync(path, "utf8"); } catch { return null; }
}

function writeAtomic(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = join(dirname(path), `.${Date.now()}-${process.pid}.tmp`);
  writeFileSync(tmp, text);
  renameSync(tmp, path);
}

const isFile = (p) => { try { return statSync(p).isFile(); } catch { return false; } };
const isDir = (p) => { try { return statSync(p).isDirectory(); } catch { return false; } };

function which(cmd) {
  const r = spawnSync("sh", ["-c", 'command -v "$1"', "sh", cmd], { encoding: "utf8", windowsHide: true });
  return r.status === 0 ? r.stdout.trim() : null;
}

// -- the layers ------------------------------------------------------------------------------------

// The Velín repo, when one is set (setting velinRepo, else $VELIN_REPO) and really has the roles: its files win, so
// an edit in Velín still counts here. Else the copy of Velín's role files that this repo ships (agent/bundled).
function velinRepo() {
  const s = readJson(join(APP, "velin", "settings.json")) || {};
  const set = s.velinRepo || process.env.VELIN_REPO;
  return set && existsSync(join(expand(set), "src", "main", "resources", "roles.json")) ? expand(set) : null;
}

/** the folder holding roles.json and roles/ (prompts, hooks, scripts): the Velín repo's, else the shipped copy */
const resources = () => (velinRepo() ? join(velinRepo(), "src", "main", "resources") : join(HERE, "bundled"));
const bundledDir = () => join(resources(), "roles");

// The project whose layer (<Velín folder>/projects/<key>/roles.json) wins over the user's: set by launch, argv,
// agent start and roles show --project; none otherwise. A bad file is listed in `problems` (reported in the reply).
let projectDir = null;
const problems = [];

function layers() {
  const bundled = readJson(join(resources(), "roles.json"));
  if (!bundled) throw new Fail(`roles.json not found in ${resources()} (reinstall, or fix the setting velinRepo)`, "no_velin");
  const user = readJson(USER_FILE) || {};
  const repoDir = String(user.orchestrationRepo || bundled.orchestrationRepo || "").trim();
  const repo = repoDir ? readJson(join(expand(repoDir), ".velin", "roles.json")) : null;
  const mine = projectDir ? projectLayer(VELIN_HOME, projectDir) : { layer: {} };
  if (mine.problem && !problems.includes(mine.problem)) problems.push(mine.problem);
  return { bundled, repo: repo || {}, user, project: mine.layer, repoDir: repoDir ? expand(repoDir) : null };
}

function catalog() {
  const L = layers();
  const merged = merge(merge(merge(L.bundled, L.repo), L.user), L.project);
  const roles = merged.roles || {};
  const ids = [...ORDER.filter((r) => r in roles), ...Object.keys(roles).filter((r) => !ORDER.includes(r))];
  return { merged, ids, L };
}

function sourceOf(id, L) {
  if (id in (L.bundled.roles || {})) return "bundled";
  if (id in (L.repo.roles || {})) return "repo";
  return "custom";
}

// -- prompts ---------------------------------------------------------------------------------------

/** the repo's file, else the bundled one */
function promptOriginal(role, repoDir) {
  const name = role.prompt || "";
  if (!name) return { text: "", where: "none" };
  if (repoDir && isFile(join(repoDir, ".velin", name))) return { text: readText(join(repoDir, ".velin", name)), where: "repo" };
  const f = join(bundledDir(), name);
  return isFile(f) ? { text: readText(f), where: "bundled" } : { text: "", where: "none" };
}

function promptApplying(id, role, repoDir) {
  const copy = join(USER_PROMPTS, `${id}.md`);
  return isFile(copy) ? { text: readText(copy), where: "user" } : promptOriginal(role, repoDir);
}

// -- the launch (Velín's LaunchPlan.local + interactiveCommand) -----------------------------------

function mcpConfig(names) {
  const servers = (readJson(join(HOME, ".claude.json")) || {}).mcpServers || {};
  return { mcpServers: Object.fromEntries(names.filter((n) => n in servers).map((n) => [n, servers[n]])) };
}

function plan(id, cwd, modelOverride) {
  const { merged, L } = catalog();
  const role = (merged.roles || {})[id];
  if (!role) throw new Fail(`unknown role ${id}`, "no_role");
  if (role.disabled) throw new Fail(`role ${id} is switched off`, "disabled");
  const run = join(CACHE, "launch");
  mkdirSync(run, { recursive: true });
  const stamp = `${id}-${process.pid}-${Date.now()}`;
  const args = [];
  const env = {};

  let text = promptApplying(id, role, L.repoDir).text;
  const local = join(mainCheckout(cwd), "prompts", `${id}.local.md`); // not the worktree's: it is not in the reviewed diff
  if (isFile(local)) text += `\n\n${readText(local)}`;
  if (role.orchestrator || id === "orchestrator") text += `\n\n${readText(join(HERE, "control-prompt.md")) ?? ""}`;
  if (text.trim()) {
    const f = join(run, `${stamp}-rules.md`);
    writeFileSync(f, text.split(ROLES_DIR_TOKEN).join(bundledDir()));
    args.push(role.promptMode === "replace" ? "--system-prompt-file" : "--append-system-prompt-file", f);
  }

  const settings = {};
  const plugins = role.translate ? {} : { "cc-prompt-translate@mastnacek": false };
  Object.assign(plugins, role.plugins || {});
  if (Object.keys(plugins).length) settings.enabledPlugins = plugins;
  const hooks = merged.hooks || {};
  const pre = (role.hooks || []).map((h) => {
    const spec = hooks[h];
    if (!spec) throw new Fail(`role ${id}: unknown hook ${h}`, "bad_role");
    return { matcher: spec.matcher ?? ".*", hooks: [{ type: "command", command: `bash "${join(bundledDir(), spec.script)}"` }] };
  });
  // An orchestrator's `agent start|send` waits for the person: Claude Code asks in the terminal (also on the phone), see `hook approve`.
  const gate = role.orchestrator || id === "orchestrator" ? "approve" : "no-spawn";
  pre.push({ matcher: "Bash|PowerShell", hooks: [{ type: "command", command: `node "${ME}" hook ${gate}` }] });
  settings.hooks = { PreToolUse: pre, UserPromptSubmit: gate === "approve" ? automode.promptHooks(ME) : undefined };
  if (role.claudeMd === false) {
    settings.claudeMdExcludes = [`${HOME.replace(/\\/g, "/")}/.claude/CLAUDE.md`, "**/CLAUDE.md", "**/CLAUDE.local.md"];
    settings.pluginConfigs = { "cc-plugin-agents-md@builtin": { options: { instructionFiles: "claude-md-and-agents-md" } } };
  }
  const f = join(run, `${stamp}-settings.json`);
  writeFileSync(f, JSON.stringify(settings));
  args.push("--settings", f);

  if (role.disallowedTools?.length) args.push("--disallowedTools", role.disallowedTools.join(","));
  const tools = role.tools || [];
  if (tools.length) args.push("--tools", tools.join(","));
  const allowed = [...tools, ...(role.allowedTools || []).filter((t) => !tools.includes(t))];
  if (allowed.length) args.push("--allowedTools", allowed.join(","));
  if (role.mcpServers?.length) {
    const f = join(run, `${stamp}-mcp.json`); // the servers may hold tokens: a file only the owner reads
    writeFileSync(f, JSON.stringify(mcpConfig(role.mcpServers)));
    chmodSync(f, 0o600);
    args.push("--strict-mcp-config", "--mcp-config", f);
  } else if (role.noMcp) {
    args.push("--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}');
  }
  const dirs = (role.addDirs || []).map(expand);
  if (role.scratch && process.env.AGENT_SCRATCH) dirs.push(process.env.AGENT_SCRATCH);
  for (const d of dirs) args.push("--add-dir", d);
  if (role.fallbackModels?.length) args.push("--fallback-model", role.fallbackModels.join(","));
  if (role.autocompact) args.push("--autocompact", String(role.autocompact));
  if (role.staticPrompt) args.push("--exclude-dynamic-system-prompt-sections");
  if (role.permissionPrompts) args.push("--permission-prompts", role.permissionPrompts);
  for (const d of role.pluginDirs || []) args.push("--plugin-dir", expand(d));
  if (role.isolation === "safe") args.push("--safe-mode");
  else if (role.isolation === "restricted") args.push("--restricted");
  if (settingSources(cwd, role.settingSources)) args.push("--setting-sources", settingSources(cwd, role.settingSources).join(","));
  if (role.noSlashCommands) args.push("--disable-slash-commands");
  if (role.maxBudgetUsd > 0) args.push("--max-budget-usd", String(role.maxBudgetUsd));
  if (role.noPersistence) args.push("--no-session-persistence");

  for (const [k, v] of Object.entries(merged.env || {})) env[k] = String(v);
  for (const [k, v] of Object.entries(role.env || {})) env[k] = String(v);
  env.CC_ROLE = id;
  const prepend = (merged.pathPrepend || []).map(expand).join(":");
  if (prepend) env.PATH = `${prepend}:${process.env.PATH || ""}`;
  const model = modelOverride || role.model || "";
  const cmd = [which("claude") || "claude", "--permission-mode", role.permissionMode || "default"];
  if (model) cmd.push("--model", model);
  if (role.effort) cmd.push("--effort", role.effort);
  return { argv: [...cmd, ...args], env, cwd: role.cwd ? expand(role.cwd) : cwd };
}

// -- hc ---------------------------------------------------------------------------------------------

function hc(args, check = true) {
  const r = spawnSync("hc", args, { encoding: "utf8", windowsHide: true });
  if (check && r.status !== 0) throw new Fail((r.stderr || r.stdout || "").trim() || `hc ${args[0]} failed`, "hc");
  return r;
}

function terminal(name) {
  const r = hc(["get", name, "--json"], false);
  if (r.status !== 0) throw new Fail(`no agent ${name}`, "no_agent");
  return JSON.parse(r.stdout);
}

// hc reports the agent's status as { app, state, msg } (or nothing for a plain program)
const stateOf = (t) => (typeof t.status === "object" && t.status ? t.status.state : t.status) ?? null;

// labels of a terminal as an object; `hc ls` may not carry them, then `hc get` does. {} when unreadable.
function labelsOf(t, run) {
  let l = t.labels;
  if (l === undefined) {
    const r = run(["get", t.name || t.address, "--json"], false);
    try { l = JSON.parse(r.stdout).labels; } catch {}
  }
  if (Array.isArray(l)) return Object.fromEntries(l.map((x) => String(x)).map((x) => { const i = x.indexOf("="); return i < 0 ? [x, ""] : [x.slice(0, i), x.slice(i + 1)]; }));
  return l && typeof l === "object" ? l : {};
}

function worktree(cwd, task) {
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(task)) throw new Fail(`bad worktree name ${task}`, "bad_args");
  const top = spawnSync("git", ["-C", cwd, "rev-parse", "--show-toplevel"], { encoding: "utf8", windowsHide: true });
  if (top.status !== 0) throw new Fail(`${cwd} is not in a git repository (--worktree needs one)`, "no_repo");
  const root = top.stdout.trim();
  const wt = join(root, ".claude", "worktrees", task);
  if (isDir(wt)) return wt;
  const branch = `agent/${task}`;
  const has = spawnSync("git", ["-C", root, "rev-parse", "--verify", "--quiet", `refs/heads/${branch}`], { windowsHide: true }).status === 0;
  const r = spawnSync("git", ["-C", root, "worktree", "add", wt, ...(has ? [branch] : ["-b", branch])], { encoding: "utf8", windowsHide: true });
  if (r.status !== 0) throw new Fail(r.stderr.trim(), "worktree");
  return wt;
}

function assistantTexts(path, last) {
  const text = readText(path);
  if (!text) return [];
  const texts = [];
  for (const line of text.split("\n")) {
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    if (e.type !== "assistant" || e.isSidechain) continue;
    const t = (e.message?.content || []).filter((c) => c?.type === "text" && c.text?.trim()).map((c) => c.text).join("\n");
    if (t) texts.push(t);
  }
  return texts.slice(-last);
}

function opt(args, name, def = undefined) {
  const i = args.indexOf(name);
  if (i < 0) return def;
  if (i + 1 >= args.length) throw new Fail(`${name} needs a value`, "bad_args");
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
}

function flag(args, name) {
  const i = args.indexOf(name);
  if (i < 0) return false;
  args.splice(i, 1);
  return true;
}

function agent(args) {
  const cmd = args.shift();
  if (!cmd) throw new Fail("agent list|start|send|wait|read|stop|end", "bad_args");
  if (cmd === "list") {
    const all = flag(args, "--all");
    const me = process.env.HC_TERMINAL_ID;
    const ts = JSON.parse(hc(["ls", "--json"]).stdout || "{}").terminals || [];
    return { ok: true, agents: ts.filter((t) => all || !me || t.parent === me)
      .map((t) => ({ name: t.name || t.address, address: t.address, state: t.state, status: stateOf(t), where: t.where, parent: t.parent ?? null,
        task: labelsOf(t, hc)["velin.task"] ?? null })) };
  }
  const name = args.shift();
  if (!name) throw new Fail(`agent ${cmd} needs a name`, "bad_args");

  if (cmd === "start") {
    const role = opt(args, "--role");
    if (!role) throw new Fail("--role is required", "bad_args");
    let cwd = resolve(expand(opt(args, "--cwd", process.cwd())));
    const task = opt(args, "--worktree");
    const model = opt(args, "--model");
    const message = opt(args, "--message", "");
    const notify = opt(args, "--notify", "parent");
    const pane = opt(args, "--pane");
    const noKolega = flag(args, "--no-kolega"); // do not start the Kolega (an orchestrator would)
    const spaiId = opt(args, "--task"); // the SPAI record this agent works on
    let project = opt(args, "--project");
    opt(args, "--parent"); // ignored
    if (pane !== undefined && pane !== "right" && pane !== "down") throw new Fail("--pane is right or down", "bad_args");
    if (!["parent", "blocked", "none"].includes(notify)) throw new Fail("--notify is parent, blocked or none", "bad_args");
    if (!NAME.test(name)) throw new Fail("a name is 1-32 of a-z 0-9 - _", "bad_args");
    if (spaiId) {
      if (!project) {
        const top = spawnSync("git", ["-C", cwd, "rev-parse", "--show-toplevel"], { encoding: "utf8", windowsHide: true });
        project = top.status === 0 ? top.stdout.trim() : cwd;
      }
      // checked before anything is created
      const s = spawnSync("spai", ["show", spaiId, "--project", project, "--json"], { encoding: "utf8", windowsHide: true });
      let found = false;
      try { found = s.status === 0 && JSON.parse(s.stdout).ok !== false; } catch {}
      if (!found) throw new Fail(`no SPAI record ${spaiId} in project ${project}`, "no_task");
    }
    projectDir = mainCheckout(project || cwd);
    if (task) cwd = worktree(cwd, task);
    plan(role, cwd, model); // a bad role is refused before anything starts
    const common = ["run", "--bg", "--name", name, "--cwd", cwd, "--label", `velin.role=${role}`, "--json"];
    const from = process.env.HC_TERMINAL_ID, place = pane || !from ? [] : tabLabels(labelsOf({ name: from }, hc));
    common.push(...place, ...(spaiId ? ["--label", `velin.task=${spaiId}`, "--label", `velin.project=${project}`] : []));
    if (notify === "none") common.push("--no-notify"); else if (notify === "blocked") common.push("--label", "velin.notify=blocked");
    // argv, not `sh -c`: the core has no sh on PATH on Windows. The terminal hc starts does not inherit our
    // environment, so what it must know (the Velín repo, NO_KOLEGA) goes in as arguments.
    const r = hc([...common, process.execPath, ME, "launch", role, ...(velinRepo() ? ["--repo", velinRepo()] : []),
      ...(model ? ["--model", model] : []), ...(noKolega || process.env.NO_KOLEGA ? ["--no-kolega"] : [])], false);
    if (r.status !== 0) throw new Fail((r.stderr || r.stdout).trim(), "start");
    const address = terminal(name).address; nameTab(place, name, sleep);
    let kept = place.length > 0; // labels placed the tab; else keep it (tab/pane), retrying until the app knows it
    for (let i = 0; i < 40 && !kept; i++, kept || sleep(500)) {
      const k = spawnSync("herdr-app", ["do", "terminal.keep", "--terminal", address, "--place", pane || "tab"], { encoding: "utf8", windowsHide: true });
      kept = k.status === 0 && !/"error"/.test(k.stdout);
    }
    if (!kept) throw new Fail(`${name} started (${address}) but the app would not give it a ${pane || "tab"}`, "keep");
    // DONE / BLOCKED lines to the starter (one watcher per starter; a second one exits at once)
    if (notify !== "none" && process.env.HC_TERMINAL_ID) {
      spawn(process.execPath, [join(HERE, "parent-watch.mjs"), process.env.HC_TERMINAL_ID], { detached: true, stdio: "ignore", windowsHide: true }).unref();
    }
    // the first message (the task): sent once the agent is ready, never into a dialog that waits for the person
    let sent = false, state = null;
    if (message) {
      for (const end = Date.now() + 90000; Date.now() < end; sleep(1000)) {
        const t = terminal(name);
        state = t.state === "live" ? stateOf(t) : "ended";
        if (state === "idle" || state === "done") { hc(["send", name, message]); sent = true; break; }
        if (state === "blocked" || state === "ended") break;
      }
    }
    return { ok: true, name, address, role, cwd, place: pane || "tab", sent, ...(message && !sent ? { state: state ?? "starting" } : {}),
      ...(problems.length ? { problems } : {}) };
  }
  if (cmd === "send") { hc(["send", name, args.join(" ")]); return { ok: true }; }
  if (cmd === "restore") return restoreAgent(terminal(name), { cli: ME, Fail, send: (x) => hc(["send", name, x]) });
  if (cmd === "wait") {
    const until = opt(args, "--until", "idle");
    const start = Date.now();
    const timeoutMs = Number(opt(args, "--timeout", "1800000"));
    let sawWorking = false;
    for (;;) {
      const t = terminal(name);
      const s = stateOf(t);
      if (s === "working") sawWorking = true;
      const r = waitStep({ name, until, state: s, live: t.state === "live", sawWorking, elapsedMs: Date.now() - start, timeoutMs });
      if (r.done) return markSeen(t.address, r.done);
      if (r.fail) throw new Fail(...r.fail);
      if (Date.now() > start + timeoutMs) throw new Fail(`${name}: timeout`, "timeout");
      sleep(1000);
    }
  }
  if (cmd === "read") {
    const last = Number(opt(args, "--last", "1"));
    const t = terminal(name);
    const path = (readJson(join(CACHE, "status", `${t.address}.json`)) || {}).transcript_path;
    if (!path) throw new Fail(`${name}: no transcript yet`, "no_transcript");
    return markSeen(t.address, { ok: true, texts: assistantTexts(path, last) });
  }
  if (cmd === "stop") { hc(["interrupt", name]); return { ok: true }; }
  if (cmd === "end") {
    hc(["kill", name]);
    for (let i = 0; i < 60; i++) {
      if (terminal(name).state !== "live") return { ok: true, state: "exited" };
      sleep(500);
    }
    return { ok: true, state: "ending" };
  }
  throw new Fail(`unknown agent command ${cmd}`, "bad_args");
}

// -- roles (the editor writes the user layer only, as Velín's RoleLayers) --------------------------

const saveUser = (u) => writeAtomic(USER_FILE, `${JSON.stringify(u, null, 2)}\n`);

function roles(args) {
  const cmd = args.shift();
  if (!cmd) throw new Fail("roles show|set|add|duplicate|delete|default", "bad_args");
  const where = cmd === "show" ? opt(args, "--project") : undefined;
  if (where) projectDir = mainCheckout(resolve(expand(where)));
  const { merged, ids, L } = catalog();
  const all = merged.roles || {};
  const lower = merge(L.bundled, L.repo).roles || {};
  if (cmd === "show") {
    return { ok: true, user_file: USER_FILE, velin_repo: velinRepo(), resources: resources(), hooks: Object.keys(merged.hooks || {}), roles: ids.map((id) => {
      const role = all[id];
      const source = sourceOf(id, L);
      const mine = (L.user.roles || {})[id] || {};
      const repoMine = (L.repo.roles || {})[id] || {};
      const projMine = (L.project.roles || {})[id] || {};
      return { id, role, source, overridden: source !== "custom" && Object.keys(mine).length > 0,
        fields: Object.fromEntries(Object.keys(role).map((f) =>
          [f, f in projMine ? "project" : f in mine ? "user" : f in repoMine ? "repo" : "bundled"])),
        prompt: promptApplying(id, role, L.repoDir).where, orchestrator: Boolean(role.orchestrator || id === "orchestrator") };
    }), ...(problems.length ? { problems } : {}) };
  }
  const id = args.shift();
  if (!id) throw new Fail(`roles ${cmd} needs a role id`, "bad_args");
  const u = L.user, mine = (u.roles ??= {});
  if (cmd === "set") {
    if (args.length !== 2) throw new Fail("roles set <role> <field> <json>", "bad_args");
    const [field, raw] = args;
    if (!FIELDS.has(field)) throw new Fail(`field ${field} cannot be edited here`, "refused");
    if (!all[id]) throw new Fail(`unknown role ${id}`, "no_role");
    if (field === "disabled" && all[id].orchestrator) throw new Fail("the orchestrator cannot be switched off", "refused");
    const value = JSON.parse(raw), cur = (mine[id] ??= {});
    if (field === "plugins" && value !== null && (value.constructor !== Object || !Object.values(value).every((v) => v === !!v)))
      throw new Fail("plugins is an object of plugin: true|false", "refused");
    if (field === "claudeMd" && value !== null && typeof value !== "boolean") throw new Fail("claudeMd is true|false", "refused");
    if (value === null || value === "" || (Array.isArray(value) && !value.length)) {
      delete cur[field];
      if (field === "disabled" && lower[id]?.disabled) cur.disabled = false;
    } else cur[field] = value;
    if (!Object.keys(cur).length && id in lower) delete mine[id];
    saveUser(u);
    return { ok: true };
  }
  if (cmd === "add") {
    if (!ID.test(id) || all[id]) throw new Fail("the id is [a-z][a-z0-9-]{1,31} and no role may have it", "refused");
    const { color, icon, label, robot, orchestrator, ...base } = all.coder || {};
    mine[id] = { ...base, label: id, custom: true };
    saveUser(u);
    return { ok: true, id };
  }
  if (cmd === "duplicate") {
    if (!all[id]) throw new Fail(`unknown role ${id}`, "no_role");
    let n = 2;
    while (all[`${id}-${n}`]) n++;
    const { orchestrator, ...src } = all[id];
    mine[`${id}-${n}`] = { ...src, label: `${src.label || id} ${n}`, custom: true };
    saveUser(u);
    return { ok: true, id: `${id}-${n}` };
  }
  if (cmd === "delete") {
    if (all[id]?.orchestrator || sourceOf(id, L) !== "custom") throw new Fail("only a custom role can be deleted", "refused");
    delete mine[id];
    try { unlinkSync(join(USER_PROMPTS, `${id}.md`)); } catch {}
    saveUser(u);
    return { ok: true };
  }
  if (cmd === "default") {
    if (sourceOf(id, L) === "custom") throw new Fail("a custom role has no default", "refused");
    delete mine[id];
    saveUser(u);
    return { ok: true };
  }
  throw new Fail(`unknown roles command ${cmd}`, "bad_args");
}

function prompt(args) {
  const [cmd, id, file] = args;
  if (!cmd || !id) throw new Fail("prompt show|save|reset|diff <role> [file]", "bad_args");
  const { merged, L } = catalog();
  const role = (merged.roles || {})[id];
  if (!role) throw new Fail(`unknown role ${id}`, "no_role");
  const original = promptOriginal(role, L.repoDir);
  const copy = join(USER_PROMPTS, `${id}.md`);
  if (cmd === "show") {
    const a = promptApplying(id, role, L.repoDir);
    return { ok: true, text: a.text, source: a.where, original: original.text, original_source: original.where };
  }
  if (cmd === "save") {
    const text = lf(readText(file) ?? "");
    if (text === lf(original.text)) { try { unlinkSync(copy); } catch {} return { ok: true, copy: false }; }
    writeAtomic(copy, text);
    return { ok: true, copy: true };
  }
  if (cmd === "reset") { try { unlinkSync(copy); } catch {} return { ok: true }; }
  if (cmd === "diff") return { ok: true, diff: diff(lf(original.text), lf(readText(file) ?? ""), `${id} (${original.where})`, `${id} (upraveno)`) };
  throw new Fail(`unknown prompt command ${cmd}`, "bad_args");
}

/** a unified diff with 3 lines of context (LCS over lines; prompts are small) */
function diff(a, b, nameA, nameB) {
  const x = a.split("\n"), y = b.split("\n");
  const n = x.length, m = y.length;
  const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ops = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && x[i] === y[j]) { ops.push([" ", x[i], i, j]); i++; j++; }
    else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) { ops.push(["-", x[i], i, j]); i++; }
    else { ops.push(["+", y[j], i, j]); j++; }
  }
  const changed = ops.map((o, k) => (o[0] !== " " ? k : -1)).filter((k) => k >= 0);
  if (!changed.length) return "";
  let text = `--- ${nameA}\n+++ ${nameB}\n`;
  let k = 0;
  while (k < changed.length) {
    let start = Math.max(0, changed[k] - 3), end = Math.min(ops.length, changed[k] + 4);
    while (k + 1 < changed.length && changed[k + 1] - 3 <= end) { k++; end = Math.min(ops.length, changed[k] + 4); }
    const hunk = ops.slice(start, end);
    const a0 = hunk[0][2], b0 = hunk[0][3];
    text += `@@ -${a0 + 1},${hunk.filter((o) => o[0] !== "+").length} +${b0 + 1},${hunk.filter((o) => o[0] !== "-").length} @@\n`;
    text += hunk.map((o) => o[0] + o[1]).join("\n") + "\n";
    k++;
  }
  return text;
}

function templates() {
  const { merged, ids } = catalog();
  mkdirSync(TEMPLATES, { recursive: true });
  const made = [];
  for (const id of ids) {
    const role = merged.roles[id];
    const f = join(TEMPLATES, `velin-${id}.md`);
    if (role.disabled) { try { unlinkSync(f); } catch {} continue; }
    writeFileSync(f, `---\ndescription: Velín ${role.label || id} (${role.model || "default model"})\ncommand: node "${ME}" launch ${id}\n---\nYou are the ${id} of Velín. Your task:\n`);
    made.push(`velin-${id}`);
  }
  return { ok: true, templates: made };
}

// Velín starts the Kolega with the first agent of a project; here with the orchestrator, one per
// project folder ("kolega-<folder>"). The detached watcher (kolega-watch.mjs) starts the Kolega when none
// lives and then nudges it from the other agents' events; a second watcher for the same Kolega exits at
// once. NO_KOLEGA=1 skips it. Detached, so the orchestrator's own start does not wait for it.
function ensureKolega(cwd) {
  if (process.env.NO_KOLEGA || !process.env.HC_TERMINAL_ID) return;
  const name = `kolega-${(cwd.split(/[\\/]/).filter(Boolean).pop() || "home").toLowerCase().replace(/[^a-z0-9_-]+/g, "-")}`.slice(0, 32);
  const reader = join(bundledDir(), "scripts", "kolega-read.py");
  spawn(process.execPath, [join(HERE, "kolega-watch.mjs"), name, cwd, reader], { detached: true, stdio: "ignore", windowsHide: true }).unref();
}

// -- the approval hook (Velín's ApprovalDialog for the control API) ---------------------------------------
// `hook approve`: a PreToolUse hook of the orchestrator. Claude Code gives it the tool call on stdin; for a command
// `velin-agent agent start|send ...` it answers "ask", so Claude Code shows its own permission prompt in the
// terminal, with the command and, here, the SPAI records the text names (Czech titles). Everything else, and the
// start of a role that only reads (reviewer, kolega), goes on unasked. This hook is a guard against an agent that
// forgets to ask, not a security boundary. It reads the line with a small tokenizer and asks for everything it
// cannot read with certainty (operators, substitutions, backslashes, quotes it cannot close). A line that hides
// the command from the text (a shell variable as the verb: X=start; velin-agent agent $X ..., eval, a script
// file) passes unasked.
const GATED = /\bvelin(?:-agent)?(?:\.mjs)?["']?\s+agent\s+(start|send)\s+([a-z0-9_-]+)/;

// Shared by both hooks: `velin` counts only as the program word (velin, velin-agent, velin-agent.mjs, velin.cmd, also at
// the end of a path) followed by the `agent` subcommand; not part of another word (velin-herdr), not a folder (velin/docs).
const VELIN_PROGRAM = String.raw`(?<![\w-])velin(?:-agent)?(?:\.mjs|\.cmd)?["']?\s+`;
const VELIN_AGENT = new RegExp(`${VELIN_PROGRAM}agent(?=["'\\s\\\\]|$)`);

// A small shell tokenizer: words with quotes removed, or null when the line holds anything a regex cannot judge
// (an operator, a substitution, a backslash, an open quote). null = the person decides.
function tokenize(line) {
  const tokens = [];
  let cur = "", inTok = false, q = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q === "'") { if (c === "'") q = null; else cur += c; continue; }
    if (c === "\\" || c === "`" || c === "$") return null; // any $ outside single quotes changes the words
    if (q === '"') { if (c === '"') q = null; else cur += c; continue; }
    if (c === "'" || c === '"') { q = c; inTok = true; continue; }
    if (/[;&|<>(){}*?[\n\r]/.test(c)) return null; // operators, brace and glob expansion
    if (c === "~" && !inTok) return null; // a token that begins with ~ expands
    if (c === " " || c === "\t") { if (inTok) tokens.push(cur); cur = ""; inTok = false; continue; }
    cur += c; inTok = true;
  }
  if (q) return null;
  if (inTok) tokens.push(cur);
  return tokens;
}

// the reading of a gated line: { what, free } or { what: null } when it cannot be read with certainty
// `loose`: the line also looks like `agent ... start|send` (so a non-velin command is asked about)
function judge(line, loose) {
  const t = tokenize(line);
  if (!t) return { what: null, free: false };
  const i = t[0] === "node" && /velin-agent\.mjs$/.test(t[1] ?? "") ? 2 : /(^|[\\/])velin(-agent)?$/.test(t[0] ?? "") ? 1 : -1;
  if (i < 0) return { what: null, free: !loose }; // git, bash, ...: only the loose pattern asks
  if (t[i] !== "agent" || !/^(start|send)$/.test(t[i + 1] ?? "")) {
    if (t[i] !== "agent" || t[i + 1]) return { what: null, free: true }; // list, read, wait, stop, end, roles, ...
    return { what: null, free: false };
  }
  if (!t[i + 2]) return { what: null, free: false };
  const [verb, name] = [t[i + 1], t[i + 2]];
  const what = verb === "start" ? `Spustit agenta ${name}` : `Poslat zprávu agentovi ${name}`;
  if (verb === "start") {
    const at = t.indexOf("--role");
    const only = at >= 0 && t.indexOf("--role", at + 1) < 0;
    return { what, free: only && /^(reviewer|kolega)$/.test(t[at + 1] ?? "") };
  }
  const task = labelsOf({ name }, hc)["velin.task"];
  const ids = (line.match(/\bSPAI-\d+\b/gi) || []).map((x) => x.toUpperCase());
  return { what, free: Boolean(task) && ids.every((id) => id === task.toUpperCase()) };
}

function approveHook() {
  let call;
  try { call = JSON.parse(readFileSync(0, "utf8")); } catch { return; }
  if (automode.early(call)) return; // asked for a switch of automode, or automode is on: starts and sends go on unasked
  const command = String(call?.tool_input?.command ?? "");
  // gated: the line runs the velin program with `agent`, or looks like `agent ... start|send` (st""art, velin-""agent)
  const loose = /\bagent\b[^\n]{0,40}\b(start|send)\b/i.test(command);
  if (!VELIN_AGENT.test(command) && !loose) return;
  const j = judge(command, loose);
  if (j.free) return;
  const m = GATED.exec(command);
  const guess = m ? (m[1] === "start" ? `Spustit agenta ${m[2]}` : `Poslat zprávu agentovi ${m[2]}`) : "Spustit agenta nebo poslat zprávu";
  const what = j.what ?? `${guess} (řádek je příliš složitý na posouzení, rozhoduje člověk)`;
  const home = homedir();
  const briefs = [...new Set(command.match(/\bSPAI-\d+\b/g) || [])].slice(0, 5).map((id) => {
    // the backlog of the project the call runs in, else the home one (where the Kolega's notes are)
    for (const project of [call.cwd, home].filter(Boolean)) {
      const r = spawnSync("spai", ["show", id, "--project", project, "--json"], { encoding: "utf8", windowsHide: true });
      try { const d = JSON.parse(r.stdout).data; if (d) return `${id}: ${d.title_cs || d.title}`; } catch {}
    }
    return `${id}: (záznam se nepodařilo načíst)`;
  });
  focusTerminal(process.env.HC_TERMINAL_ID); // show the terminal that waits for the person
  process.stdout.write(JSON.stringify({ hookSpecificOutput: {
    hookEventName: "PreToolUse", permissionDecision: "ask",
    permissionDecisionReason: `${what}. Schvaluje člověk.${briefs.length ? `\n${briefs.join("\n")}` : ""}`,
  } }));
}

// -- the no-spawn hook -------------------------------------------------------------------------------------
// `hook no-spawn`: a PreToolUse hook of every role but the orchestrator. Agents do not start or drive other
// agents (velin-agent agent start|send|stop|end, hc run|send|keys|...): the orchestrator does. Reading stays
// allowed (agent list|read|wait, hc ls|get|read|templates). A guard against mistakes, not a security boundary:
// it matches the raw line, so obfuscation (a variable as the verb, eval, a script file) passes. `velin` counts
// only as the program word (VELIN_PROGRAM), so velin-herdr or a velin/ folder in a path does not trigger it.
const NO_SPAWN_AGENT = new RegExp(`${VELIN_PROGRAM}(?:[^\\n]{0,60}?\\s)?agent\\s+(?:start|send|stop|end)\\b(?!\\s--?h(?:elp)?\\b)`);
const NO_SPAWN_HC = /(?:^|[\s;&|(\/\\])hc(?:\.exe)?\s+(?:run|send|keys|kill|interrupt|rm|label|keep|attach|put|exec)\b(?!\s--?h(?:elp)?\b)/;

function noSpawnHook() {
  if (process.env.NO_AGENT_GUARD === "1") return;
  let call;
  try { call = JSON.parse(readFileSync(0, "utf8")); } catch { return; }
  if (!/^(Bash|PowerShell)$/.test(String(call?.tool_name ?? "Bash"))) return;
  const command = String(call?.tool_input?.command ?? "");
  if (!NO_SPAWN_AGENT.test(command) && !NO_SPAWN_HC.test(command)) return;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: {
    hookEventName: "PreToolUse", permissionDecision: "deny",
    permissionDecisionReason: "Agenti nespouštějí ani neřídí jiné agenty, to dělá orchestrátor.",
  } }));
}

function main(argv) {
  const args = [...argv];
  const cmd = args.shift();
  try {
    if (!cmd) out({ ok: false, error: "launch|argv|agent|roles|prompt|templates", code: "bad_args" }, 1);
    if (cmd === "launch" || cmd === "argv") {
      const id = args.shift(), repo = opt(args, "--repo"), me = process.env.HC_TERMINAL_ID;
      if (!id) throw new Fail(`${cmd} <role>`, "bad_args");
      if (flag(args, "--no-kolega")) process.env.NO_KOLEGA = "1";
      if (repo) process.env.VELIN_REPO = repo; // the starter's Velín repo (the setting still wins)
      projectDir = mainCheckout(process.cwd()); // inside the agent's worktree: its main checkout
      const p = plan(id, process.cwd(), opt(args, "--model")), resume = opt(args, "--resume");
      if (resume) p.argv.push("--resume", resume);
      if (cmd === "argv") out({ ok: true, ...p }); else if (me) hc(["label", me, `velin.role=${id}`], false); // the list badges by it
      if (id === "orchestrator" || catalog().merged.roles?.[id]?.orchestrator) { try { ensureKolega(p.cwd); } catch {} }
      // Node cannot exec: run claude with the terminal and pass its exit code on. Ctrl+C and Ctrl+\ are
      // claude's (the whole process group gets them): with a handler Node does not end and orphan it.
      for (const sig of ["SIGINT", "SIGQUIT", "SIGTSTP"]) process.on(sig, () => {});
      const r = spawnSync(p.argv[0], p.argv.slice(1), { stdio: "inherit", cwd: p.cwd, env: { ...process.env, ...p.env } });
      process.exit(r.status ?? 1);
    }
    const hooks = { approve: approveHook, "no-spawn": noSpawnHook, automode: automode.hook };
    if (cmd === "hook" && hooks[args[0]]) { hooks[args[0]](); process.exit(0); }
    const fn = { agent, roles, prompt, templates, automode: automode.cli }[cmd];
    if (!fn) throw new Fail(`unknown command ${cmd}`, "bad_args");
    out(fn(args));
  } catch (e) {
    out({ ok: false, error: e.message, code: e.code || "error" }, 1);
  }
}

main(process.argv.slice(2));
