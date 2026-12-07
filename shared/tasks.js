// The SPAI task of an agent: `velin-agent agent start --task SPAI-NNN [--project <repo>]` gives its terminal the
// hc labels velin.task and velin.project. The row of the session shows the task, the popup shows the record.

import { exec } from "herdr";

/** The task an agent's labels name: { id: "SPAI-NNN", project: path | null }, or null. */
export function taskOf(labels) {
  const m = /^SPAI-(\d+)$/i.exec(String(labels?.["velin.task"] ?? "").trim());
  return m ? { id: `SPAI-${m[1]}`, project: labels["velin.project"] || null } : null;
}

/** A finished task needs no line in the session row. */
export const finished = (status) => status === "done" || status === "cancelled";

/** The colour of a status: theme names only, with a fallback for another theme. */
export function taskTone(t, status) {
  return {
    todo: t.muted,
    working: t.accent,
    waiting: t.velin_warn ?? t.blocked,
    done: t.velin_ok ?? t.done,
    cancelled: t.dim,
    idea: t.muted,
    note: t.muted,
  }[status] ?? t.muted;
}

/** The chip with a task id, border and text in the colour of its status (`div` is gpui-kit's, as in git.js). */
export function taskChip(div, t, id, status) {
  const tone = taskTone(t, status);
  return div().flex_none().h(16).px(5).rounded(8).flex().items_center().text_size(10).font_semibold()
    .border_1().border_color(tone).text_color(tone).child(id);
}

/** Whether two folder paths name the same folder: slashes, case and a trailing slash do not matter. */
export function sameFolder(a, b) {
  const norm = (p) => String(p ?? "").replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  return norm(a) !== "" && norm(a) === norm(b);
}

/** The records of tasks shown in rows and headers: `id|project` -> { status, title } | { error }; the caller reloads. */
export class TaskCache {
  constructor() { this.map = {}; }

  static key(id, project) { return `${id}|${project ?? ""}`; }

  get(id, project) { return this.map[TaskCache.key(id, project)]; }

  /** Load `list` ({ id, project }): all of them (`all`), or only those not loaded yet; one load at a time per key. */
  refresh(list, cx, all) {
    const seen = new Set();
    for (const { id, project } of list) {
      const key = TaskCache.key(id, project);
      if (seen.has(key)) continue;
      seen.add(key);
      if (this.map[key]?.loading || (!all && this.map[key])) continue;
      this.map[key] = { ...this.map[key], loading: true };
      cx.spawn(async (cx) => {
        try { const k = await loadTask(id, project); this.map[key] = { status: k.status, title: k.title }; }
        catch (e) { this.map[key] = { error: String(e?.message ?? e) }; }
        cx.notify();
      });
    }
  }
}

/** The last n entries of a record's log. */
export const lastLog = (log, n = 3) => (Array.isArray(log) ? log.slice(-n) : []);

/** The record: { id, status, title, project, body, log } (Czech title and body when there are). */
export async function loadTask(id, project) {
  const r = await exec("spai", ["show", id, ...(project ? ["--project", project] : []), "--json"], { timeout: 20000 });
  if (r.code !== 0) throw new Error((r.stderr || r.stdout || "spai").trim().split("\n")[0]);
  const d = JSON.parse(r.stdout).data;
  return { id, status: d.status, title: d.title_cs || d.title || "", project: d.project || "", body: d.body_cs || d.body || "", log: d.log ?? [] };
}
