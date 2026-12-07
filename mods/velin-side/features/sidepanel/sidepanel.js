// Slice sidepanel (Velín's features/sidepanel): the column beside the conversation without the robot.
// Context ("◔ Kontext 23 %", a bar green < 60 %, amber < 80 %, red; "46k / 200k tokenů"), plan usage
// (5h / 7d, green < 70 %, amber < 90 %, red, "↻ 2h13m"), info (model, effort, session, cost, lines),
// MCP servers and skills (foldable). Folder and git are in the session header, as in Velín.
// Data: the statusline JSON (context, limits, info) and session.js (MCP, skills, from the transcript).
// The slice imports no other slice.

import { div, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { until, kilo } from "../../shared/format.js";
import { toolKind, KIND_LABEL } from "../../shared/agent.js";

// Velín's roles (themes/velin-*.json), else Herdr's nearest names.
const err = (t) => t.velin_err ?? t.ansi1;
const warn = (t) => t.velin_warn ?? t.ansi3;
const ok = (t) => t.velin_ok ?? t.done;

const EFFORT = { low: "nízké", medium: "střední", high: "vysoké", xhigh: "velmi vysoké", max: "maximální" };
const MCP_MARK = { ok: ["✓", "velin_ok"], auth: ["○", "dim"], pending: ["…", "muted"], failed: ["✕", "velin_err"] };
const MCP_HINT = { ok: "Připojen", auth: "Čeká na přihlášení", pending: "Připojuje se", failed: "Nepřipojil se" };

function bar(t, percent, color) {
  const p = Math.max(0, Math.min(100, percent ?? 0));
  return div().w_full().h(7).rounded(4).bg(t.border).child(div().h_full().rounded(4).bg(color).w(`${p}%`));
}

/**
 * context use: hidden before the first message. Claude Code's numbers as they are, never recomputed:
 * - from the statusline, used_percentage counts against the auto-compact window (like /context; ~400K on
 *   current 1M models, /autocompact), so the percent says "do zhuštění" and the tokens show the full window;
 * - from the transcript only (no statusline yet), the auto-compact window isn't known: the percent is of the
 *   full window and says so ("z 1M").
 */
export function context(t, ctx) {
  if (!ctx) return null;
  const compact = ctx.source !== "transcript";
  const pct = compact ? ctx.used_percentage ?? 0 : (100 * (ctx.total_input_tokens ?? 0)) / (ctx.context_window_size || 1);
  const color = pct >= 80 ? err(t) : pct >= 60 ? warn(t) : ok(t);
  const size = kilo(ctx.context_window_size);
  return v_flex().gap(4)
    .child(h_flex().id("ctx-head").gap(6).items_baseline()
      .tooltip(compact
        ? "Podíl z okna automatického zhuštění, jako /context v Claude Code (velikost nastavuje /autocompact)."
        : `Podíl z celého okna ${size}. Okno zhuštění přijde se statusline Claude Code.`)
      .child(div().font_semibold().text_size(13).text_color(color).child(`◔ Kontext ${Math.round(pct)} %`))
      .child(div().text_color(t.dim).child(compact ? "do zhuštění" : `z ${size}`)))
    .child(bar(t, pct, color))
    .child(div().text_color(t.muted).child(`${kilo(ctx.total_input_tokens)} tokenů · okno ${size}`));
}

function limit(t, label, l) {
  if (!l) return null;
  const pct = Math.round(l.used_percentage ?? 0);
  const color = pct >= 90 ? err(t) : pct >= 70 ? warn(t) : ok(t);
  return v_flex().gap(4)
    .child(h_flex().gap(8).text_color(t.muted)
      .child(`${label} ${pct} %`)
      .when(Boolean(l.resets_at), (el) => el.child(div().text_color(t.dim).child(`↻ ${until(l.resets_at)}`))))
    .child(bar(t, pct, color));
}

/** plan usage, per known window */
export function limits(t, rl) {
  return rl ? [limit(t, "5h", rl.five_hour), limit(t, "7d", rl.seven_day)].filter(Boolean) : [];
}

/** model, effort, session, cost, lines */
export function info(t, s) {
  if (!s) return null;
  return v_flex().gap(1).text_color(t.muted)
    .child(div().text_color(t.foreground).child(s.model?.display_name ?? ""))
    .when(Boolean(s.effort?.level), (e) => e.child(div().child(`effort ${EFFORT[s.effort.level] ?? s.effort.level}`)))
    .child(div().child(`relace ${(s.session_id ?? "").slice(0, 8)}`))
    .when(s.cost?.total_cost_usd != null, (e) => e.child(div().child(`cena ${s.cost.estimated ? "≈" : "~"}$${s.cost.total_cost_usd.toFixed(3)}`)))
    .when(Boolean(s.cost?.total_lines_added || s.cost?.total_lines_removed), (e) => e.child(h_flex().gap(6)
      .child(div().text_color(ok(t)).child(`+${s.cost.total_lines_added ?? 0}`))
      .child(div().text_color(err(t)).child(`−${s.cost.total_lines_removed ?? 0}`))
      .child(div().child("řádků"))));
}

/** MCP servers: "MCP 6 ✓ 9 přihlásit", the list when open; fold(id) gives the click handler */
export function mcp(t, list, open, fold) {
  if (!list?.length) return null;
  const count = (state) => list.filter((m) => m.state === state).length;
  const okN = count("ok"), auth = count("auth"), failed = count("failed");
  return v_flex().gap(2)
    .child(h_flex().id("mcp-head").gap(8).items_center().cursor_pointer().on_click(fold("mcp"))
      .child(div().text_color(t.dim).child(open ? "▾" : "▸"))
      .child(div().font_semibold().text_color(t.foreground).child("MCP"))
      .child(div().text_color(ok(t)).child(`${okN} ✓`))
      .when(failed > 0, (el) => el.child(div().text_color(err(t)).child(`${failed} ✕`)))
      .when(auth > 0, (el) => el.child(div().text_color(t.dim).child(`${auth} přihlásit`))))
    .when(open, (el) => el.children(list.map((m) => {
      const [mark, color] = MCP_MARK[m.state] ?? ["?", "muted"];
      return h_flex().gap(6).min_w(0).text_color(m.state === "ok" ? t.foreground : t.muted).tooltip(MCP_HINT[m.state] ?? m.state)
        .child(div().flex_none().text_color(t[color] ?? t.muted).child(mark))
        .child(div().truncate().child(m.name));
    })));
}

/** skills: "Skilly 49 2 použity", used ones first when open */
export function skills(t, sk, open, fold) {
  if (!sk?.count) return null;
  const usedMap = sk.used ?? {};
  const used = Object.entries(usedMap).sort((a, b) => b[1] - a[1]);
  const n = used.length;
  return v_flex().gap(2)
    .child(h_flex().id("skills-head").gap(8).items_center().cursor_pointer().on_click(fold("skills"))
      .child(div().text_color(t.dim).child(open ? "▾" : "▸"))
      .child(div().font_semibold().text_color(t.foreground).child("Skilly"))
      .child(div().text_color(t.muted).child(String(sk.count)))
      .when(n > 0, (el) => el.child(div().text_color(t.accent).child(`${n} ${n === 1 ? "použit" : n < 5 ? "použity" : "použito"}`))))
    .when(open, (el) => el
      .children(used.map(([name, k]) => h_flex().gap(6).min_w(0)
        .child(div().flex_none().text_color(t.accent).child("●"))
        .child(div().truncate().text_color(t.foreground).child(name))
        .child(div().flex_none().text_color(t.dim).child(`${k}×`))))
      .children((sk.names ?? []).filter((x) => !(x in usedMap)).map((name) => h_flex().gap(6).min_w(0)
        .child(div().flex_none().text_color(t.dim).child("·"))
        .child(div().truncate().text_color(t.muted).child(name)))));
}

// Velín's kinds of action: their icon (Lucide) and the order of the turn's bar.
const KIND_ICON = {
  edit: "mods/workspace-chrome/square-pen.svg",
  read: "mods/workspace-chrome/file-text.svg",
  search: "mods/workspace-chrome/search.svg",
  run: "mods/workspace-chrome/terminal.svg",
  other: "mods/velin-side/shared/icons/sparkles.svg",
};
const KINDS = ["edit", "read", "search", "run", "other"];
const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

const kindColor = (t, k) => t[`velin_${k}`] ?? t.muted;
const kindBg = (t, k) => t[`velin_${k}_bg`] ?? t.raised;

/** a short age: "teď", "40 s", "12 min", "2 h" */
function age(ms, now) {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 10) return "teď";
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  return `${Math.floor(s / 3600)} h`;
}

