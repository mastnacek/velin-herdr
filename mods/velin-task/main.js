// The SPAI record of a session's task, opened as a popup with props { id, project } (from the row of the session
// after the pointer rests on it) or by hand from the palette: then the task of the agent in the shown tab.
// Header: the id, a status chip, the title, the project; the text of the record; the last three log entries.
// It reloads every 2 s while open.

import { View, div } from "gpui-kit";
import { v_flex, h_flex, TextView } from "gpui-base";
import { theme, props, closeOverlay, checking, spaces, agents, terminals } from "herdr";
import { taskOf, loadTask, lastLog } from "./shared/tasks.js";
import { parseHead, bodyOf, hardBreaks, linkify, LINK } from "./shared/spai-text.js";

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
    this.timer = cx.timer.every(2000, (cx) => this.reload(cx));
  }

  /** the host closes this copy: stop the reload */
  close() { this.timer?.cancel(); this.closed = true; }

  /** opened by hand (the palette): the task of the agent in the shown tab */
  ofShownTab() {
    const tab = spaces().find((s) => s.active)?.tabs.find((x) => x.active);
    const agent = tab && agents().find((a) => a.tab === tab.id);
    return agent ? taskOf(terminals().find((k) => k.address === agent.address)?.labels) : null;
  }

  reload(cx) {
    if (this.busy || this.closed) return;
    this.busy = true;
    const ref = this.ref;
    cx.spawn(async (cx) => {
      let task = null, error = "";
      try { task = await loadTask(ref.id, ref.project); } catch (e) { error = String(e?.message ?? e); }
      this.busy = false;
      if (ref === this.ref) { this.task = task; this.error = error; } // a link was followed meanwhile: drop it
      cx.notify();
    });
  }

  /** a link to another record: show it in this popup (the project stays) */
  follow(id, cx) {
    this.ref = { id, project: this.ref.project };
    this.task = null;
    this.error = "";
    this.busy = false;
    this.reload(cx);
    cx.notify();
  }

  render(cx) {
    const t = theme();
    const k = this.task;
    const tone = k ? TONE(t)[k.status] ?? t.muted : t.muted;
    const project = (k?.project || this.ref?.project || "").split(/[\\/]/).filter(Boolean).pop();
    // the SPAI line of the record becomes chips; a record without one is shown whole
    const head = k ? parseHead(String(k.body).split(/\r?\n/, 1)[0]) : null;
    const md = k ? bodyOf(k.body).trim() : "";
    const known = new Set(k ? String(k.body).match(/\bSPAI-\d+\b/g) ?? [] : []);
    const chip = (text, color, border) => div().flex_none().h(18).px(6).rounded(9).flex().items_center().text_size(10.5)
      .text_color(color).when(Boolean(border), (el) => el.border_1().border_color(border)).child(text);
    const prio = head && { high: [t.velin_warn ?? t.blocked, "vysoká"], medium: [t.accent, "střední"], low: [t.dim, "nízká"] }[head.priority];
    const chips = head ? [
      prio ? chip(`! ${prio[1]}`, prio[0], prio[0]) : null,
      ...head.tags.map((x) => chip(x, t.muted, t.border)),
      head.deadline ? chip(`@ ${head.deadline}`, t.dim) : null,
    ].filter(Boolean) : [];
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
        .when(chips.length > 0, (e) => e.child(h_flex().w_full().min_w(0).gap(6).px(4).items_center().flex_wrap().children(chips)))
        .child(div().flex_1().min_h(0).overflow_y_scrollbar()
          .child(v_flex().w_full().gap(6).px(4)
            .child(TextView.markdown(`md-${k.id}`, linkify(hardBreaks(md), known)).selectable(true).text_size(12.5).text_color(t.foreground)
              .on_link_click((url) => { if (url.startsWith(LINK)) this.follow(url.slice(LINK.length), cx); }))
            .when(lastLog(k.log).length > 0, (e) => e.child(v_flex().gap(2).mt(4).pt(6).border_t(1).border_color(t.border)
              .text_size(11).text_color(t.dim)
              .children(lastLog(k.log).map((l) => typeof l === "string" ? div().child(l)
                : h_flex().gap(6).min_w(0).child(div().child([l.time, l.text].filter(Boolean).join("  ")))
                  .when(Boolean(l.source), (x) => x.child(div().flex_none().italic().child(l.source))))))))));
  }
}
