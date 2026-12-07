// The board (Velín's BoardPainter + FilterBar): a bar with filters over columns of cards.
// A column is a status; its colour is the role colour Velín gives that status.

import { div } from "gpui-kit";
import { Input } from "gpui-base";
import { v_flex, h_flex } from "gpui-base";
import { columnTitle, shownTitle, isUser, wrap, isCollapsed } from "../../model/board.js";
import { finished, taskTone } from "../../shared/tasks.js";

const COL_W = 236; // the width a column grows to is COL_W + 110; the minimum is 170
const CHARS = 29; // title characters per line, 12.5 px; a card title is cut to 3 lines, so a narrower column only cuts more

/** Velín's BoardPainter.statusColor with the theme's own role names (a fallback for foreign themes) */
export function statusColor(t, key) {
  return {
    inbox: t.velin_run ?? t.accent,
    todo: t.velin_accent ?? t.accent,
    working: t.velin_warn ?? t.blocked,
    waiting: t.velin_search ?? t.accent,
    done: t.velin_ok ?? t.done,
    cancelled: t.muted,
    idea: t.velin_read ?? t.accent,
    note: t.dim,
    other: t.velin_other ?? t.muted,
  }[key] ?? t.muted;
}

function field(t, state, w) {
  return div().w(w).h(26).flex_none().px(6).rounded(6).bg(t.background).border(1).border_color(t.border)
    .text_size(12.5).text_color(t.foreground).flex().items_center().child(Input.new(state));
}

export function bar(t, ctx) {
  const { project, count, total, text, tag, userOnly, toggleUser, refresh, error } = ctx;
  const pill = (id, label, on, action, hint) => div().id(id).flex_none().h(26).px(10).rounded(6).flex().items_center()
    .text_size(12.5).cursor_pointer().tooltip(hint)
    .bg(on ? t.selected : t.background).border(1).border_color(on ? t.accent : t.border)
    .text_color(on ? t.accent : t.foreground).when(on, (el) => el.font_semibold())
    .hover((s) => s.bg(on ? t.selected : t.hover)).on_click(action).child(label);
  return v_flex().flex_none().gap(6).p(8).bg(t.chrome).border_b(1).border_color(t.border)
    .child(h_flex().gap(8).items_center()
      .child(div().flex_none().text_size(13).font_semibold().text_color(t.foreground).child("SPAI Kanban"))
      .child(div().flex_none().text_size(12.5).text_color(t.muted).child(project))
      .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.dim).child("jen ke čtení (bez spai)"))
      .child(div().flex_none().text_size(11.5).text_color(t.muted)
        .child(count === total ? `${total} úkolů` : `${count} z ${total}`)))
    .child(h_flex().gap(8).items_center()
      .child(field(t, text, 240))
      .child(field(t, tag, 130))
      .child(pill("only-user", ":user:", userOnly, toggleUser, "Jen úkoly pro vás (:user:)"))
      .child(pill("reload", "↻", false, refresh, "Načíst znovu"))
      .child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(t.velin_warn ?? t.blocked).child(error ?? "")));
}

function card(t, item, key, color, selected, cs, pick, workers, show) {
  const lines = wrap(shownTitle(item, cs), CHARS, 3);
  return h_flex().id(`c-${item.id}`).w_full().flex_none().rounded(8).overflow_hidden().cursor_pointer()
    .bg(selected ? t.selected : t.surface).border(1).border_color(selected ? t.accent : t.border)
    .hover((s) => s.bg(selected ? t.selected : t.hover))
    .on_click(() => pick(item))
    .child(div().flex_none().w(3).self_stretch().bg(color))
    .child(v_flex().flex_1().min_w(0).gap(3).px(8).py(6)
      .child(h_flex().gap(6).items_center()
        .child(div().flex_1().min_w(0).truncate().text_size(12).font_semibold().text_color(t.foreground).child(item.id))
        .when(isUser(item), (el) => el.child(div().flex_none().text_size(11).font_semibold().text_color(t.accent).child(":user:"))))
      .child(v_flex().children(lines.map((l) => div().truncate().text_size(12.5).text_color(t.foreground).child(l))))
      .when(item.tags.length > 0, (el) => el.child(div().truncate().text_size(11).text_color(t.muted).child(item.tags.join(" "))))
      // the sessions an agent works on this card with: a badge each, a click shows the session (not the card)
      .when(workers.length > 0 && !finished(key), (el) => el.child(h_flex().gap(4).flex_wrap()
        .children(workers.map((w) => div().id(`w-${item.id}-${w.tab}`).max_w_full().truncate().h(16).px(5).rounded(8).flex().items_center()
          .text_size(10).font_semibold().cursor_pointer().border_1().border_color(taskTone(t, "working")).text_color(taskTone(t, "working"))
          .hover((s) => s.opacity(0.8)).tooltip("Ukázat sezení")
          .on_click((_e, cx) => { cx.stop_propagation?.(); show(w.tab); })
          .child(`⚙ ${w.name}`))))));
}

export function columnsView(t, ctx) {
  const { cols, cs, selected, pick, empty, collapsed, toggle, workers, show } = ctx;
  if (!cols.some(([, items]) => items.length) && empty) {
    return div().flex_1().p(16).text_size(12.5).text_color(t.dim).child(empty);
  }
  return h_flex().id("board").flex_1().min_h(0).overflow_x_scrollbar().gap(8).p(8)
    .children(cols.map(([key, items]) => {
      const color = statusColor(t, key);
      if (isCollapsed(key, items.length, collapsed)) {
        return v_flex().id(`col-${key}`).w(44).flex_none().h_full().min_h(0).rounded(8).overflow_hidden()
          .bg(t.chrome).border(1).border_color(t.border).cursor_pointer().tooltip(columnTitle(key))
          .hover((s) => s.bg(t.hover)).on_click(() => toggle(key, false))
          .child(div().h(3).flex_none().bg(color))
          .child(div().h(28).flex_none().flex().items_center().justify_center().text_size(12).text_color(t.muted)
            .child(String(items.length)));
      }
      return v_flex().id(`col-${key}`).flex_1().min_w(170).max_w(COL_W + 110).h_full().min_h(0).rounded(8).overflow_hidden()
        .bg(t.chrome).border(1).border_color(t.border)
        .child(div().h(3).flex_none().bg(color))
        .child(h_flex().h(28).flex_none().px(8).gap(6).items_center()
          .child(div().text_size(12.5).font_semibold().text_color(t.foreground).child(columnTitle(key)))
          .child(div().flex_1().text_size(12).text_color(t.muted).child(String(items.length)))
          .child(div().id(`fold-${key}`).flex_none().px(4).rounded(4).cursor_pointer().text_size(12).text_color(t.muted)
            .tooltip("Sbalit sloupec").hover((s) => s.bg(t.hover)).on_click(() => toggle(key, true)).child("▾")))
        .child(v_flex().id(`list-${key}`).flex_1().min_h(0).overflow_y_scrollbar().gap(6).px(6).pb(6)
          .children(items.map((i) => card(t, i, key, color, selected?.id === i.id, cs, pick, workers?.[i.id.toUpperCase()] ?? [], show))));
    }));
}
