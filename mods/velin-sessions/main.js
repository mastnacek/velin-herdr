// Velín's session list (features/sessions, SessionList / SessionRow): the shown project's sessions
// (Herdr tabs). A row: a stripe and a round badge in the colour and icon of the role, the name, the
// role with model and effort, the state with the time it lasts (m:ss, from an hour h:mm:ss), a dot
// when a turn ended unseen, "!" on the warning colour while a request waits for approval. The
// selected row takes the theme's selection colour (the role colour stays on stripe, icon and word). Under a session the helpers its agent started with
// `hc run`, indented. Click a session to show it, a helper to peek at it; "+" starts a session of a Velín role
// (velin-agent launch <role>) or plain Claude Code.
// At the bottom: SPAI Kanban (shows the board in the centre stack, again: back to the chat; the active
// item has an accent stripe and bold text, as in Velín), ⇄ Komunikace (coming next) and ☰ Agenti (the roles).
// Model and effort come from the statusline JSON (~/.cache/velin-herdr/status/<terminal>.json).

import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, agents, terminals, panes, theme, run, setAgentOrder, home, readTextFile, watchFolder, checking, window, layout, props, openOverlay, closeOverlay, exec, appHome } from "herdr";
import { ROLES, roleOf, roleColour, badge } from "./shared/roles.js";
import { activeChild, showCentre } from "./shared/layout.js";
import { glass } from "./shared/settings.js";

const MOD = "velin-sessions";
const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

// Velín's SessionRow.stateText; colour: approval warn, working accent, ready ok, else fg2
const STATE = {
  starting: ["◌ SPOUŠTÍ SE", "muted"],
  working: ["● PRACUJE", "accent"],
  blocked: ["⚠ ČEKÁ NA SCHVÁLENÍ", "warn"],
  done: ["✓ PŘIPRAVEN", "ok"],
  idle: ["✓ PŘIPRAVEN", "ok"],
};
const EFFORT = { low: "nízké", medium: "střední", high: "vysoké", xhigh: "velmi vysoké", max: "maximální" };

/** Velín's SessionRow.elapsed: m:ss, from an hour h:mm:ss */
function elapsed(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const two = (n) => String(n).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}

function programIcon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

export default class Sessions extends View {
  init(_props, cx) {
    this.status = {}; // terminal -> statusline JSON
    this.raw = {};
    if (props()?.menu === "new") { this.loadRoles(cx); return; }
    if (checking()) return;
    this.dir = `${home()}/.cache/velin-herdr/status`;
    cx.spawn(async (cx) => {
      for (;;) {
        try { await watchFolder(this.dir); } catch { return; }
        this.readAll(cx);
      }
    });
    // the elapsed time ticks every second, as in Velín; not while the window is not presented
    cx.timer.every(1000, (cx) => { if (window()?.visible !== false) cx.notify(); });
    this.readAll(cx);
  }

  // -- the "+" menu: a new session of a role (Velín's new-session dialog) ----------------------------

  loadRoles(cx) {
    this.roles = null;
    if (checking()) return;
    cx.spawn(async (cx) => {
      try {
        const r = await exec("node", [`${appHome()}/velin/agent/velin-agent.mjs`, "roles", "show"], { timeout: 15000 });
        const j = JSON.parse((r.stdout || "").trim().split("\n").pop() || "{}");
        this.roles = j.ok ? j.roles.filter((x) => !x.role.disabled) : [];
        this.rolesError = j.ok ? "" : j.error;
      } catch (e) { this.roles = []; this.rolesError = String(e?.message ?? e); }
      cx.notify();
    });
  }

  /** the folder a new session starts in: the shown tab's, else the project's */
  folder(space) {
    const tab = space?.tabs.find((x) => x.active)?.id;
    return panes().find((p) => p.tab === tab && p.cwd)?.cwd ?? space?.folder;
  }

  newMenu(t) {
    const space = spaces().find((s) => s.active);
    const cli = `${appHome()}/velin/agent/velin-agent.mjs`;
    const start = (name, argv) => {
      closeOverlay(props()?.overlay);
      run("tab.new", { space: space?.id, name, folder: this.folder(space), argv });
      showCentre(run, "chat");
    };
    const item = (id, label, detail, icon, action) => h_flex().id(`new-${id}`).h(40).px(8).gap(10).items_center().rounded(6)
      .cursor_pointer().hover((s) => s.bg(t.hover)).on_click(action)
      .child(icon)
      .child(v_flex().flex_1().min_w(0)
        .child(div().truncate().text_size(12.5).text_color(t.foreground).child(label))
        .child(div().truncate().text_size(10.5).text_color(t.muted).child(detail)));
    return v_flex().id("new-menu").size_full().p(6).gap(1).bg(t.popover).overflow_y_scrollbar()
      .child(div().px(8).py(4).text_size(10.5).font_semibold().text_color(t.dim).child("NOVÉ SEZENÍ"))
      .when(this.roles === null, (el) => el.child(div().px(8).py(6).text_size(12).text_color(t.dim).child("Načítám role…")))
      .when(Boolean(this.rolesError), (el) => el.child(div().px(8).py(6).text_size(11).text_color(t.velin_err ?? t.blocked).child(this.rolesError)))
      .children((this.roles ?? []).map((r) => item(r.id, r.role.label || r.id,
        [r.id, r.role.model, r.role.permissionMode].filter(Boolean).join(" · "),
        badge(MOD, t, ROLES[r.id] ? r.id : "other", t.popover, 26),
        () => start(r.id, ["node", cli, "launch", r.id]))))
      .child(div().my(4).h(1).bg(t.border))
      .child(item("plain", "Claude Code bez role", "claude", div().size(26).flex().items_center().justify_center()
        .child(svg("mods/workspace-chrome/plus.svg").size(13).text_color(t.muted)), () => start(null, ["claude"])));
  }

