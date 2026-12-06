// The roles as velin-agent sees them (agent/velin-agent.mjs: Velín's layers). Every write goes
// through it too, so the page never writes roles.json or a prompt itself (Velín's RoleLayers and
// PromptFiles are the only writers there; velin-agent is that here).

import { exec, appHome, writeTextFile, readTextFile } from "herdr";

const cli = () => `${appHome()}/velin/agent/velin-agent.mjs`;

/** runs velin-agent with args: its JSON reply, or { ok: false, error } */
export async function call(...args) {
  try {
    const r = await exec("node", [cli(), ...args], { timeout: 20000 });
    const line = (r.stdout || "").trim().split("\n").pop();
    return line ? JSON.parse(line) : { ok: false, error: (r.stderr || "").trim() || "velin-agent neodpověděl" };
  } catch (e) {
    return { ok: false, error: String(e?.message ?? e) };
  }
}

/** a text handed to velin-agent through a file (prompt save / diff) */
async function viaFile(text) {
  const path = `${appHome()}/velin/prompt-draft.md`;
  let old = null;
  try { old = await readTextFile(path); } catch {}
  await writeTextFile(path, text, old);
  return path;
}

export class Store {
  constructor() {
    this.roles = []; // rows of `roles show`
    this.hooks = [];
    this.userFile = "";
    this.error = "";
    this.loaded = false;
  }

  byId(id) {
    return this.roles.find((r) => r.id === id) ?? null;
  }

  async load() {
    const r = await call("roles", "show");
    this.loaded = true;
    if (!r.ok) { this.error = r.error; return false; }
    this.error = "";
    this.roles = r.roles;
    this.hooks = r.hooks ?? [];
    this.userFile = r.user_file;
    return true;
  }

  /** a field of the user layer; null / "" / [] takes it out (the lower layer applies) */
  set(id, field, value) {
    return call("roles", "set", id, field, JSON.stringify(value ?? null));
  }

  action(kind, id) {
    return call("roles", kind, id);
  }

  prompt(id) {
    return call("prompt", "show", id);
  }

  async savePrompt(id, text) {
    return call("prompt", "save", id, await viaFile(text));
  }

  resetPrompt(id) {
    return call("prompt", "reset", id);
  }

  async diff(id, text) {
    return call("prompt", "diff", id, await viaFile(text));
  }

  argv(id) {
    return call("argv", id);
  }
}
