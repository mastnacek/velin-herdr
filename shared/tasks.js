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

/** The last n entries of a record's log. */
export const lastLog = (log, n = 3) => (Array.isArray(log) ? log.slice(-n) : []);

/** The record: { id, status, title, project, body, log } (Czech title and body when there are). */
export async function loadTask(id, project) {
  const r = await exec("spai", ["show", id, ...(project ? ["--project", project] : []), "--json"], { timeout: 20000 });
  if (r.code !== 0) throw new Error((r.stderr || r.stdout || "spai").trim().split("\n")[0]);
  const d = JSON.parse(r.stdout).data;
  return { id, status: d.status, title: d.title_cs || d.title || "", project: d.project || "", body: d.body_cs || d.body || "", log: d.log ?? [] };
}
