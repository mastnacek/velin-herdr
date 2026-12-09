// The Kolega's notes of this project (Velín's InsightsPopup), opened as a popup with props { project }: open notes
// by status, newest first inside one, `★ SPAI-NNN  title  :tags:  status  date`, the star before a note the person
// has not opened yet; the status is a coloured chip. The resolved ones (done, cancelled) wait in a collapsed
// "Vyřešené" section below (own surface, a count chip), their texts a step quieter.
// A click opens the note's text under its line and marks it as opened (the badge on the Kolega's row counts the
// open ones that are left).
// Velín opens the card in the Kanban; the notes live in the home backlog, which the Kanban of a project does not
// show, so the text is read here.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, props, closeOverlay, checking, spaces, panes, shared, setShared } from "herdr";
import { loadNotes, loadBody, loadSeen, markSeen, projectOf, shouldClose, RESOLVED } from "./shared/insights.js";
import { statusColor, statusBg } from "./shared/status.js";

const STATUS = {
  todo: "úkol", working: "rozpracováno", waiting: "čeká", inbox: "inbox", idea: "nápad", note: "poznámka",
  done: "hotovo", cancelled: "zrušeno",
};

export default class Insights extends View {
  init(_props, cx) {
    // a popup does not take the keyboard when it opens: without the focus Esc goes to the terminal behind it
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.notes = null; // null: loading
    this.seen = [];
    this.error = "";
    this.openId = null;
    this.showDone = false;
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
    // the timer lives in init (one made in render does not run); notes the Kolega writes meanwhile appear here
    // Velín's HoverPopup.poll: every 150 ms close when the pointer is over neither the Kolega's row (shared, set by
    // velin-sessions) nor this popup; "open" tells velin-sessions not to open a second one. The first 300 ms are
    // grace: no hover event has arrived yet. (No setShared on a timer: it re-renders every mod.)
    // Only a popup opened by the row (props.hover) does this; from the palette only Esc and a click beside close it.
    this.hover = Boolean(props()?.hover);
    this.timers = [];
    let awaySince = Date.now() + 300;
    if (this.hover) setShared("velin.hover.open", true);
    if (this.hover) this.timers.push(cx.timer.every(150, () => {
      if (shared("velin.hover.row") || this.popupHover) awaySince = Date.now();
      else if (!this.closed && shouldClose(false, false, Date.now() - awaySince)) { this.closed = true; closeOverlay(props().overlay); }
    }));
    const key = (l) => (l ?? []).map((n) => `${n.id}|${n.status}|${n.timestamp}`).join(";");
    this.timers.push(cx.timer.every(8000, () => cx.spawn(async (cx) => {
      let next, seen;
      if (this.closed) return;
      try { [next, seen] = await Promise.all([loadNotes(project), loadSeen(project)]); } catch { return; } // keep the list
      seen = [...new Set([...seen, ...this.seen])]; // a note opened here may not be written to the file yet
      const changed = key(next) !== key(this.notes) || seen.length !== this.seen.length || this.error !== "";
      this.notes = next; this.seen = seen; this.error = "";
      if (this.openId && !next.some((n) => n.id === this.openId)) this.openId = null;
      if (changed) cx.notify();
    })));
  }

  /** the host closes this copy (Esc, a click beside, the poll): stop the timers, tell velin-sessions */
  close() { this.closed = true; this.timers?.forEach((t) => t.cancel()); if (this.hover) setShared("velin.hover.open", false); }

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
    const list = this.notes ?? [], done = list.filter((n) => RESOLVED.includes(n.status));
    // a chip on the plain surface has no edge of its own: it gets a border
    const chip = (text, fg, bg) => div().flex_none().px(6).h(16).rounded(4).flex().items_center().text_size(10.5)
      .font_semibold().text_color(fg).bg(bg).when(bg === t.surface, (el) => el.border(1).border_color(t.border)).child(text);
    const statusChip = (s) => chip(STATUS[s] ?? s, s === "note" ? t.muted : statusColor(t, s), statusBg(t, s));
    const note = (n) => {
      const open = this.openId === n.id, resolved = RESOLVED.includes(n.status), fresh = !resolved && !this.seen.includes(n.id);
      const sub = t.muted;
      const tags = n.tags.filter((x) => x !== "kolega" && x !== "insight").map((x) => `:${x}:`).join("");
      return v_flex().id(`n-${n.id}`).w_full().min_w(0).gap(4).px(8).py(5).rounded(6)
        .cursor_pointer().hover((s) => s.bg(t.hover)).when(open, (el) => el.bg(t.selected))
        .on_click((_e, cx) => this.pick(n, cx))
        .child(h_flex().w_full().min_w(0).gap(6).items_start().text_size(12.5)
          .child(div().flex_none().w(12).text_color(fresh ? t.velin_spark ?? t.accent : t.dim).child(fresh ? "★" : ""))
          .child(div().flex_none().font_semibold().text_color(resolved ? t.muted : t.accent).child(n.id))
          .child(div().flex_1().min_w(0).text_color(resolved ? t.muted : t.foreground).child(n.title)))
        .child(h_flex().gap(8).pl(18).items_center().text_size(10.5).text_color(t.muted)
          .child(div().flex_1().min_w(0).truncate().child(tags))
          .when(Boolean(n.status), (el) => el.child(statusChip(n.status)))
          .child(div().flex_none().text_color(t.dim).child(String(n.timestamp).slice(0, 10))))
        .when(open, (el) => el.child(v_flex().gap(3).pl(18).pt(4).text_size(12).text_color(sub)
          .children(this.body.split("\n").filter((l) => l.trim()).map((l) => div().child(l)))));
    };
    return v_flex().id("insights").track_focus(this.handle)
      .on_hover((on) => { this.popupHover = on; }).size_full().min_h(0).p(10).gap(6).rounded(8).bg(t.popover)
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
          .children(list.filter((n) => !RESOLVED.includes(n.status)).map(note))
          .when(done.length > 0, (el) => el
            .child(h_flex().id("done-head").items_center().gap(6).px(8).py(6).mt(8).rounded(6).text_size(12)
              .border_t(1).border_color(t.border).bg(t.surface).cursor_pointer().hover((s) => s.bg(t.hover))
              .on_click((_e, cx) => { this.showDone = !this.showDone; cx.notify(); })
              .child(div().flex_none().w(12).text_color(t.accent).child(this.showDone ? "▾" : "▸"))
              .child(div().flex_1().font_semibold().text_color(t.foreground).child("Vyřešené"))
              .child(chip(String(done.length), t.foreground, t.raised ?? t.chrome)))
            .when(this.showDone, (el2) => el2.children(done.map(note))))));
  }
}
