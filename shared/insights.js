// The Kolega's notes of a project (Velín's InsightFeed). A note is a SPAI note with the tag `insight` in the
// home backlog; it belongs to a project when its text names a transcript folder of the project (or of one of
// its worktrees), because the Kolega cites the sessions it read: ~/.claude/projects/<folder>/<id>.jsonl.
// Which notes the person has opened is kept per project in ~/.cache/velin-herdr/kolega-seen.json.

import { home, exec, readTextFile, writeTextFile } from "herdr";

/** The folder name Claude Code gives a project: every non-alphanumeric character becomes "-". */
export const mangle = (path) => String(path ?? "").replace(/[^A-Za-z0-9]/g, "-");

/** Whether a note's text names the project's transcript folder or one of its worktrees' folders. */
export function belongs(text, project) {
  const m = mangle(project);
  if (!m) return false;
  const t = String(text ?? "");
  return new RegExp(`${m}(?![A-Za-z0-9])`).test(t) || t.includes(`${m}--claude-worktrees-`);
}

/** Notes newest first: the entries of `spai list` keep their order, but the tests need no spai. */
export const newestFirst = (notes) => [...notes].sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));

/** The statuses of a note the orchestrator has closed. */
export const RESOLVED = ["done", "cancelled"];
const OPEN_ORDER = ["todo", "working", "waiting", "inbox", "idea", "note"];

/** Notes by status (todo, working, waiting, inbox, idea, note, unknown, then the resolved ones), newest first inside one. */
export function byStatus(notes) {
  const rank = (s) => RESOLVED.includes(s) ? OPEN_ORDER.length + 1 + RESOLVED.indexOf(s)
    : OPEN_ORDER.includes(s) ? OPEN_ORDER.indexOf(s) : OPEN_ORDER.length;
  return newestFirst(notes).sort((a, b) => rank(a.status) - rank(b.status)); // the sort is stable: newest first stays
}

/** The project a space works on: the folder of its first session that is not the Kolega's own (a Claude Code folder). */
export function projectOf(space, panes) {
  const tabs = new Set((space?.tabs ?? []).map((tab) => tab.id));
  return panes.find((p) => tabs.has(p.tab) && p.cwd && !/[\\/]\.claude[\\/]projects/.test(p.cwd))?.cwd ?? "";
}

/** How many open (not resolved) notes the person has not opened yet. */
export const unseen = (notes, seen) => notes.filter((n) => !seen.includes(n.id) && !RESOLVED.includes(n.status)).length;

/** Velín's HoverPopup.away: close when the pointer is over neither the row nor the popup; `awayMs` (one poll) rides out row -> popup. */
export const shouldClose = (rowHovered, popupHovered, awayMs) => !rowHovered && !popupHovered && awayMs >= 150;

// -- reading (herdr) -------------------------------------------------------------------------------

const SEEN = () => `${home()}/.cache/velin-herdr/kolega-seen.json`;
const memo = new Map(); // `${project}|${id}|${timestamp}` -> whether the note belongs to the project

/** The notes of a project, by status then newest first: `[{ id, title, timestamp, tags, path, status }]`. */
export async function loadNotes(project, backlog = home()) {
  const r = await exec("spai", ["list", "--tag", "insight", "--project", backlog, "--json"], { timeout: 20000 });
  if (r.code !== 0) throw new Error((r.stderr || r.stdout || "spai").trim().split("\n")[0]);
  const entries = JSON.parse(r.stdout).data.entries ?? [];
  const mine = [];
  for (const e of entries) {
    const key = `${project}|${e.id}|${e.timestamp}`;
    if (!memo.has(key)) {
      let text = "";
      try { text = await readTextFile(e.path); } catch {}
      memo.set(key, belongs(text, project));
    }
    if (!memo.get(key)) continue;
    mine.push({ id: e.id, title: e.title_cs || e.title, timestamp: e.timestamp, tags: e.tags ?? [], path: e.path, status: e.status });
  }
  return byStatus(mine);
}

/** The text of one note (Czech body), for the popup. */
export async function loadBody(id, backlog = home()) {
  const r = await exec("spai", ["show", id, "--project", backlog, "--json"], { timeout: 20000 });
  const d = JSON.parse(r.stdout).data;
  return d.body_cs || d.body || "";
}

export async function loadSeen(project) {
  try { return JSON.parse(await readTextFile(SEEN()))[mangle(project)] ?? []; } catch { return []; } // the key: the same for D:\x and D:/x
}

export async function markSeen(project, id) {
  for (let i = 0; i < 2; i++) {
    let old = null, all = {};
    try { old = await readTextFile(SEEN()); all = JSON.parse(old); } catch {}
    const key = mangle(project), ids = all[key] ?? [];
    if (ids.includes(id)) return;
    try { await writeTextFile(SEEN(), JSON.stringify({ ...all, [key]: [...ids, id] }), old); return; } catch {}
  }
}
