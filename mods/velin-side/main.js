// Velín's side panel for the shown session. Wiring only (Velín's app/ChatWiring): picks the agent
// the window shows, reads its data, and composes features/sidepanel: the agent's actions (on top: they
// change most), plan limits, info, MCP servers and skills. The robot and each session's context are in
// the session list (velin-sessions); folder and git in the session header.
// Structured data only, no screen reading:
// - ~/.cache/velin-herdr/status/<terminal>.json: the statusline JSON (~/.claude/statusline.sh);
// - ~/.cache/velin-herdr/tool/<terminal>.json: the last hook event and tool (~/.claude/hooks/velin-herdr-tool.sh);
// - the session itself (model, effort, cost, actions, MCP, skills): features/sidepanel/session.js straight from
//   Claude Code's files (~/.claude/sessions, the transcript); the statusline only adds plan limits (5h/7d).

import { View, div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { agents, terminals, spaces, focused, theme, home, readTextFile, watchFolder, checking } from "herdr";
import { glass } from "./shared/settings.js";
import * as side from "./features/sidepanel/sidepanel.js";
import { SessionReader } from "./features/sidepanel/session.js";
import { conversation, shownAgent } from "./shared/agent.js";

const MONO = "JetBrains Mono";

const FALLBACK_PERIOD = 15000;

export default class Side extends View {
  init(_props, cx) {
    this.data = { status: {}, tool: {} }; // kind -> terminal -> parsed JSON
    this.raw = { status: {}, tool: {} };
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
    cx.timer.every(1000, (cx) => { // the actions' ages, the limits' resets; a newly shown agent is read (render only shows it)
      const address = this.shownAgent()?.address;
      if (address !== this.shown) { this.shown = address; this.readAll(cx); }
      cx.notify();
    });
    this.readAll(cx);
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

  fold(id) {
    return (_e, cx) => {
      this.open[id] = !this.open[id];
      localStorage.setItem("open", JSON.stringify(this.open));
      cx.notify();
    };
  }

  shownAgent() {
    return shownAgent(agents(), focused(), spaces());
  }

  render() {
    const t = theme();
    const agent = this.shownAgent();
    const sess = agent ? this.sessions?.get(agent.address) : null;
    const line = agent ? this.data.status[agent.address] : null;
    // the transcript is the source; the statusline (when installed, same session) adds limits and exact cost
    const same = Boolean(line && (!sess || line.session_id === sess.session_id));
    const s = sess?.status || same ? { ...(sess?.status ?? {}), ...(same ? line : {}) } : null;
    const hook = agent ? this.data.tool[agent.address] : null;
    const term = agent ? terminals().find((k) => k.address === agent.address) : null;
    const conv = conversation(agent, term, hook, s);

    return v_flex().id("root").size_full().bg(glass(t.surface)).px(12).py(10).gap(12).overflow_y_scrollbar()
      .font_family(MONO).text_size(12)
      .when(!agent, (el) => el.child(div().text_color(t.dim).child("Žádné sezení s agentem.")))
      .children([
        side.actions(t, sess?.actions, conv.state === "working"),
        ...side.limits(t, s?.rate_limits),
        side.info(t, s),
        side.mcp(t, sess?.mcp, this.open.mcp, (id) => this.fold(id)),
        side.skills(t, sess?.skills, this.open.skills, (id) => this.fold(id)),
      ].filter(Boolean))
      .when(Boolean(agent && !s && !sess?.actions?.recent?.length), (el) => el.child(div().text_size(11).text_color(t.dim)
        .child("Podrobnosti přijdou s první odpovědí agenta.")));
  }
}
