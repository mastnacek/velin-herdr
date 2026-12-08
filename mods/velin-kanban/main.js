// Velín's SPAI Kanban (features/kanban) as a Herdr mod, read-only: the board of the backlog of the
// shown project (<folder>/docs/spai/.index.json) and the detail of a card. It sits in the centre stack
// of the layout beside the chat; the SPAI Kanban tab above the centre (velin-centre) shows it, Esc goes back to the chat.
// Wiring only: the rules are in model/, the parts in features/.

import { View, div } from "gpui-kit";
import { v_flex, h_flex, InputState } from "gpui-base";
import { spaces, panes, agents, terminals, theme, run, checking } from "herdr";
import { taskOf, sameFolder } from "./shared/tasks.js";
import { glass } from "./shared/settings.js";
import { columns, column } from "./model/board.js";
import { Loader } from "./features/board/loader.js";
import { bar, columnsView } from "./features/board/view.js";
import { statusColor } from "./shared/status.js";
import { detail, prepare } from "./features/detail/view.js";
import { showCentre } from "./shared/layout.js";


export default class Kanban extends View {
  init(_props, cx) {
    this.userOnly = false;
    // the person's own fold choices per column key (true folded, false open); untouched columns have none
    try { this.collapsed = JSON.parse(localStorage.getItem("collapsed") ?? "{}"); } catch { this.collapsed = {}; }
    this.selected = null; // the open card (an entry of the list)
    this.doc = null; // its prepared text
    this.focus = cx.focus_handle();
    this.text = InputState.new({ placeholder: "Hledat (id, titulek, stav, tagy)" });
    this.tag = InputState.new({ placeholder: "Tag" });
    for (const s of [this.text, this.tag]) s.on("change", (_e, cx) => cx.notify());
    this.loader = new Loader(() => this.changed());
    this.cx = cx; // the one of init: a task started from render() does not run (see AGENTS.md)
    if (checking()) return;
    this.follow(cx);
    // which project is shown can change by a click anywhere (tab, space, `cd`): a cheap check, no redraw unless it changed
    cx.timer.every(1000, (cx) => this.follow(cx));
  }

  /** the project of the shown tab: the cwd of its terminals, then the folder of the space */
  follow(cx) {
    const space = spaces().find((s) => s.active);
    const tab = space?.tabs.find((x) => x.active)?.id;
    const here = panes().filter((p) => p.tab === tab && p.cwd).map((p) => p.cwd);
    if (this.loader.show(cx, [...new Set([...here, space?.folder].filter(Boolean))], space?.machine ?? null)) cx.notify();
  }

  changed() {
    // the open card follows the list: gone = closes, else its text is read again
    if (this.selected) {
      const now = this.loader.items.find((i) => i.id === this.selected.id);
      if (!now && this.loader.loaded) this.close();
      else if (now) { this.selected = now; this.loadDetail(now); }
    }
    this.cx?.notify();
  }

  loadDetail(item) {
    this.cx.spawn(async (cx) => {
      const raw = await this.loader.file(item);
      if (this.selected?.id !== item.id) return;
      this.doc = prepare(item, raw, new Set(this.loader.items.map((i) => i.id)));
      cx.notify();
    });
  }

  pick(item) {
    this.selected = item;
    this.doc = null;
    this.focus.focus();
    this.loadDetail(item);
    this.cx.notify();
  }

  fold(key, value) {
    this.collapsed = { ...this.collapsed, [key]: value };
    localStorage.setItem("collapsed", JSON.stringify(this.collapsed));
    this.cx.notify();
  }

  close() {
    this.selected = null;
    this.doc = null;
    this.cx?.notify();
  }

  key(e) {
    if (e.keystroke !== "escape") return;
    if (this.selected) this.close();
    else showCentre(run, "chat");
  }

  /** the sessions working on tasks of the shown board: card id (upper case) -> [{ name, tab }] */
  workers() {
    const root = this.loader.dir.replace(/\/docs\/spai$/, "");
    const tabs = spaces().flatMap((s) => s.tabs);
    const map = {};
    for (const k of terminals()) {
      const task = taskOf(k.labels);
      const tab = task && agents().find((a) => a.address === k.address)?.tab;
      if (!tab || !sameFolder(task.project, root)) continue;
      (map[task.id.toUpperCase()] ??= []).push({ name: k.name || tabs.find((x) => x.id === tab)?.name || task.id, tab });
    }
    return map;
  }

  render(cx) {
    const t = theme();
    const space = spaces().find((s) => s.active);
    const f = { text: this.text.value(), tag: this.tag.value(), userOnly: this.userOnly };
    const cols = columns(this.loader.items, f, this.loader.cs);
    const count = cols.reduce((n, [, items]) => n + items.length, 0);
    const color = this.selected ? statusColor(t, column(this.selected.status)) : t.accent;
    const empty = !this.loader.loaded ? "Načítám…" : this.loader.error || (count ? "" : "Žádný úkol neodpovídá filtru.");
    return v_flex().id("kanban").size_full().bg(glass(t.chrome)).p(0).track_focus(this.focus)
      .on_key_down((e) => this.key(e))
      .child(bar(t, {
        project: this.loader.project || space?.name || "", count, total: this.loader.items.length, text: this.text, tag: this.tag,
        userOnly: this.userOnly, toggleUser: () => { this.userOnly = !this.userOnly; cx.notify(); },
        refresh: () => { this.loader.dir && this.loader.read(this.loader.gen, null).then(() => cx.notify()); },
        error: this.loader.items.length ? this.loader.error : "",
      }))
      .child(h_flex().flex_1().min_h(0).gap(0)
        .child(columnsView(t, {
          cols, cs: this.loader.cs, selected: this.selected, pick: (i) => this.pick(i),
          workers: this.workers(),
          show: (tab) => { run("tab.select", { id: tab }); showCentre(run, "chat"); },
          collapsed: this.collapsed, toggle: (key, value) => this.fold(key, value),
          empty: this.loader.items.length ? empty && count === 0 ? empty : "" : empty,
        }))
        .when(Boolean(this.selected), (el) => el.child(div().flex_none().h_full().p(8).pl(0).child(detail(t, {
          item: this.selected, doc: this.doc ?? { md: "", note: "Načítám…" }, cs: this.loader.cs, color,
          open: (id) => { const i = this.loader.items.find((x) => x.id === id); if (i) this.pick(i); },
          close: () => this.close(),
        })))));
  }
}
