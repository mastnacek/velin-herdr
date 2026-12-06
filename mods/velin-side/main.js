// Velín's side panel for the shown session, as in Velín: the robot (it lives by what the agent
// does), then context use, the 5-hour and 7-day plan limits, model, session, cost and effort.
// Structured data only, no screen reading:
// - ~/.cache/velin-herdr/status/<terminal>.json: the JSON Claude Code hands its statusline
//   (~/.claude/statusline.sh keeps it);
// - ~/.cache/velin-herdr/tool/<terminal>.json: the last hook event and tool
//   (~/.claude/hooks/velin-herdr-tool.sh on UserPromptSubmit, Pre/PostToolUse and Stop).
// - MCP servers and skills: mods/velin-side/session.py reads them from the session's transcript
//   (Claude Code's own skill_listing / deferred_tools_delta attachments), incrementally.
// The robot swaps two frames of Velín's sprite sheet with native opacity loops: Herdr neither
// plays GIFs nor steps images natively, and a timer would redraw the whole window.

import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, terminals, panes, spaces, focused, theme, home, appHome, exec, readTextFile, watchFolder, checking } from "herdr";

const ROBOT_W = 120, ROBOT_H = 108; // the sheet's 80x72 cells, x1.5
// Over-range opacities clamp, so each frame is fully on or off for half the period: a crisp swap.
const SWAP_HIGH = 7, SWAP_LOW = -6;
const PERIOD = { working: 700, read: 900, event: 600, blocked: 600, done: 1600, error: 900, idle: 2000, sleep: 2600 };
// Velín puts an idle session to sleep after 30 minutes.
const SLEEP_AFTER = 30 * 60 * 1000;
const WORDS = { working: "Přemýšlí", read: "Čte", event: "Píše", blocked: "Čeká na vás", done: "Hotovo", idle: "Připraven", error: "Chyba", sleep: "Spí" };
// Velín's read tools; edits get the "event" pose.
const READ_TOOLS = new Set(["Read", "Grep", "Glob", "LS", "WebFetch", "WebSearch", "NotebookRead", "ToolSearch"]);
const EDIT_TOOLS = new Set(["Edit", "MultiEdit", "Write", "NotebookEdit"]);
// A tool still "running" after this long without a Post event is shown as thinking again.
const TOOL_STALE = 10 * 60 * 1000;
const MONO = "JetBrains Mono";
const FALLBACK_PERIOD = 15000;
// MCP and skills are re-read at most this often (a transcript scan, incremental).
const SESSION_PERIOD = 5000;
const MCP_MARK = { ok: ["✓", "done"], auth: ["○", "dim"], pending: ["…", "muted"], failed: ["✕", "blocked"] };
const EFFORT = { low: "nízké", medium: "střední", high: "vysoké", xhigh: "velmi vysoké", max: "maximální" };

function ago(ms) {
  if (!ms) return "";
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return "<1 min";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min`;
}

// Time until an epoch-seconds moment, the way Velín writes it: 4h08m, 2d2h, 12m.
function until(epochSeconds) {
  if (!epochSeconds) return "";
  const m = Math.max(0, Math.round((epochSeconds * 1000 - Date.now()) / 60000));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h${String(m % 60).padStart(2, "0")}m`;
  return `${Math.floor(h / 24)}d${h % 24}h`;
}

function kilo(n) {
  return n >= 1000 ? `${Math.round(n / 1000)}k` : String(n ?? 0);
}

function robot(pose) {
  const period = PERIOD[pose] ?? 1500;
  return div().relative().w(ROBOT_W).h(ROBOT_H).flex_none()
    .child(image(`mods/velin-side/robot/${pose}-a.png`).w(ROBOT_W).h(ROBOT_H)
      .loop("opacity", { from: SWAP_HIGH, to: SWAP_LOW, period, easing: "linear" }))
    .child(image(`mods/velin-side/robot/${pose}-b.png`).absolute().top(0).left(0).w(ROBOT_W).h(ROBOT_H)
      .loop("opacity", { from: SWAP_LOW, to: SWAP_HIGH, period, easing: "linear" }));
}

function bar(t, percent, color) {
  const p = Math.max(0, Math.min(100, percent ?? 0));
  return div().w_full().h(7).rounded(4).bg(t.raised)
    .child(div().h_full().rounded(4).bg(color).w(`${p}%`));
}

// What the robot does: the agent's state, refined by the tool its hooks reported.
function poseOf(state, tool) {
  if (state !== "working") return state;
  if (!tool || tool.event !== "PreToolUse" || Date.now() - (tool.ts ?? 0) > TOOL_STALE) return "working";
  if (READ_TOOLS.has(tool.tool)) return "read";
  if (EDIT_TOOLS.has(tool.tool)) return "event";
  return "working";
}