/** the ring around the icon of a running action: it breathes */
const pulse = (t, k) => div().absolute().top(-3).left(-3).size(32).rounded(10).border(2).border_color(kindColor(t, k))
  .loop("opacity", { from: 0.9, to: 0.1, period: 1400 });

function icon(t, k, size, box) {
  return div().flex_none().size(box).rounded(box >= 24 ? 8 : 6).flex().items_center().justify_center().bg(kindBg(t, k))
    .child(svg(KIND_ICON[k]).size(size).text_color(kindColor(t, k)));
}

const status = (t, x, now) => x.error
  ? div().flex_none().text_size(11).font_semibold().text_color(t.velin_err ?? t.ansi1).tooltip("Nástroj skončil chybou").child("✕")
  : div().flex_none().text_size(10.5).text_color(t.dim).child(age(x.at, now));

/**
 * The agent's actions under the robot, in Velín's colours of a kind (edit, read, search, run, other):
 * the turn as a bar split by kind with counts; the newest action as a card (kind, tool, what it worked on,
 * the command's description; a breathing ring while it runs); then the earlier ones as a timeline, those of
 * the previous turns faded under a divider. From the transcript (model/transcript.js).
 */
export function actions(t, a, working, now = Date.now()) {
  if (!a?.recent?.length) return null;
  const counts = {};
  for (const name of a.turn ?? []) { const k = toolKind(name); counts[k] = (counts[k] ?? 0) + 1; }
  const total = a.turn?.length ?? 0;
  const kinds = KINDS.filter((k) => counts[k]);
  const head = h_flex().gap(8).items_center()
    .child(div().flex_1().text_size(11).font_semibold().text_color(t.dim).child(total ? `TENTO TAH · ${total}` : "POSLEDNÍ AKCE"))
    .children(kinds.map((k) => h_flex().id(`cnt-${k}`).gap(3).items_center().text_size(11).text_color(kindColor(t, k)).tooltip(KIND_LABEL[k])
      .child(svg(KIND_ICON[k]).size(11).text_color(kindColor(t, k)))
      .child(div().child(String(counts[k])))));
  const strip = total ? h_flex().w_full().h(4).gap(2)
    .children(kinds.map((k) => div().h_full().rounded(2).bg(kindColor(t, k)).w(`${(100 * counts[k]) / total}%`))) : null;

  const [first, ...rest] = a.recent;
  const k0 = toolKind(first.name);
  const running = !first.done && working;
  const card = h_flex().id(`act-${first.id}`).gap(10).items_start().p(8).rounded(8).bg(kindBg(t, k0))
    .border(1).border_color(first.error ? t.velin_err ?? t.ansi1 : kindColor(t, k0))
    .when(first.turn !== a.current, (el) => el.opacity(0.6))
    .child(div().relative().flex_none().size(26)
      .when(running, (el) => el.child(pulse(t, k0)))
      .child(icon(t, k0, 14, 26)))
    .child(v_flex().flex_1().min_w(0).gap(1)
      .child(h_flex().gap(6).items_center().text_size(10.5)
        .child(div().font_semibold().text_color(kindColor(t, k0)).child(KIND_LABEL[k0]))
        .child(div().flex_1().truncate().text_color(t.dim).child(first.name))
        .child(running ? div().flex_none().text_color(kindColor(t, k0)).child("běží") : status(t, first, now)))
      .child(div().truncate().text_color(t.foreground).child(first.target || first.name))
      .when(Boolean(first.detail), (el) => el.child(div().truncate().text_size(10.5).text_color(t.muted).child(first.detail))));

  const rows = [];
  let divided = first.turn !== a.current;
  for (const x of rest) {
    const old = x.turn !== a.current;
    if (old && !divided) {
      divided = true;
      rows.push(h_flex().gap(6).items_center().py(2)
        .child(div().flex_1().h(0).border_b(1).border_dashed().border_color(t.border))
        .child(div().text_size(10).text_color(t.dim).child("předchozí tah"))
        .child(div().flex_1().h(0).border_b(1).border_dashed().border_color(t.border)));
    }
    const k = toolKind(x.name);
    rows.push(h_flex().id(`act-${x.id}`).gap(8).items_center().min_w(0).px(4).when(old, (el) => el.opacity(0.5))
      .tooltip(`${KIND_LABEL[k]} · ${x.name}${x.target ? `\n${x.target}` : ""}${x.detail ? `\n${x.detail}` : ""}`)
      .child(icon(t, k, 11, 20))
      .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(x.target || x.name))
      .child(status(t, x, now)));
  }
  return v_flex().gap(6)
    .child(head)
    .when(Boolean(strip), (el) => el.child(strip))
    .child(card)
    .child(v_flex().gap(3).children(rows));
}
