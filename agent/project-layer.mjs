// Velín's per-project roles layer (Velín LayerFiles.projectFile / Roles.forProject): <Velín folder>/projects/<key>/roles.json,
// laid over bundled < repo < user. Pure helpers; velin-agent.mjs decides which project.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, dirname, basename, resolve } from "node:path";

const isMap = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

/** two plain objects merge key by key (recursively, null removes the key), anything else replaces whole (Velín LayerFiles) */
function deep(base, over) {
  if (!isMap(base) || !isMap(over)) return over;
  const res = { ...base };
  for (const [k, v] of Object.entries(over)) {
    if (v === null) delete res[k]; else res[k] = deep(base[k], v);
  }
  return res;
}

/** roles merged per role and field (maps key by key); null removes; other top-level keys merge like maps */
export function merge(base, over) {
  const res = { ...base };
  for (const [k, v] of Object.entries(over || {})) {
    if (k === "roles") {
      const roles = { ...base.roles };
      for (const [r, fields] of Object.entries(v || {})) {
        if (fields === null) delete roles[r]; else roles[r] = deep(roles[r] ?? {}, fields);
      }
      res.roles = roles;
    } else if (v === null) delete res[k];
    else res[k] = deep(base[k], v);
  }
  return res;
}

/** the folder name of a project in <Velín folder>/projects: readable tail of host_path + 6 bytes of SHA-256 of "host\npath" */
export function projectKey(host, path) {
  const p = path.replace(/\\/g, "/");
  const readable = ((host ? `${host}_` : "") + p).replace(/[^A-Za-z0-9._-]+/g, "_");
  return `${readable.slice(-60)}-${createHash("sha256").update(`${host}\n${p}`, "utf8").digest("hex").slice(0, 12)}`;
}

/** the main checkout of a folder: for a worktree the parent of the git common dir, else the toplevel, else the folder */
export function mainCheckout(folder) {
  const git = (...a) => {
    const r = spawnSync("git", ["-C", folder, ...a], { encoding: "utf8", windowsHide: true });
    return r.status === 0 ? r.stdout.trim() : "";
  };
  const common = git("rev-parse", "--git-common-dir");
  if (common && basename(resolve(folder, common)) === ".git") return dirname(resolve(folder, common));
  return git("rev-parse", "--show-toplevel") || resolve(folder);
}

/** settings sources for an agent in `cwd`: a worktree may carry an untracked settings.local.json, so it never loads "local" */
export function settingSources(cwd, listed) {
  const git = (a) => {
    const r = spawnSync("git", ["-C", cwd, "rev-parse", a], { encoding: "utf8", windowsHide: true });
    return r.status === 0 ? resolve(cwd, r.stdout.trim()).toLowerCase() : "";
  };
  if (git("--git-dir") === git("--git-common-dir")) return listed?.length ? listed : null; // a subfolder is not a worktree
  return (listed?.length ? listed : ["user", "project", "local"]).filter((s) => s !== "local");
}

/** the layer of a local project folder: { layer } (empty when there is no file) or { layer: {}, problem } when unreadable or invalid */
export function projectLayer(velinHome, folder) {
  const file = join(velinHome, "projects", projectKey("", resolve(folder)), "roles.json");
  let text;
  try { text = readFileSync(file, "utf8"); } catch (e) {
    return e.code === "ENOENT" ? { layer: {}, file } : { layer: {}, file, problem: `${file}: ${e.message}` };
  }
  try {
    const layer = JSON.parse(text);
    if (layer && typeof layer === "object" && !Array.isArray(layer)) return { layer, file };
    return { layer: {}, file, problem: `${file}: not a JSON object` };
  } catch (e) { return { layer: {}, file, problem: `${file}: ${e.message}` }; }
}
