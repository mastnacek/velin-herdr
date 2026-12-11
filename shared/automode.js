// Automode of a project (the orchestrator works without waiting for approvals), for the mods that show it.
// The state is read and written only through `velin-agent automode --json` (agent/automode.mjs), never from render().

import { div } from "gpui-kit";
import { exec, appHome, spaces, panes, window } from "herdr";

const cli = () => `${appHome()}/velin/agent/velin-agent.mjs`;

/** runs `velin-agent automode <args> --json`: its reply, or { ok: false } */
export async function call(...args) {
  try {
    const r = await exec("node", [cli(), "automode", ...args, "--json"], { timeout: 15000 });
    return JSON.parse((r.stdout || "").trim().split("\n").pop());
  } catch { return { ok: false }; }
}

/** the project of a space: the cwd of its terminals, else its folder (null for a remote space) */
export function projectOfSpace(space) {
  if (!space || space.machine) return null;
  const tabs = new Set((space.tabs ?? []).map((x) => x.id));
  return panes().find((p) => tabs.has(p.tab) && p.cwd)?.cwd ?? space.folder ?? null;
}

/** the small bold "A": on = velin_spark on its tint, off = muted (the caller adds id, tooltip and click) */
export function letter(t, on) {
  return div().flex_none().size(16).rounded(4).flex().items_center().justify_center().text_size(10.5)
    .text_color(on ? t.velin_spark ?? t.accent : t.muted)
    .when(on, (el) => el.bg(t.velin_spark_bg ?? t.selected).font_bold())
    .when(!on, (el) => el.hover((st) => st.bg(t.hover)))
    .child("A");
}

/** the automode state of every local space; refresh() once per space (call from init or a timer) */
export class AutoStates {
  constructor() {
    this.map = new Map(); // space id -> { dir, on }
  }

  /** { dir, on } of a space, or null (remote or unknown) */
  of(space) {
    return (space && this.map.get(space.id)) || null;
  }

  start(cx) {
    cx.spawn(() => this.refresh(cx));
    cx.timer.every(3000, () => { if (window()?.visible !== false) cx.spawn(() => this.refresh(cx)); }); // not while hidden
  }

  /** one status call per local space; skipped while a refresh is in flight or a toggle is pending (the A would flicker back) */
  async refresh(cx) {
    if (this.busy) return;
    this.busy = true;
    try {
      const list = spaces().map((s) => ({ id: s.id, dir: projectOfSpace(s) })).filter((s) => s.dir);
      const rows = await Promise.all(list.map(async (s) => {
        const r = await call("status", "--project", s.dir);
        return [s.id, { dir: s.dir, on: Boolean(r.automode) }];
      }));
      const next = new Map(rows);
      if (JSON.stringify([...next]) !== JSON.stringify([...this.map])) { this.map = next; cx.notify(); }
    } finally { this.busy = false; }
  }

  /** switches the project of a space (from a click); a click during a refresh is ignored (a few hundred ms), so no stale reading wins */
  async toggle(space, cx) {
    const cur = this.of(space);
    if (!cur || this.busy) return;
    this.busy = true;
    try {
      const r = await call(cur.on ? "off" : "on", "--project", cur.dir);
      if (r.ok) { this.map.set(space.id, { dir: cur.dir, on: r.automode }); cx.notify(); }
    } finally { this.busy = false; }
  }
}