  readAll(cx) {
    cx.spawn(async (cx) => {
      let changed = false;
      for (const a of agents()) {
        let text = null;
        try { text = await readTextFile(`${this.dir}/${a.address}.json`); } catch {}
        if (!text || text === this.raw[a.address]) continue;
        try { this.status[a.address] = JSON.parse(text); this.raw[a.address] = text; changed = true; } catch {}
      }
      if (changed) cx.notify();
    });
  }

  button(t, id, label, hint, action, active = false) {
    const enabled = Boolean(action);
    return h_flex().id(id).h(28).pr(10).gap(8).items_center().rounded(6).overflow_hidden()
      .text_size(12.5).text_color(enabled ? t.foreground : t.dim).when(active, (el) => el.font_semibold())
      .bg(active ? t.selected : t.background).border(1).border_color(t.border)
      .when(enabled, (el) => el.cursor_pointer().hover((s) => s.bg(active ? t.selected : t.hover)).on_click(action))
      .tooltip(hint)
      .child(div().flex_none().w(3).h_full().bg(active ? t.accent : t.background))
      .child(div().pl(7).child(label));
  }

  row(t, tab, agent, pane, first) {
    const s = agent ? this.status[agent.address] : null;
    const herdr = agent?.status ?? tab.status;
    const status = agent && !s && herdr === "idle" ? "starting" : herdr;
    const program = agent?.program ?? pane?.program;
    const since = status === "working" ? tab.working_since ?? agent?.since : agent?.since ?? tab.changed_at;
    const title = tab.named ? tab.name : agent?.title || pane?.title || tab.name;
    const role = agent ? roleOf([tab.name, agent.pane_name], first) : null;
    const color = role ? roleColour(t, role) : t.border;
    const sel = tab.active;
    const rowBg = sel ? t.selected : t.chrome; // the theme's own selection, so the row fits the theme
    const [word, tone] = STATE[status] ?? [null, "muted"];
    const toneColor = { accent: t.accent, warn: t.velin_warn ?? t.blocked, ok: t.velin_ok ?? t.done, muted: t.muted }[tone];
    const details = [s?.model?.display_name, s?.effort?.level ? EFFORT[s.effort.level] ?? s.effort.level : null].filter(Boolean);
    return h_flex().id(`s-${tab.id}`).w_full().min_w(0).h(role ? 68 : 48).pl(4).pr(8).gap(8).items_center().rounded(8)
      .cursor_pointer()
      .when(sel, (el) => el.bg(rowBg)) // an unselected row is the list itself
      .hover((st) => st.bg(sel ? t.selected : t.hover))
      .on_click(() => { run("tab.select", { id: tab.id }); showCentre(run, "chat"); }) // a session is the chat
      .child(div().flex_none().w(4).h(role ? 52 : 32).rounded(2).bg(color))
      .child(role ? badge(MOD, t, role, rowBg, 26)
        : div().flex_none().size(26).rounded(13).bg(t.raised).flex().items_center().justify_center()
          .children([programIcon(program, 14, t.muted)].filter(Boolean)))
      .child(v_flex().flex_1().min_w(0).gap(1)
        .child(div().truncate().text_size(13).font_semibold().text_color(t.foreground).child(title))
        .when(Boolean(role), (el) => el.child(h_flex().min_w(0).text_size(11)
          .child(div().flex_none().text_color(color).child(role))
          .child(div().truncate().text_color(t.muted).child(details.length ? ` · ${details.join(" · ")}` : ""))))
        .child(h_flex().gap(8).text_size(11)
          // working: a spinner in the second accent instead of Velín's "●"
          .when(status === "working", (el) => el.child(div().flex_none().w(9).font_semibold().text_color(t.velin_spark ?? t.accent)
            .frames(SPIN, 90).child(SPIN[0])))
          .child(div().flex_none().font_semibold().text_color(toneColor)
            .child(status === "working" ? word.replace(/^● /, "") : word ?? (program?.name ?? "terminál")))
          .when(Boolean(since) && Boolean(word), (el) => el.child(div().flex_none().text_color(t.dim).child(elapsed(Date.now() - since))))))
      .when(status === "done" && !sel, (el) => el.child(div().flex_none().size(10).rounded(5).bg(t.accent).tooltip("Tah skončil, ještě jste ho neviděli")))
      .when(status === "blocked", (el) => el.child(div().flex_none().size(18).rounded(9).bg(t.velin_warn ?? t.blocked)
        .flex().items_center().justify_center().text_color(t.accent_foreground).text_size(11).font_semibold()
        .tooltip("Čeká na vaše schválení").child("!")));
  }

