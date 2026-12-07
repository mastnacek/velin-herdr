// The Markdown of a SPAI record with its structure coloured (keys, steps, paths, commands, ids, prohibitions) in the
// colours of the theme. Shared by the task popup and the Kanban detail.

import { TextView } from "gpui-base";
import { highlightRanges } from "./spai-text.js";

// theme colour names per kind, first one present wins; "47" = ~28 % alpha, "70" = stronger
const KINDS = {
  key: [["accent"], "47"],
  step: [["velin_edit", "warn"], "70"],
  path: [["velin_role_coder", "velin_read", "accent"], "47"],
  command: [["velin_run", "accent"], "47"],
  flag: [["velin_role_advisor", "velin_run", "accent"], "47"],
  id: [["velin_spark", "velin_other", "accent"], "47"],
  deny: [["velin_err", "blocked"], "47"],
  warn: [["velin_warn", "blocked"], "47"],
};
const HEX = /^#[0-9a-f]{6}$/i;

/** TextView of `md` (UTF-16 offsets of ranges are into this very source); opts.onLink gets the clicked url */
export function markdownView(t, id, md, opts = {}) {
  let view = TextView.markdown(id, md).selectable(true).text_size(12.5).text_color(t.foreground);
  const tint = {};
  for (const [kind, [names, alpha]] of Object.entries(KINDS)) {
    const base = names.map((n) => t[n]).find((c) => typeof c === "string" && HEX.test(c));
    if (base) tint[kind] = `${base}${alpha}`;
  }
  for (const r of highlightRanges(md)) if (tint[r.kind]) view = view.highlight_range(r.start, r.end, tint[r.kind]);
  if (opts.onLink) view = view.on_link_click(opts.onLink);
  return view;
}
