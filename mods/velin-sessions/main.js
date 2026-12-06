// Velín's session list: the shown project's sessions (Herdr tabs), each with its state and how long
// it has been in it, and under each the helpers its agent started with `hc run` (sub-agents).
// Click a session to show it, a helper to peek at it. "+" starts a new Claude Code session.
// At the bottom: SPAI Kanban and ⇄ Komunikace (coming next).

import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, agents, terminals, panes, theme, run, setAgentOrder } from "herdr";

const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
// Velín's words for the states.
const WORDS = { working: "pracuje", blocked: "čeká na vás", done: "hotovo", idle: "připraven" };

function ago(ms) {
  if (!ms) return "";
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return "<1 min";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} h` : `${Math.floor(h / 24)} d`;
}

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

function dot(t, status) {
  if (status === "working") return div().w(10).flex_none().text_size(11).text_color(t.working).frames(SPIN, 90).child(SPIN[0]);
  return div().w(10).flex_none().flex().justify_center()
    .child(div().size(7).rounded(4).bg(status ? t[status] ?? t.idle : t.border));
}

export default class Sessions extends View {
  init(_props, cx) {
    cx.timer.every(30000, (cx) => cx.notify()); // the "since" times
  }

  button(t, id, label, hint, action) {
    const enabled = Boolean(action);
    return h_flex().id(id).h(28).px(10).gap(8).items_center().rounded(6)
      .text_size(12.5).text_color(enabled ? t.foreground : t.dim)
      .bg(t.background).border(1).border_color(t.border)
      .when(enabled, (el) => el.cursor_pointer().hover((s) => s.bg(t.hover)).on_click(action))
      .tooltip(hint)
      .child(label);
  }

  row(t, tab, agent, pane) {
    const status = agent?.status ?? tab.status;
    const program = agent?.program ?? pane?.program;
    const since = status === "working" ? tab.working_since ?? agent?.since : agent?.since ?? tab.changed_at;
    const title = tab.named ? tab.name : agent?.title || pane?.title || tab.name;
    const unread = status === "done";
    return h_flex().id(`s-${tab.id}`).w_full().min_w(0).h(44).px(8).gap(8).items_center().rounded(6)
      .cursor_pointer()
      .bg(tab.active ? t.selected : t.surface)
      .hover((s) => s.bg(tab.active ? t.selected : t.hover))
      .on_click(() => run("tab.select", { id: tab.id }))
      .child(dot(t, status))
      .child(v_flex().flex_1().min_w(0)
        .child(h_flex().gap(6).items_center().min_w(0)
          .when(Boolean(program?.icon), (el) => el.child(icon(program, 13, t.muted)))
          .child(div().truncate().text_size(13).text_color(t.foreground).when(unread, (el) => el.font_semibold()).child(title)))
        .child(h_flex().gap(6).text_size(11).text_color(status === "blocked" ? t.blocked : t.muted)
          .child(div().truncate().child(status ? WORDS[status] : program?.name ?? "terminál"))
          .when(Boolean(since), (el) => el.child(div().flex_none().text_color(t.dim).child(ago(since))))))
      .when(status === "blocked", (el) => el.child(div().flex_none().px(5).rounded(7).bg(t.blocked)
        .text_color(t.accent_foreground).text_size(10).font_semibold().child("!")));
  }

  helper(t, k, depth) {
    const status = k.status?.state;
    const label = k.name || k.status?.msg || k.foreground?.name || k.address;
    return h_flex().id(`h-${k.address}`).h(24).pl(18 + depth * 12).pr(8).gap(6).items_center().rounded(6)
      .cursor_pointer().hover((s) => s.bg(t.hover))
      .on_click(() => run("terminal.peek", { terminal: k.address }))
      .child(div().text_color(t.dim).text_size(11).child("↳"))
      .child(dot(t, WORDS[status] ? status : null))
      .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(t.muted).child(label));
  }

  render(cx) {
    const t = theme();
    const space = spaces().find((s) => s.active);
    const tabs = space?.tabs ?? [];
    const all = agents();
    const live = terminals().filter((k) => k.state === "live");
    const allPanes = panes();
    // Agents in this space's tab order; that is also agent.next/prev's order.
    const ordered = tabs.flatMap((tab) => all.filter((a) => a.tab === tab.id));
    setAgentOrder(ordered.map((a) => a.address));

    const helpersOf = (address, depth = 0) => depth > 3 ? [] : live
      .filter((k) => k.parent === address && !allPanes.some((p) => p.terminal === k.address))
      .flatMap((k) => [this.helper(t, k, depth), ...helpersOf(k.address, depth + 1)]);

    return v_flex().id("root").size_full().bg(t.surface).p(8).gap(6)
      .child(h_flex().h(26).px(4).items_center()
        .child(div().flex_1().text_size(11.5).font_semibold().text_color(t.muted).child(`SEZENÍ${tabs.length ? ` · ${tabs.length}` : ""}`))
        .child(div().id("new-session").size(24).rounded(6).flex().items_center().justify_center().cursor_pointer()
          .text_color(t.muted).hover((s) => s.bg(t.hover).text_color(t.foreground))
          .tooltip("Nové sezení Claude Code")
          .on_click(() => run("tab.new", { space: space?.id, argv: ["claude"] }))
          .child(svg("mods/workspace-chrome/plus.svg").size(14))))
      .child(v_flex().id("list").flex_1().min_h(0).overflow_y_scrollbar().gap(2)
        .when(!space, (el) => el.child(div().p(8).text_size(12).text_color(t.dim).child("Otevřete projekt tlačítkem + nahoře.")))
        .children(tabs.flatMap((tab) => {
          const agent = all.find((a) => a.tab === tab.id);
          const pane = allPanes.find((p) => p.tab === tab.id);
          return [this.row(t, tab, agent, pane), ...(agent ? helpersOf(agent.address) : [])];
        })))
      .child(v_flex().gap(6).pt(6).border_t(1).border_color(t.border)
        .child(this.button(t, "kanban", "▦  SPAI Kanban", "Brzy: tabule úkolů SPAI", null))
        .child(this.button(t, "flow", "⇄  Komunikace", "Brzy: zprávy mezi sezeními", null)));
  }
}
