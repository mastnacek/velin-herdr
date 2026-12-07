// Velín's side panel for the shown session. Wiring only (Velín's app/ChatWiring): picks the agent
// the window shows, reads its data, and composes the slices:
// - features/avatar: the robot (Velín's RobotAvatar / RobotSequence), from Velín's sprite sheets;
// - features/sidepanel: context, plan limits, info, MCP servers and skills, folder and branch.
// - shared/: pure helpers both use (the agent as Velín's Conversation sees it, formatting).
// Structured data only, no screen reading:
// - ~/.cache/velin-herdr/status/<terminal>.json: the statusline JSON (~/.claude/statusline.sh);
// - ~/.cache/velin-herdr/tool/<terminal>.json: the last hook event and tool (~/.claude/hooks/velin-herdr-tool.sh);
// - the session itself (model, context, effort, cost, MCP, skills): features/sidepanel/session.js straight from
//   Claude Code's files (~/.claude/sessions, the transcript); the statusline only adds plan limits (5h/7d).
// Settings > Look (layout options): robot (smooth robot, 10 frames a second) and robot_sleep (minutes).

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, terminals, panes, spaces, focused, theme, home, readTextFile, watchFolder, checking, layout, window, settings as look } from "herdr";
import { settings, glass } from "./shared/settings.js";
import { Avatar, ROLES } from "./features/avatar/robot.js";
import * as side from "./features/sidepanel/sidepanel.js";
import { SessionReader } from "./features/sidepanel/session.js";
import { conversation, toolKind, KIND_LABEL } from "./shared/agent.js";
import { ago } from "./shared/format.js";

const MONO = "JetBrains Mono";

const FALLBACK_PERIOD = 15000;

// A layout node's hidden flag (the side column can be hidden from the top bar).
function hidden(node, id) {
  if (!node || typeof node !== "object") return false;
  if (node.id === id) return Boolean(node.hidden);
  return (node.children ?? []).some((c) => hidden(c, id));
}

// A role with its own robot, named in the tab or pane (Velín: the session's role).
function roleOf(agent) {
  const words = `${agent?.tab_name ?? ""} ${agent?.pane_name ?? ""}`.toLowerCase().split(/[^a-z0-9_-]+/);
  return ROLES.find((r) => words.includes(r)) ?? "";
}

export default class Side extends View {
  init(_props, cx) {
    this.data = { status: {}, tool: {} }; // kind -> terminal -> parsed JSON
    this.raw = { status: {}, tool: {} };
    this.avatar = new Avatar(() => this.smooth() && window()?.visible !== false && !hidden(layout(), "side"));
    try { this.open = JSON.parse(localStorage.getItem("open") ?? "{}"); } catch { this.open = {}; }
    this.open = { mcp: true, skills: false, ...this.open };
    if (checking()) return;
    this.dir = `${home()}/.cache/velin-herdr`;
    this.sessions = new SessionReader();
    // Hooks and the statusline write there: re-read when something changes, poll gently as a fallback.
    cx.spawn(async (cx) => {
      for (;;) {
        try { await watchFolder(this.dir); } catch { return; }
        this.readAll(cx);
      }
    });
    // Claude Code appends to the transcript: re-read when the shown session's file changes.
    cx.spawn(async (cx) => {
      for (;;) {
        let changed;
        try { changed = await watchFolder(this.sessions.projectsDir()); } catch { return; }
        const path = this.sessions.pathOf(this.shownAgent()?.address);
        if (!path || changed.some((p) => p === path || path.startsWith(p))) this.readAll(cx);
      }
    });
    cx.timer.every(FALLBACK_PERIOD, (cx) => this.readAll(cx));
    this.avatar.start(cx);
    cx.timer.every(1000, (cx) => { if (!this.avatar.wanted()) cx.notify(); }); // short states end, "how long", sleep
    this.readAll(cx);
  }

  smooth() {
    return settings().robot !== false;
  }

  sleepMs() {
    const m = Number(settings().robotSleep ?? 5);
    return Number.isFinite(m) ? m * 60000 : 5 * 60000;
  }

  readAll(cx) {
    const address = this.shownAgent()?.address;
    if (!address) return;
    cx.spawn(async (cx) => {
      let changed = false;
      for (const kind of ["status", "tool"]) {
        let text = null;
        try { text = await readTextFile(`${this.dir}/${kind}/${address}.json`); } catch {}
        if (!text || text === this.raw[kind][address]) continue;
        try { this.data[kind][address] = JSON.parse(text); this.raw[kind][address] = text; changed = true; } catch {}
      }
      if (changed) cx.notify();
      const term = terminals().find((k) => k.address === address);
      if (await this.sessions.read(term, this.data.status[address])) cx.notify();
    });
  }

