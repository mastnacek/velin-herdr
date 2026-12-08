// Shared by the watchers (kolega-watch.mjs, parent-watch.mjs): `hc`, the cache folder, one watcher per
// key, status files. Everything is synchronous on purpose: a watcher is one loop that sleeps.

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, openSync, readSync, closeSync, fstatSync, unlinkSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const CACHE = join(process.env.XDG_CACHE_HOME || join(homedir(), ".cache"), "velin-herdr");

// WATCH_HC (a JSON array, e.g. ["node","fake-hc.mjs"]) replaces `hc` in tests
const HC = process.env.WATCH_HC ? JSON.parse(process.env.WATCH_HC) : ["hc"];
export const hc = (args) => spawnSync(HC[0], [...HC.slice(1), ...args], { encoding: "utf8", windowsHide: true });

export const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
export const readJson = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
export const stateOf = (t) => (typeof t.status === "object" && t.status ? t.status.state : t.status) ?? null;
export const norm = (p) => String(p ?? "").replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
export const inside = (dir, root) => { const d = norm(dir), r = norm(root); return d === r || d.startsWith(`${r}/`); };

/** What the parent is told about a child that went from state prev to state now: "done", "blocked" or null.
 *  mode: parent (both), blocked (BLOCKED, and DONE unless the parent read the child meanwhile: seenAfter), none (nothing). */
export function note(mode, prev, now) {
  if (mode === "none") return null;
  if (now === "blocked" && prev !== "blocked") return "blocked";
  if (prev === "working" && (now === "idle" || now === "done")) return "done";
  return null;
}

/** `agent wait` / `agent read` took the result of a child: remember when (CACHE/seen/<address>). Returns ret. */
export function markSeen(address, ret) {
  try {
    mkdirSync(join(CACHE, "seen"), { recursive: true });
    writeFileSync(join(CACHE, "seen", `${address}.json`), JSON.stringify({ at: Date.now() }));
  } catch {}
  return ret;
}

/** When the parent last took the result of a child (ms), or 0. */
export const seenAt = (address) => Number(readJson(join(CACHE, "seen", `${address}.json`))?.at) || 0;

/** True when the result was taken at or after the finish: a queued DONE is then noise. */
export const seenAfter = (seenMs, finishedMs) => Number(seenMs) >= finishedMs;

/** Show the pane of a terminal in Herdr, when the setting focusOnApproval is not false. Never throws: a convenience. */
export function focusTerminal(address) {
  try {
    if (!address) return;
    const app = process.env.HERDR_APP_HOME || join(homedir(), ".config", "herdr-app");
    if (readJson(join(app, "velin", "settings.json"))?.focusOnApproval === false) return;
    spawnSync("herdr-app", ["do", "pane.focus", "--terminal", address], { encoding: "utf8", windowsHide: true });
  } catch {}
}

/** The live terminals, or null when hc cannot be asked (then conclude nothing). */
export function terminals() {
  const r = hc(["ls", "--json"]);
  if (r.status !== 0) return null;
  try { return JSON.parse(r.stdout || "{}").terminals || []; } catch { return null; }
}

/** The status file the statusline wrote for a terminal: transcript_path, cwd, ... */
export const statusOf = (address) => readJson(join(CACHE, "status", `${address}.json`));

/** One watcher per key: exits the process when another one lives, else takes the lock. */
export function singleton(key) {
  mkdirSync(CACHE, { recursive: true });
  const file = join(CACHE, `${key}.pid`);
  const old = Number(readFileSync(file, { encoding: "utf8", flag: "a+" }).trim());
  if (old && old !== process.pid) { try { process.kill(old, 0); process.exit(0); } catch {} }
  writeFileSync(file, String(process.pid));
  process.on("exit", () => { try { if (readFileSync(file, "utf8") === String(process.pid)) unlinkSync(file); } catch {} });
}

/** All assistant text of the last turn of a Claude Code transcript (since the last real user message). */
export function lastTurnText(path, tail = 524288) {
  let fd;
  try {
    fd = openSync(path, "r");
    const size = fstatSync(fd).size, start = Math.max(0, size - tail);
    const buf = Buffer.alloc(size - start);
    readSync(fd, buf, 0, buf.length, start);
    const out = [];
    const lines = buf.toString("utf8").split("\n");
    for (let i = lines.length - 1; i >= 0; i--) {
      let e; try { e = JSON.parse(lines[i]); } catch { continue; }
      if (e.isSidechain) continue;
      const c = e.message?.content;
      if (e.type === "user" && (typeof c === "string" || (Array.isArray(c) && c.some((b) => b.type === "text")))) break; // the prompt
      if (e.type === "assistant") out.unshift((c || []).filter((b) => b.type === "text").map((b) => b.text).join("\n"));
    }
    return out.join("\n");
  } catch { return ""; } finally { if (fd !== undefined) closeSync(fd); }
}

/** The first line of the last assistant text in a Claude Code transcript (reads only its tail). */
export function lastAnswerLine(path, tail = 262144) {
  let fd;
  try {
    fd = openSync(path, "r");
    const size = fstatSync(fd).size, start = Math.max(0, size - tail);
    const buf = Buffer.alloc(size - start);
    readSync(fd, buf, 0, buf.length, start);
    const lines = buf.toString("utf8").split("\n");
    for (let i = lines.length - 1; i >= 0; i--) {
      let e; try { e = JSON.parse(lines[i]); } catch { continue; } // the first line of a tail may be cut
      if (e.type !== "assistant" || e.isSidechain) continue;
      const text = (e.message?.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
      const line = text.split("\n").map((l) => l.trim()).find(Boolean);
      if (line) return line;
    }
  } catch {} finally { if (fd !== undefined) closeSync(fd); }
  return null;
}
