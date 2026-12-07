// The SPAI record of a session's task, opened as a popup with props { id, project } (from the row of the session
// after the pointer rests on it) or by hand from the palette: then the task of the agent in the shown tab.
// Header: the id, a status chip, the title, the project; the text of the record; the last three log entries.
// It reloads every 2 s while open.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, props, closeOverlay, checking, spaces, agents, terminals } from "herdr";
import { taskOf, loadTask, lastLog } from "./shared/tasks.js";

// the colour of a status: theme names only, with a fallback for another theme
const TONE = (t) => ({
  todo: t.muted,
  working: t.accent,
  waiting: t.velin_warn ?? t.blocked,
  done: t.velin_ok ?? t.done,
  cancelled: t.dim,
  idea: t.muted,
  note: t.muted,
});

export default class Task extends View {
  init(_props, cx) {
    // a popup does not take the keyboard when it opens: without the focus Esc goes to the terminal behind it
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.task = null; // null: loading
    this.error = "";
    this.none = false;
    if (checking()) return;
    this.ref = props()?.id ? { id: props().id, project: props().project || null } : this.ofShownTab();
    if (!this.ref) { this.none = true; return; }
    this.reload(cx);
    cx.timer.every(2000, (cx) => this.reload(cx));
  }

  /** opened by hand (the palette): the task of the agent in the shown tab */
  ofShownTab() {
    const tab = spaces().find((s) => s.active)?.tabs.find((x) => x.active);
    const agent = tab && agents().find((a) => a.tab === tab.id);
    return agent ? taskOf(terminals().find((k) => k.address === agent.address)?.labels) : null;
  }

  reload(cx) {
    if (this.busy) return;
    this.busy = true;
    cx.spawn(async (cx) => {
      try { this.task = await loadTask(this.ref.id, this.ref.project); this.error = ""; }
      catch (e) { this.error = String(e?.message ?? e); }
      this.busy = false;
      cx.notify();
    });
  }

  render(cx) {
    const t = theme();
    const k = this.task;
    const tone = k ? TONE(t)[k.status] ?? t.muted : t.muted;
    const project = (k?.project || this.ref?.project || "").split(/[\\/]/).filter(Boolean).pop();
    return v_flex().id("task").track_focus(this.handle).size_full().min_h(0).p(10).gap(6).rounded(8).bg(t.popover)
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(props().overlay); cx.stop_propagation(); } })
      .child(h_flex().items_center().px(4)
        .child(div().flex_none().w(28)) // as wide as "Esc": keeps the title in the middle
        .child(div().flex_1().text_center().text_size(13).font_semibold().text_color(t.foreground).child("Záznam úkolu sezení"))
        .child(div().flex_none().w(28).text_right().text_size(11).text_color(t.dim).child("Esc")))
      .when(this.none, (el) => el.child(div().p(8).text_color(t.dim).child("Sezení nemá úkol SPAI.")))
      .when(Boolean(this.error), (el) => el.child(div().p(8).text_color(t.velin_err ?? t.blocked).child(this.error)))
      .when(!this.none && !k && !this.error, (el) => el.child(div().p(8).text_color(t.dim).child("Načítám…")))
      .when(Boolean(k), (el) => el
        .child(h_flex().w_full().min_w(0).gap(8).items_center().px(4).text_size(12.5)
          .child(div().flex_none().font_semibold().text_color(t.accent).child(k.id))
          .child(div().flex_none().h(18).px(6).rounded(9).flex().items_center().text_size(10.5).font_semibold()
            .border_1().border_color(tone).text_color(tone).child(String(k.status ?? "").toUpperCase()))
          .child(div().flex_1().min_w(0).truncate().font_semibold().text_color(t.foreground).child(k.title))
          .child(div().flex_none().text_size(11).text_color(t.dim).child(project ?? "")))
        .child(div().flex_1().min_h(0).overflow_y_scrollbar()
          .child(v_flex().w_full().gap(3).px(4).text_size(12).text_color(t.muted)
            .children(k.body.split("\n").filter((l) => l.trim()).map((l) => div().child(l)))
            .when(lastLog(k.log).length > 0, (e) => e.child(v_flex().gap(2).mt(8).pt(6).border_t(1).border_color(t.border)
              .text_size(11).text_color(t.dim)
              .children(lastLog(k.log).map((l) => div().child(typeof l === "string" ? l : [l.time, l.text].filter(Boolean).join("  ")))))))));
  }
}
