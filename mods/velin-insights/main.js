// The Kolega's notes of this project (Velín's InsightsPopup), opened as a popup with props { project }: newest
// first, `★ SPAI-NNN  title  :tags:  date`, the star before a note the person has not opened yet. A click opens
// the note's text under its line and marks it as opened (the badge on the Kolega's row counts the rest).
// Velín opens the card in the Kanban; the notes live in the home backlog, which the Kanban of a project does not
// show, so the text is read here.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, props, closeOverlay, checking, spaces, panes } from "herdr";
import { loadNotes, loadBody, loadSeen, markSeen, projectOf } from "./shared/insights.js";

export default class Insights extends View {
  init(_props, cx) {
    // a popup does not take the keyboard when it opens: without the focus Esc goes to the terminal behind it
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.notes = null; // null: loading
    this.seen = [];
    this.error = "";
    this.openId = null;
    this.body = "";
    if (checking()) return;
    // opened by hand (the palette) there are no props: the project of the shown space
    this.project = props()?.project || projectOf(spaces().find((s) => s.active), panes());
    const project = this.project;
    cx.spawn(async (cx) => {
      try {
        [this.notes, this.seen] = await Promise.all([loadNotes(project), loadSeen(project)]);
      } catch (e) { this.error = String(e?.message ?? e); this.notes = []; }
      cx.notify();
    });
  }

  pick(note, cx) {
    const project = this.project;
    if (this.openId === note.id) { this.openId = null; cx.notify(); return; }
    this.openId = note.id;
    this.body = "Načítám…";
    if (!this.seen.includes(note.id)) { this.seen = [...this.seen, note.id]; markSeen(project, note.id); }
    cx.notify();
    cx.spawn(async (cx) => {
      try { this.body = (await loadBody(note.id)).trim(); } catch (e) { this.body = String(e?.message ?? e); }
      cx.notify();
    });
  }

  render(cx) {
    const t = theme();
    const note = (n) => {
      const open = this.openId === n.id, fresh = !this.seen.includes(n.id);
      const tags = n.tags.filter((x) => x !== "kolega" && x !== "insight").map((x) => `:${x}:`).join("");
      return v_flex().id(`n-${n.id}`).w_full().min_w(0).gap(4).px(8).py(5).rounded(6)
        .cursor_pointer().hover((s) => s.bg(t.hover)).when(open, (el) => el.bg(t.selected))
        .on_click((_e, cx) => this.pick(n, cx))
        .child(h_flex().w_full().min_w(0).gap(6).items_start().text_size(12.5)
          .child(div().flex_none().w(12).text_color(fresh ? t.velin_spark ?? t.accent : t.dim).child(fresh ? "★" : ""))
          .child(div().flex_none().font_semibold().text_color(t.accent).child(n.id))
          .child(div().flex_1().min_w(0).text_color(t.foreground).child(n.title)))
        .child(h_flex().gap(8).pl(18).text_size(10.5).text_color(t.dim)
          .child(div().flex_1().min_w(0).truncate().child(tags))
          .child(div().flex_none().child(String(n.timestamp).slice(0, 10))))
        .when(open, (el) => el.child(v_flex().gap(3).pl(18).pt(4).text_size(12).text_color(t.muted)
          .children(this.body.split("\n").filter((l) => l.trim()).map((l) => div().child(l)))));
    };
    return v_flex().id("insights").track_focus(this.handle).size_full().min_h(0).p(10).gap(6).rounded(8).bg(t.popover)
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(props().overlay); cx.stop_propagation(); } })
      .child(h_flex().items_center().px(4)
        .child(div().flex_none().w(28)) // as wide as "Esc": keeps the title in the middle
        .child(div().flex_1().text_center().text_size(13).font_semibold().text_color(t.foreground).child("Postřehy kolegy k tomuto projektu"))
        .child(div().flex_none().w(28).text_right().text_size(11).text_color(t.dim).child("Esc")))
      .child(div().flex_1().min_h(0).overflow_y_scrollbar()
        .child(v_flex().w_full().gap(2)
          .when(this.notes === null, (el) => el.child(div().p(8).text_color(t.dim).child("Načítám…")))
          .when(Boolean(this.error), (el) => el.child(div().p(8).text_color(t.velin_err ?? t.blocked).child(this.error)))
          .when(this.notes?.length === 0 && !this.error, (el) => el.child(div().p(8).text_color(t.dim).child("Kolega zatím k tomuto projektu nemá žádný postřeh.")))
          .children((this.notes ?? []).map(note))));
  }
}