export default class Side extends View {
  init(_props, cx) {
    this.data = { status: {}, tool: {} }; // kind -> terminal -> parsed JSON
    this.raw = { status: {}, tool: {} };
    this.session = {}; // session id -> { mcp, skills }
    this.sessionAt = {}; // session id -> when last read
    try { this.open = JSON.parse(localStorage.getItem("open") ?? "{}"); } catch { this.open = {}; }
    this.open = { mcp: true, skills: false, ...this.open };
    if (checking()) return;
    this.dir = `${home()}/.cache/velin-herdr`;
    // Hooks and the statusline write there: re-read when something changes, poll gently as a fallback.
    cx.spawn(async (cx) => {
      for (;;) {
        try { await watchFolder(this.dir); } catch { return; }
        this.readAll(cx);
      }
    });
    cx.timer.every(FALLBACK_PERIOD, (cx) => this.readAll(cx));
    cx.timer.every(30000, (cx) => cx.notify()); // "how long", reset times, falling asleep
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
      await this.readSession(cx, this.data.status[address]);
    });
  }

  // MCP servers and skills from the transcript, through session.py; at most every SESSION_PERIOD.
  async readSession(cx, status) {
    const id = status?.session_id, transcript = status?.transcript_path;
    if (!id || !transcript || this.sessionBusy) return;
    if (this.session[id] && Date.now() - (this.sessionAt[id] ?? 0) < SESSION_PERIOD) return;
    this.sessionBusy = true;
    try {
      const r = await exec("python3", [`${appHome()}/mods/velin-side/session.py`, transcript,
        `${this.dir}/session/${id}.json`], { timeout: 60000 });
      this.sessionAt[id] = Date.now();
      if (r.code === 0) {
        const next = JSON.parse(r.stdout);
        if (!next.error && JSON.stringify(next) !== JSON.stringify(this.session[id])) { this.session[id] = next; cx.notify(); }
      } else console.warn(`velin-side: session.py ${r.code}: ${r.stderr.trim()}`);
    } catch (e) {
      console.warn(`velin-side: session.py failed: ${e}`);
    } finally {
      this.sessionBusy = false;
    }
  }

  fold(id) {
    return (_e, cx) => {
      this.open[id] = !this.open[id];
      localStorage.setItem("open", JSON.stringify(this.open));
      cx.notify();
    };
  }

  mcpList(t, mcp) {
    const ok = mcp.filter((m) => m.state === "ok").length;
    const auth = mcp.filter((m) => m.state === "auth").length;
    const failed = mcp.filter((m) => m.state === "failed").length;
    return v_flex().gap(2)
      .child(h_flex().id("mcp-head").gap(8).items_center().cursor_pointer().on_click(this.fold("mcp"))
        .child(div().text_color(t.dim).child(this.open.mcp ? "▾" : "▸"))
        .child(div().font_semibold().text_color(t.foreground).child("MCP"))
        .child(div().text_color(t.done).child(`${ok} ✓`))
        .when(failed > 0, (el) => el.child(div().text_color(t.blocked).child(`${failed} ✕`)))
        .when(auth > 0, (el) => el.child(div().text_color(t.dim).child(`${auth} přihlásit`))))
      .when(this.open.mcp, (el) => el.children(mcp.map((m) => {
        const [mark, color] = MCP_MARK[m.state] ?? ["?", "muted"];
        return h_flex().gap(6).min_w(0).text_color(m.state === "ok" ? t.foreground : t.muted)
          .tooltip(m.state === "auth" ? "Čeká na přihlášení" : m.state === "failed" ? "Nepřipojil se" : m.state === "pending" ? "Připojuje se" : "Připojen")
          .child(div().flex_none().text_color(t[color]).child(mark))
          .child(div().truncate().child(m.name));
      })));
  }

  skillList(t, skills) {
    const used = Object.entries(skills.used ?? {}).sort((a, b) => b[1] - a[1]);
    const uses = used.length;
    return v_flex().gap(2)
      .child(h_flex().id("skills-head").gap(8).items_center().cursor_pointer().on_click(this.fold("skills"))
        .child(div().text_color(t.dim).child(this.open.skills ? "▾" : "▸"))
        .child(div().font_semibold().text_color(t.foreground).child("Skilly"))
        .child(div().text_color(t.muted).child(String(skills.count ?? 0)))
        .when(uses > 0, (el) => el.child(div().text_color(t.accent).child(`${uses} ${uses === 1 ? "použit" : uses < 5 ? "použity" : "použito"}`))))
      .when(this.open.skills, (el) => el
        .children(used.map(([name, n]) => h_flex().gap(6).min_w(0)
          .child(div().flex_none().text_color(t.accent).child("●"))
          .child(div().truncate().text_color(t.foreground).child(name))
          .child(div().flex_none().text_color(t.dim).child(`${n}×`))))
        .children((skills.names ?? []).filter((n) => !(n in (skills.used ?? {}))).map((name) => h_flex().gap(6).min_w(0)
          .child(div().flex_none().text_color(t.dim).child("·"))
          .child(div().truncate().text_color(t.muted).child(name)))));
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

  limit(t, label, l) {
    if (!l) return null;
    const pct = Math.round(l.used_percentage ?? 0);
    const color = pct >= 90 ? t.blocked : pct >= 70 ? t.ansi3 : t.done;
    return v_flex().gap(4)
      .child(h_flex().gap(8).text_color(t.muted)
        .child(`${label} ${pct} %`)
        .when(Boolean(l.resets_at), (el) => el.child(div().text_color(t.dim).child(`↻ ${until(l.resets_at)}`))))
      .child(bar(t, pct, color));
  }

  render(cx) {
    const t = theme();
    const agent = this.shownAgent();
    if (agent && this.shown !== agent.address && !checking()) { this.shown = agent.address; this.readAll(cx); }
    const s = agent ? this.data.status[agent.address] : null;
    const sess = s?.session_id ? this.session[s.session_id] : null;
    const tool = agent ? this.data.tool[agent.address] : null;
    const term = agent ? terminals().find((k) => k.address === agent.address) : null;
    const pane = agent ? panes().find((p) => p.pane === agent.pane) : null;
    let state = agent ? (term?.status?.state === "error" ? "error" : agent.status) : "sleep";
    if (state === "idle" && agent?.since && Date.now() - agent.since > SLEEP_AFTER) state = "sleep";
    const pose = poseOf(state, tool);
    const color = { working: t.working, read: t.working, event: t.working, blocked: t.blocked, done: t.done, error: t.blocked }[pose] ?? t.muted;
    const doing = pose === "read" || pose === "event" || (pose === "working" && tool?.event === "PreToolUse") ? tool?.tool : null;
    const ctx = s?.context_window;
    const ctxPct = ctx?.used_percentage;
    const ctxColor = ctxPct >= 85 ? t.blocked : ctxPct >= 60 ? t.ansi3 : t.done;

    return v_flex().id("root").size_full().bg(t.surface).px(12).py(10).gap(10).overflow_y_scrollbar()
      .font_family(MONO).text_size(12)
      .child(v_flex().items_center().gap(2)
        .child(robot(pose))
        .child(div().w(ROBOT_W + 16).h(0).border_b(1).border_dashed().border_color(t.border)))
      .child(h_flex().gap(8).items_center().justify_center()
        .child(div().font_semibold().text_color(color).child(WORDS[pose] ?? pose))
        .when(Boolean(doing), (el) => el.child(div().text_color(t.muted).child(doing)))
        .when(Boolean(agent?.since), (el) => el.child(div().text_color(t.dim).child(ago(agent.since)))))
      .when(!agent, (el) => el.child(div().text_color(t.dim).child("Žádné sezení s agentem.")))
      .when(Boolean(ctx), (el) => el.child(v_flex().gap(4)
        .child(div().font_semibold().text_size(13).text_color(ctxColor).child(`◔ Kontext ${Math.round(ctxPct ?? 0)} %`))
        .child(bar(t, ctxPct, ctxColor))
        .child(div().text_color(t.muted).child(`${kilo(ctx.total_input_tokens)} / ${kilo(ctx.context_window_size)} tokenů`))))
      .when(Boolean(s?.rate_limits), (el) => el.children([
        this.limit(t, "5h", s.rate_limits.five_hour),
        this.limit(t, "7d", s.rate_limits.seven_day),
      ].filter(Boolean)))
      .when(Boolean(s), (el) => el.child(v_flex().gap(1).text_color(t.muted)
        .child(div().text_color(t.foreground).child(s.model?.display_name ?? ""))
        .when(Boolean(s.effort?.level), (e) => e.child(div().child(`effort ${EFFORT[s.effort.level] ?? s.effort.level}`)))
        .child(div().child(`relace ${(s.session_id ?? "").slice(0, 8)}`))
        .when(s.cost?.total_cost_usd != null, (e) => e.child(div().child(`cena ~$${s.cost.total_cost_usd.toFixed(3)}`)))
        .when(Boolean(s.cost?.total_lines_added || s.cost?.total_lines_removed), (e) => e.child(h_flex().gap(6)
          .child(div().text_color(t.done).child(`+${s.cost.total_lines_added ?? 0}`))
          .child(div().text_color(t.blocked).child(`−${s.cost.total_lines_removed ?? 0}`))
          .child(div().child("řádků"))))))
      .when(Boolean(sess?.mcp?.length), (el) => el.child(this.mcpList(t, sess.mcp)))
      .when(Boolean(sess?.skills?.count), (el) => el.child(this.skillList(t, sess.skills)))
      .when(Boolean(agent && !s), (el) => el.child(div().text_size(11).text_color(t.dim)
        .child("Kontext a limity přijdou se statusline Claude Code (~/.claude/statusline.sh).")))
      .when(Boolean(pane?.cwd || pane?.branch), (el) => el.child(v_flex().gap(1).pt(6).border_t(1).border_color(t.border)
        .text_size(11).text_color(t.dim)
        .when(Boolean(pane?.branch), (e) => e.child(div().truncate().child(`⎇ ${pane.branch}`)))
        .when(Boolean(pane?.cwd), (e) => e.child(div().truncate().tooltip(pane.cwd).child(pane.cwd.replace(home(), "~"))))));
  }
}
