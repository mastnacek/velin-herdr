// Shared by every mod (install.sh copies it): the controls of Velín's forms (settings dialog, the
// Agents page), so they look the same everywhere. Colours only from the theme (t = theme()).

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";

/** a titled block of rows */
export function section(t, title, rows, extra = null) {
  return v_flex().gap(2)
    .child(h_flex().items_end()
      .child(div().flex_1().pt(10).pb(4).text_size(10.5).font_semibold().text_color(t.dim).child(title))
      .when(Boolean(extra), (el) => el.child(div().pb(4).child(extra))))
    .child(v_flex().rounded(8).border(1).border_color(t.border).bg(t.surface).children(rows));
}

/** a setting: the name and its hint, the control on the right (a switch, a mark) or under the text
 *  (a choice of several, a field), so a form reads the same at any width */
export function row(t, id, label, hint, control, last = false, below = false) {
  const text = v_flex().flex_1().min_w(0).gap(1)
    .child(div().text_size(12.5).text_color(t.foreground).child(label))
    .when(Boolean(hint), (el) => el.child(div().text_size(11).text_color(t.muted).child(hint)));
  return v_flex().id(id).px(12).py(8).gap(7)
    .when(!last, (el) => el.border_b(1).border_color(t.border))
    .child(below ? text : h_flex().gap(12).items_center().child(text).child(control))
    .when(below && Boolean(control), (el) => el.child(h_flex().min_w(0).child(control)));
}

/** a switch: the track in the accent when on */
export function toggle(t, id, on, action, enabled = true) {
  return div().id(id).flex_none().w(34).h(18).rounded(9).p(2).flex().items_center()
    .bg(on ? t.accent : t.border).when(on, (el) => el.justify_end())
    .when(!enabled, (el) => el.opacity(0.4))
    .when(enabled, (el) => el.cursor_pointer().on_click((e, cx) => { cx.stop_propagation?.(); action(e, cx); }))
    .child(div().size(14).rounded(7).bg(on ? t.accent_foreground : t.muted));
}

/** a segmented choice of [value, label]: the chosen one on the theme's selection */
export function choices(t, id, items, value, pick, enabled = true) {
  return h_flex().flex_none().flex_wrap().gap(2).p(2).rounded(6).bg(t.chrome).border(1).border_color(t.border)
    .when(!enabled, (el) => el.opacity(0.4))
    .children(items.map(([v, label]) => {
      const on = v === value;
      return div().id(`${id}-${v === "" ? "default" : v}`).px(8).h(22).flex().items_center().rounded(4).text_size(11.5)
        .bg(on ? t.selected : t.chrome).text_color(on ? t.foreground : t.muted).when(on, (el) => el.font_semibold())
        .when(enabled && !on, (el) => el.cursor_pointer().hover((s) => s.bg(t.hover)).on_click((e, cx) => pick(v, cx)))
        .child(label);
    }));
}

/** a button; primary = the accent, spark = the second accent (an action that starts something) */
export function button(t, id, label, action, { primary = false, spark = false, enabled = true, hint = null } = {}) {
  const bg = spark ? t.velin_spark ?? t.accent : primary ? t.accent : t.raised;
  const fg = spark || primary ? t.accent_foreground : t.foreground;
  return div().id(id).flex_none().h(26).px(10).flex().items_center().rounded(6).text_size(11.5)
    .when(primary || spark, (el) => el.font_semibold())
    .bg(bg).border(1).border_color(primary || spark ? bg : t.border).text_color(fg)
    .when(!enabled, (el) => el.opacity(0.45))
    .when(enabled, (el) => el.cursor_pointer().hover((s) => (primary || spark ? s.opacity(0.85) : s.bg(t.hover))).on_click(action))
    .when(Boolean(hint), (el) => el.tooltip(hint))
    .child(label);
}

/** a frame for an Input / Textarea element */
export function field(t, el, width = null) {
  return div().h(26).px(6).flex().items_center().rounded(5).border(1).border_color(t.border).bg(t.chrome)
    .when(width !== null, (d) => d.w(width)).when(width === null, (d) => d.flex_1().min_w(0))
    .child(el);
}