  helper(t, k, depth) {
    const status = k.status?.state;
    const label = k.name || k.status?.msg || k.foreground?.name || k.address;
    const color = { working: t.accent, blocked: t.velin_warn ?? t.blocked, done: t.velin_ok ?? t.done }[status] ?? t.dim;
    return h_flex().id(`h-${k.address}`).h(24).pl(22 + depth * 14).pr(8).gap(6).items_center().rounded(6)
      .cursor_pointer().hover((s) => s.bg(t.hover))
      .on_click(() => run("terminal.peek", { terminal: k.address }))
      .child(div().text_color(t.dim).text_size(11).child("↳"))
      .child(div().flex_none().size(7).rounded(4).bg(color))
      .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(t.muted).child(label));
  }

  render(cx) {
    const t = theme();
    if (props()?.menu === "new") return this.newMenu(t);
    const space = spaces().find((s) => s.active);
    const tabs = space?.tabs ?? [];
    const all = agents();
    const live = terminals().filter((k) => k.state === "live");
    const allPanes = panes();
    // Agents in this space's tab order; that is also agent.next/prev's order.
    const ordered = tabs.flatMap((tab) => all.filter((a) => a.tab === tab.id));
    setAgentOrder(ordered.map((a) => a.address));
    if (!checking() && ordered.some((a) => !(a.address in this.raw)) && !this.reading) {
      this.reading = true; // a new session: read its statusline file once
      this.readAll(cx);
      cx.spawn(async () => { this.reading = false; });
    }
    const centre = activeChild(layout(), "center");
    const kanban = centre === "kanban";
    const agentsPage = centre === "agents";
    const firstAgentTab = tabs.find((tab) => all.some((a) => a.tab === tab.id))?.id;

    const helpersOf = (address, depth = 0) => depth > 3 ? [] : live
      .filter((k) => k.parent === address && !allPanes.some((p) => p.terminal === k.address))
      .flatMap((k) => [this.helper(t, k, depth), ...helpersOf(k.address, depth + 1)]);

    return v_flex().id("root").size_full().bg(glass(t.chrome)).p(8).gap(6)
      .child(h_flex().h(26).px(4).items_center()
        .child(div().flex_1().text_size(11.5).font_semibold().text_color(t.muted).child(`SEZENÍ${tabs.length ? ` · ${tabs.length}` : ""}`))
        .child(div().id("new-session").size(24).rounded(6).flex().items_center().justify_center().cursor_pointer()
          .text_color(t.velin_spark ?? t.accent).hover((s) => s.bg(t.velin_spark_bg ?? t.hover))
          .tooltip("Nové sezení (role)")
          .on_click(() => openOverlay({ mod: MOD, props: { menu: "new" }, kind: "popup", width: 300, height: 400 }))
          .child(svg("mods/workspace-chrome/plus.svg").size(14))))
      .child(v_flex().id("list").flex_1().min_h(0).overflow_y_scrollbar().gap(2)
        .when(!space, (el) => el.child(div().p(8).text_size(12).text_color(t.dim).child("Otevřete projekt tlačítkem + nahoře.")))
        .children(tabs.flatMap((tab) => {
          const agent = all.find((a) => a.tab === tab.id);
          const pane = allPanes.find((p) => p.tab === tab.id);
          return [this.row(t, tab, agent, pane, tab.id === firstAgentTab), ...(agent ? helpersOf(agent.address) : [])];
        })))
      .child(v_flex().gap(6).pt(6).border_t(1).border_color(t.border)
        .child(this.button(t, "kanban", "▦  SPAI Kanban", kanban ? "Zpět na chat (Esc)" : "Tabule úkolů SPAI (jen ke čtení)",
          () => showCentre(run, kanban ? "chat" : "kanban"), kanban))
        .child(this.button(t, "flow", "⇄  Komunikace", "Brzy: zprávy mezi sezeními", null))
        .child(this.button(t, "agents", "☰  Agenti", agentsPage ? "Zpět na chat (Esc)" : "Role agentů: identita, spuštění, prompt",
          () => showCentre(run, agentsPage ? "chat" : "agents"), agentsPage)));
  }
}
