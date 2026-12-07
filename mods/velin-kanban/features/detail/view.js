// The detail of a card (Velín's DetailPane): header with id, status chip and close button, the text
// and the log below as Markdown. An id of another card in the text is a link to that card.

import { div } from "gpui-kit";
import { v_flex, h_flex, TextView } from "gpui-base";
import { split, linkify, LINK } from "../../shared/spai-text.js";
import { columnTitle, column, shownTitle, isUser } from "../../model/board.js";

/** what the pane shows for the text of the file of `item` */
export function prepare(item, raw, known) {
  if (raw == null) return { md: "", note: "Soubor úkolu se nepodařilo přečíst." };
  const { meta, body } = split(raw);
  return { md: linkify(body.trim(), known), meta, note: "" };
}

export function detail(t, ctx) {
  const { item, doc, cs, color, open, close } = ctx;
  const chip = (text, bg, fg) => div().flex_none().px(6).h(18).rounded(4).flex().items_center().text_size(11)
    .font_semibold().bg(bg).text_color(fg).child(text);
  const meta = (text) => div().flex_none().text_size(11.5).text_color(t.muted).child(text);
  return v_flex().id("detail").w(400).flex_none().h_full().min_h(0).gap(8).p(10).bg(t.surface)
    .rounded(8).border(1).border_color(t.border)
    .child(h_flex().items_start().gap(8)
      .child(v_flex().flex_1().min_w(0).gap(4)
        .child(h_flex().gap(6).items_center()
          .child(div().flex_none().text_size(13).font_semibold().text_color(t.foreground).child(item.id))
          .child(chip(columnTitle(column(item.status)), color, t.accent_foreground))
          .when(isUser(item), (el) => el.child(div().flex_none().text_size(11).font_semibold().text_color(t.accent).child(":user:"))))
        .child(div().text_size(13).font_semibold().text_color(t.foreground).child(shownTitle(item, cs))))
      .child(div().id("detail-close").flex_none().size(24).rounded(6).flex().items_center().justify_center()
        .cursor_pointer().text_color(t.muted).hover((s) => s.bg(t.hover).text_color(t.foreground))
        .tooltip("Zavřít (Esc)").on_click(close).child("✕")))
    .child(h_flex().gap(10).flex_wrap()
      .child(meta(item.timestamp))
      .when(Boolean(item.type), (el) => el.child(meta(item.type)))
      .when(item.tags.length > 0, (el) => el.child(meta(item.tags.join(" ")))))
    .child(div().h(1).flex_none().bg(t.border))
    .child(v_flex().id("detail-body").flex_1().min_h(0).overflow_y_scrollbar()
      .when(Boolean(doc.note), (el) => el.child(div().text_size(12).text_color(t.dim).child(doc.note)))
      .when(Boolean(doc.md), (el) => el.child(TextView.markdown(`md-${item.id}`, doc.md).selectable(true)
        .text_size(12.5).text_color(t.foreground)
        .on_link_click((url) => { if (url.startsWith(LINK)) open(url.slice(LINK.length)); }))));
}
