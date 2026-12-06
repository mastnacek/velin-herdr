// Velín's side panel for the shown session: the robot (it lives by the agent's state), what the
// agent is doing now, how long, its folder and git branch, and a Stop button while it works.
// The robot swaps two frames of Velín's sprite sheet with native opacity loops: Herdr neither
// plays GIFs nor steps images natively, and a timer would redraw the whole window.

import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, terminals, panes, spaces, focused, theme, run, hc } from "herdr";

const ROBOT_W = 120, ROBOT_H = 108; // the sheet's 80x72 cells, x1.5
// Over-range opacities clamp, so each frame is fully on or off for half the period: a crisp swap.
const SWAP_HIGH = 7, SWAP_LOW = -6;
const PERIOD = { working: 700, read: 900, blocked: 600, done: 1600, error: 900, idle: 2000, sleep: 2600 };
// Velín puts an idle session to sleep after 30 minutes.
const SLEEP_AFTER = 30 * 60 * 1000;
const WORDS = { working: "Pracuje", blocked: "Čeká na vás", done: "Hotovo", idle: "Připraven", error: "Chyba", sleep: "Spí" };
const READ_WORDS = /\b(read|reading|search|searching|grep|glob|explor|inspect|look)/i;

function ago(ms) {
  if (!ms) return "";
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return "méně než minutu";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min`;
}

function frame(pose, half) {
  return `mods/velin-side/robot/${pose}-${half}.png`;
}

function robot(pose) {
  const period = PERIOD[pose] ?? 1500;
  return div().relative().w(ROBOT_W).h(ROBOT_H).flex_none()
    .loop("top", { from: 0, to: pose === "sleep" ? 2 : -3, period: period * 2 })
    .child(image(frame(pose, "a")).w(ROBOT_W).h(ROBOT_H)
      .loop("opacity", { from: SWAP_HIGH, to: SWAP_LOW, period, easing: "linear" }))
    .child(image(frame(pose, "b")).absolute().top(0).left(0).w(ROBOT_W).h(ROBOT_H)
      .loop("opacity", { from: SWAP_LOW, to: SWAP_HIGH, period, easing: "linear" }));
}

export default class Side extends View {
  init(_props, cx) {
    cx.timer.every(30000, (cx) => cx.notify()); // "how long" and falling asleep
  }

  // The agent the window shows: the focused pane's, else the shown tab's first.
  shownAgent() {
    const all = agents();
    const f = focused();
    const byAddress = f?.agent ? all.find((a) => a.address === f.agent) : null;
    if (byAddress && byAddress.tab === f?.tab) return byAddress;
    const tab = spaces().find((s) => s.active)?.tabs.find((t) => t.active);
    return all.find((a) => a.tab === tab?.id && a.focused) ?? all.find((a) => a.tab === tab?.id) ?? null;
  }

  line(t, label, value) {
    if (!value) return null;
    return v_flex().gap(1).min_w(0)
      .child(div().text_size(10.5).text_color(t.dim).child(label))
      .child(div().text_size(12.5).text_color(t.foreground).truncate().tooltip(value).child(value));
  }

  render(cx) {
    const t = theme();
    const agent = this.shownAgent();
    const term = agent ? terminals().find((k) => k.address === agent.address) : null;
    const pane = agent ? panes().find((p) => p.pane === agent.pane) : null;
    const msg = term?.status?.msg ?? null;
    let state = agent ? (term?.status?.state === "error" ? "error" : agent.status) : "sleep";
    if (state === "idle" && agent?.since && Date.now() - agent.since > SLEEP_AFTER) state = "sleep";
    const pose = state === "working" && msg && READ_WORDS.test(msg) ? "read" : state;
    const color = { working: t.working, blocked: t.blocked, done: t.done, error: t.blocked }[state] ?? t.muted;
    const helpers = agent ? terminals().filter((k) => k.state === "live" && k.parent === agent.address).length : 0;

    return v_flex().id("root").size_full().bg(t.surface).p(12).gap(12).overflow_y_scrollbar()
      .child(v_flex().items_center().gap(6).pt(4)
        .child(robot(pose))
        .child(div().text_size(13).font_semibold().text_color(color).child(WORDS[state] ?? state))
        .when(Boolean(agent?.since), (el) => el.child(div().text_size(11).text_color(t.dim).child(ago(agent.since)))))
      .when(!agent, (el) => el.child(div().text_size(12).text_color(t.dim).child("Žádné sezení s agentem. Nové založíte tlačítkem + v seznamu sezení.")))
      .when(Boolean(agent), (el) => el
        .child(v_flex().gap(10).p(10).rounded(8).bg(t.background).border(1).border_color(t.border)
          .child(h_flex().gap(8).items_center().min_w(0)
            .when(Boolean(agent.program?.icon), (e) => e.child(agent.program.tint
              ? svg(agent.program.icon).size(16).flex_none().text_color(t.muted)
              : image(agent.program.icon).w(16).h(16).flex_none()))
            .child(div().truncate().text_size(13).font_semibold().text_color(t.foreground).child(agent.tab_name || agent.title)))
          .children([
            this.line(t, "Právě", msg),
            this.line(t, "Program", agent.program?.name),
            this.line(t, "Složka", pane?.cwd),
            this.line(t, "Větev", pane?.branch),
            this.line(t, "Pomocníci", helpers ? `${helpers} běží` : null),
            this.line(t, "Terminál", agent.address),
          ].filter(Boolean)))
        .child(h_flex().gap(8)
          .child(div().id("stop").flex_1().h(28).rounded(6).flex().items_center().justify_center().text_size(12.5)
            .border(1).border_color(t.border)
            .when(state === "working", (e) => e.cursor_pointer().text_color(t.foreground).hover((s) => s.bg(t.hover))
              .on_click((_e, cx) => cx.spawn(async () => { await hc(["interrupt", agent.address]); })))
            .when(state !== "working", (e) => e.text_color(t.dim))
            .tooltip("Přerušit tah agenta (Esc)")
            .child("Zastavit"))
          .child(div().id("focus").flex_1().h(28).rounded(6).flex().items_center().justify_center().text_size(12.5)
            .border(1).border_color(t.border).cursor_pointer().text_color(t.foreground).hover((s) => s.bg(t.hover))
            .on_click(() => run("pane.focus", { terminal: agent.address }))
            .child("Do terminálu"))));
  }
}