  /** left margin (logical px) that centers `width` (logical px) in the robot row on a whole screen pixel */
  centered(width, zoom) {
    if (!this.rowWidth) return 0;
    return Math.max(0, Math.floor((this.rowWidth - width * zoom) / 2)) / zoom;
  }

  fold(id) {
    return (_e, cx) => {
      this.open[id] = !this.open[id];
      localStorage.setItem("open", JSON.stringify(this.open));
      cx.notify();
    };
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

  render(cx) {
    const t = theme();
    const agent = this.shownAgent();
    if (agent && this.shown !== agent.address && !checking()) { this.shown = agent.address; this.readAll(cx); }
    const sess = agent ? this.sessions?.get(agent.address) : null;
    const line = agent ? this.data.status[agent.address] : null;
    // the transcript is the source; the statusline (when installed, same session) adds limits and exact cost
    const same = Boolean(line && (!sess || line.session_id === sess.session_id));
    const s = sess?.status || same ? { ...(sess?.status ?? {}), ...(same ? line : {}) } : null;
    const hook = agent ? this.data.tool[agent.address] : null;
    const term = agent ? terminals().find((k) => k.address === agent.address) : null;

    // the robot follows the agent (Velín: RobotAvatar.follow)
    const conv = conversation(agent, term, hook, s);
    const robot = this.avatar.robot(agent?.address ?? "", roleOf(agent), this.sleepMs());
    const zoom = Number(look()?.zoom) || 1;
    robot.zoom = zoom;
    robot.follow(conv.state, conv.workingMs, conv.lastToolReads, conv.last);
    const smooth = this.smooth() && !checking();
    const shown = this.avatar.element(t, robot, smooth);
    // Velín's colours: reading = read, waiting for you = warn, done = ok, error = err, working = accent
    const reading = ["read", "read_g", "glasses_on"].includes(shown.name);
    const color = reading ? t.velin_read ?? t.working
      : { event: t.working, think: t.working, blocked: t.velin_warn ?? t.blocked, done: t.velin_ok ?? t.done, error: t.velin_err ?? t.ansi1 }[shown.name] ?? t.muted;
    const kind = conv.tool ? toolKind(conv.tool) : null;

    return v_flex().id("root").size_full().bg(glass(t.surface)).px(12).py(10).gap(10).overflow_y_scrollbar()
      .font_family(MONO).text_size(12)
      // Centered by hand on a whole screen pixel: the pixel-art sheet drawn off the pixel grid gets smeared.
      // on_size_change reports screen pixels, lengths are logical ones (times the app's zoom).
      .child(v_flex().id("robot-row").w_full().gap(2)
        .on_size_change((size, cx) => {
          if (size.width !== this.rowWidth) { this.rowWidth = size.width; cx.notify(); }
        })
        .child(div().ml(this.centered(robot.width, zoom)).child(shown.el))
        .child(div().ml(this.centered(robot.width + 16, zoom))
          .w(robot.width + 16).h(0).border_b(1).border_dashed().border_color(t.border)))
      .child(h_flex().gap(8).items_center().justify_center()
        .child(div().font_semibold().text_color(color).child(shown.word))
        .when(Boolean(kind) && !sess?.actions?.recent?.length, (el) => el.child(h_flex().gap(4).items_center().px(5).rounded(4)
          .bg(t[`velin_${kind}_bg`] ?? t.raised).text_color(t[`velin_${kind}`] ?? t.muted)
          .tooltip(KIND_LABEL[kind]).child(div().text_size(10).font_semibold().child(KIND_LABEL[kind])).child(conv.tool)))
        .when(Boolean(agent?.since), (el) => el.child(div().text_color(t.dim).child(ago(agent.since)))))
      .when(!agent, (el) => el.child(div().text_color(t.dim).child("Žádné sezení s agentem.")))
      .children([
        side.actions(t, sess?.actions, conv.state === "working"),
        side.context(t, s?.context_window),
        ...side.limits(t, s?.rate_limits),
        side.info(t, s),
        side.mcp(t, sess?.mcp, this.open.mcp, (id) => this.fold(id)),
        side.skills(t, sess?.skills, this.open.skills, (id) => this.fold(id)),
      ].filter(Boolean))
      .when(Boolean(agent && !s), (el) => el.child(div().text_size(11).text_color(t.dim)
        .child("Kontext přijde s první odpovědí agenta.")));
  }
}
