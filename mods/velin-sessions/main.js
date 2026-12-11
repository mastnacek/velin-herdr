// Velín's session list (features/sessions, SessionList / SessionRow): the shown project's sessions
// (Herdr tabs). A row: a stripe and a round badge in the colour and icon of the role, the name, the role with model and effort,
// the state with the time it lasts (m:ss, from an hour h:mm:ss), a dot when a turn ended unseen, "!" while a request waits. The
// selected row takes the theme's selection colour (the role colour stays on stripe, icon and word). Under a session the helpers
// its agent started with `hc run`, indented. Click a session to show it, a helper to peek at it; "+" starts a session of a Velín
// role (velin-agent launch <role>), plain Claude Code or a plain terminal. The orchestrator's row shows "A" in automode.
// SPAI Kanban and Agenti are tabs above the centre (mods/velin-centre). Model, effort and context come from the statusline
// JSON (~/.cache/velin-herdr/status/<terminal>.json); the context fills the row from the left. Each agent's row has its own
// small robot (features/avatar, Velín's RobotAvatar) instead of the role badge; it follows ~/.cache/velin-herdr/tool/<terminal>.json.

import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { spaces, agents, terminals, panes, theme, run, setAgentOrder, home, readTextFile, watchFolder, checking, window, props, openOverlay, closeOverlay, shared, setShared, exec, appHome, layout, settings as look } from "herdr";
import { ROLES, roleOf, roleColour, badge } from "./shared/roles.js";
import { showCentre } from "./shared/layout.js";
import { glass, settings } from "./shared/settings.js";
import { Avatar } from "./features/avatar/robot.js";
import { restoreRow } from "./features/restore/button.js";
import { conversation, kolegaMoment, toolKind, KIND_LABEL } from "./shared/agent.js";
import { kilo } from "./shared/format.js";
import { popup } from "./shared/centre.js";
import { loadNotes, loadSeen, unseen, projectOf } from "./shared/insights.js";
import { taskOf, finished, TaskCache, taskChip } from "./shared/tasks.js";
import { AutoStates, letter } from "./shared/automode.js";

const MOD = "velin-sessions";
// Velín's kinds of tool: their icon (Lucide), as in the side panel
const KIND_ICON = {
  edit: "mods/workspace-chrome/square-pen.svg",
  read: "mods/workspace-chrome/file-text.svg",
  search: "mods/workspace-chrome/search.svg",
  run: "mods/workspace-chrome/terminal.svg",
  other: "mods/velin-sessions/shared/icons/sparkles.svg",
};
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

// A layout node's hidden flag (this column can be hidden from the top bar).
function hidden(node, id) {
  if (!node || typeof node !== "object") return false;
  if (node.id === id) return Boolean(node.hidden);
  return (node.children ?? []).some((c) => hidden(c, id));
}

function programIcon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

export default class Sessions extends View {
  init(_props, cx) {
    this.status = {}; // terminal -> statusline JSON
    this.raw = {};
    this.hook = {}; // terminal -> the last hook event (tool file)
    this.rawHook = {};
    try { this.open = JSON.parse(localStorage.getItem("open") ?? "{}"); } catch { this.open = {}; } // tab -> details shown
    this.avatar = new Avatar(() => settings().robot !== false && window()?.visible !== false && !hidden(layout(), "sessions"));
    if (props()?.menu === "new") { this.loadRoles(cx); return; }
    if (checking()) return;
    this.dir = `${home()}/.cache/velin-herdr/status`;
    this.toolDir = `${home()}/.cache/velin-herdr/tool`;
    for (const dir of [this.dir, this.toolDir]) {
      cx.spawn(async (cx) => {
        for (;;) {
          try { await watchFolder(dir); } catch { return; }
          this.readAll(cx);
        }
      });
    }
    this.avatar.start(cx); (this.auto = new AutoStates()).start(cx); // automode of the spaces: the "A" on the orchestrator row
    // the elapsed time ticks every second (not while hidden); it also picks up a new agent's task: timers live in init, not render
    this.tasks = new TaskCache(); // the SPAI tasks of the shown space's agents
    cx.timer.every(1000, (cx) => {
      if (agents().some((a) => !(a.address in this.raw))) this.readAll(cx); // a new session: its files are read once
      if (window()?.visible !== false) { this.refreshTasks(cx, false); cx.notify(); }
    });
    this.readAll(cx);
    // the Kolega's notes of the shown project: the badge `★ n` on its row counts the unopened ones
    this.insights = { project: "", count: 0 };
    this.hovered = null; setShared("velin.hover.open", false); // a crash may have left it true
    cx.timer.every(8000, (cx) => this.refreshInsights(cx));
    this.refreshInsights(cx);
    cx.timer.every(15000, (cx) => this.refreshTasks(cx, true));
    this.refreshTasks(cx, true);
  }

  /** the task of an agent's terminal; never for the Kolega's row */
  taskFor(tab, agent) {
    const labels = terminals().find((k) => k.address === agent.address)?.labels;
    if (labels?.["velin.role"] === "kolega" || /kolega/i.test(tab.name)) return null;
    const task = taskOf(labels);
    return task;
  }

  /** load the tasks of the shown space's agents: all of them (`all`), or only those not loaded yet */
  refreshTasks(cx, all) {
    const space = spaces().find((s) => s.active);
    const list = (space?.tabs ?? []).map((tab) => {
      const agent = agents().find((a) => a.tab === tab.id);
      return agent && this.taskFor(tab, agent);
    }).filter(Boolean);
    this.tasks.refresh(list, cx, all);
  }

  refreshInsights(cx) {
    const space = spaces().find((s) => s.active);
    const project = projectOf(space, panes());
    if (!project || !(space?.tabs ?? []).some((t) => /kolega/i.test(t.name))) {
      if (this.insights.count) { this.insights = { project, count: 0 }; cx.notify(); }
      return;
    }
    cx.spawn(async (cx) => {
      try {
        const [notes, seen] = await Promise.all([loadNotes(project), loadSeen(project)]);
        const count = unseen(notes, seen);
        if (count !== this.insights.count || project !== this.insights.project) { this.insights = { project, count }; cx.notify(); }
      } catch { /* no spai or no backlog: no badge */ }
    });
  }

  /** a popup, after the pointer rests 400 ms on a row (Velín's KolegaHover): `spec()` gives its overlay spec, or null; it opens centred */
  hover(tabId, on, cx, spec) {
    this.hovered = on ? tabId : this.hovered === tabId ? null : this.hovered;
    this.shownFor = on ? this.shownFor : null;
    if (!on || this.shownFor === tabId || shared("velin.hover.open")) return;
    cx.timer.after(400, () => {
      const overlay = this.hovered === tabId && this.shownFor !== tabId ? spec() : null;
      if (overlay) { this.shownFor = tabId; openOverlay(popup(overlay)); }
    });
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
      // no argv: the default shell (a plain terminal)
      run("tab.new", { space: space?.id, folder: this.folder(space), ...(name ? { name } : {}), ...(argv ? { argv } : {}) });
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
        .child(svg("mods/workspace-chrome/plus.svg").size(13).text_color(t.muted)), () => start(null, ["claude"])))
      .child(item("history", "Dřívější sezení…", "obnovit sezení této složky", div().size(26).flex().items_center().justify_center()
        .child(svg("mods/workspace-chrome/plus.svg").size(13).text_color(t.muted)), () => {
        closeOverlay(props()?.overlay);
        openOverlay(popup({ mod: "velin-history", width: 640, height: 0.7, props: { folder: this.folder(space) } }));
      }))
      .child(item("shell", "Prázdný terminál", "shell ve složce projektu", div().size(26).flex().items_center().justify_center()
        .child(svg("mods/workspace-chrome/terminal.svg").size(13).text_color(t.muted)), () => start(null, null)));
  }

  readAll(cx) {
    cx.spawn(async (cx) => {
      let changed = false; try { this.nudge = JSON.parse(await readTextFile(`${home()}/.cache/velin-herdr/kolega-nudge.json`)); } catch {}
      for (const a of agents()) {
        let text = null;
        try { text = await readTextFile(`${this.dir}/${a.address}.json`); } catch {}
        this.raw[a.address] ??= null; // tried: a session without a file is not read again every second
        if (text && text !== this.raw[a.address]) {
          try { this.status[a.address] = JSON.parse(text); this.raw[a.address] = text; changed = true; } catch {}
        }
        let hook = null;
        try { hook = await readTextFile(`${this.toolDir}/${a.address}.json`); } catch {}
        if (hook && hook !== this.rawHook[a.address]) {
          try { this.hook[a.address] = JSON.parse(hook); this.rawHook[a.address] = hook; changed = true; } catch {}
        }
      }
      if (changed) cx.notify();
    });
  }

  row(t, tab, agent, pane) {
    const s = agent ? this.status[agent.address] : null;
    const herdr = agent?.status ?? tab.status;
    const status = agent && !s && herdr === "idle" ? "starting" : herdr;
    const program = agent?.program ?? pane?.program;
    const since = status === "working" ? tab.working_since ?? agent?.since : agent?.since ?? tab.changed_at;
    const title = tab.named ? tab.name : agent?.title || pane?.title || tab.name;
    const label = agent ? terminals().find((k) => k.address === agent.address)?.labels?.["velin.role"] : undefined;
    const role = agent ? roleOf([tab.name, agent.pane_name], label) : null;
    // the SPAI task, until it is finished: a chip with its id and the title (the id alone while the title loads)
    const task = agent ? this.taskFor(tab, agent) : null;
    const rec = task ? this.tasks.get(task.id, task.project) : null;
    const showTask = Boolean(task) && !finished(rec?.status);
    const color = role ? roleColour(t, role) : t.border;
    const sel = tab.active;
    const rowBg = sel ? t.selected : t.chrome; // the theme's own selection, so the row fits the theme
    const [word, tone] = STATE[status] ?? [null, "muted"];
    const toneColor = { accent: t.accent, warn: t.velin_warn ?? t.blocked, ok: t.velin_ok ?? t.done, muted: t.muted }[tone];
    // The context fills the row from the left (Claude Code's used_percentage: of the auto-compact window, as
    // /context): in the role's colour, amber from 60 %, red from 80 %; its front edge breathes while the agent works.
    const cw = s?.context_window;
    const fillPct = cw?.used_percentage == null ? null : Math.max(0, Math.min(100, cw.used_percentage));
    const fillColor = fillPct == null ? null : fillPct >= 80 ? t.velin_err ?? t.ansi1 : fillPct >= 60 ? t.velin_warn ?? t.blocked : color;
    const hex = (c) => /^#[0-9a-f]{6}$/i.test(c ?? "");
    const bot = agent ? this.robotOf(t, tab, agent, s, role) : null;
    const open = Boolean(this.open[tab.id]);
    const stateWord = word?.replace(/^\S+ /, "").toLowerCase();

    // the state as a small mark (the robot shows it too): a spinner while working, else a dot in Velín's tone
    const mark = status === "working"
      ? div().flex_none().w(9).font_semibold().text_color(t.velin_spark ?? t.accent).frames(SPIN, 90).child(SPIN[0])
      : div().flex_none().size(7).rounded(4).bg(toneColor);
    const main = h_flex().w_full().min_w(0).gap(6).items_center()
      .child(div().flex_none().w(3).h(agent ? 40 : 32).rounded(2).bg(color))
      .child(bot ? div().flex_none().child(bot.el)
        : role ? badge(MOD, t, role, rowBg, 26)
        : div().flex_none().size(26).rounded(13).bg(t.raised).flex().items_center().justify_center()
          .children([programIcon(program, 14, t.muted)].filter(Boolean)))
      .child(v_flex().flex_1().min_w(0).gap(3)
        .child(h_flex().min_w(0).gap(4).items_center()
          .child(div().flex_1().min_w(0).truncate().text_size(13).font_semibold().text_color(t.foreground).child(title))
          .when(Boolean(agent), (el) => el.child(div().id(`fold-${tab.id}`).flex_none().size(16).rounded(4).flex().items_center().justify_center()
            .text_size(10).text_color(t.dim).hover((st) => st.bg(t.hover).text_color(t.foreground))
            .tooltip(open ? "Skrýt podrobnosti" : "Podrobnosti")
            .on_click((_e, cx) => { cx.stop_propagation?.(); this.fold(tab.id, cx); })
            .child(open ? "▾" : "▸"))))
        .child(h_flex().id(`st-${tab.id}`).min_w(0).gap(6).items_center().text_size(11)
          .tooltip(word ? `${word.replace(/^\S+ /, "")}${bot ? ` · robot: ${bot.word}` : ""}` : program?.name ?? "terminál")
          .child(word ? mark : div())
          .child(div().flex_none().text_color(role ? color : t.muted).child(role ?? (word ? stateWord : program?.name ?? "terminál")))
          .when(Boolean(since) && Boolean(word), (el) => el.child(div().flex_none().text_color(t.dim).child(elapsed(Date.now() - since))))
          // the running tool: its kind's icon on the kind's tint (as in the side panel's actions)
          .when(Boolean(bot?.kind), (el) => el.child(div().id(`kind-${tab.id}`).flex_none().size(16).rounded(4).flex().items_center().justify_center()
            .bg(t[`velin_${bot.kind}_bg`] ?? t.raised).tooltip(`${KIND_LABEL[bot.kind]} · ${bot.tool}`)
            .child(svg(KIND_ICON[bot.kind]).size(10).text_color(t[`velin_${bot.kind}`] ?? t.muted))))
          .child(div().flex_1())
          .when(fillPct != null, (el) => el.child(div().flex_none().font_semibold()
            .text_color(fillPct >= 60 ? fillColor : t.muted).child(`◔ ${Math.round(fillPct)} %`))))
        .when(showTask, (el) => el.child(h_flex().id(`task-${tab.id}`).min_w(0).gap(5).items_center()
          .cursor_pointer().hover((st) => st.opacity(0.8)).tooltip("Záznam úkolu")
          // a click here opens the record, not the session (as the fold button)
          .on_click((_e, cx) => { cx.stop_propagation?.(); openOverlay(popup({ mod: "velin-task", width: 520, height: 0.6, props: { id: task.id, project: task.project } })); })
          .child(taskChip(div, t, task.id, rec?.status))
          .when(Boolean(rec?.title), (e) => e.child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.foreground).child(rec.title))))))
      .when(role === "kolega" && (this.insights?.count ?? 0) > 0, (el) => el.child(div().id(`ins-${tab.id}`).flex_none().h(18).px(6).rounded(9)
        .bg(t.velin_spark_bg ?? t.raised).text_size(11).font_semibold().text_color(t.velin_spark ?? t.accent)
        .flex().items_center().tooltip("Nepřečtené postřehy kolegy k projektu").child(`★ ${this.insights.count}`)))
      .when(role === "orchestrator" && this.auto?.of(spaces().find((s) => s.active))?.on, (el) => el.child(letter(t, true)
        .id(`auto-${tab.id}`).tooltip("Automode zapnutý: orchestrátor pracuje bez potvrzování")))
      .when(status === "done" && !sel, (el) => el.child(div().flex_none().size(10).rounded(5).bg(t.accent).tooltip("Tah skončil, ještě jste ho neviděli")))
      .when(status === "blocked", (el) => el.child(div().flex_none().size(18).rounded(9).bg(t.velin_warn ?? t.blocked)
        .flex().items_center().justify_center().text_color(t.accent_foreground).text_size(11).font_semibold()
        .tooltip("Čeká na vaše schválení").child("!")));

    return v_flex().id(`s-${tab.id}`).relative().overflow_hidden().w_full().min_w(0).pl(4).pr(6).py(4).gap(3).rounded(8)
      .cursor_pointer()
      .when(sel, (el) => el.bg(rowBg)) // an unselected row is the list itself
      .hover((st) => st.bg(sel ? t.selected : t.hover))
      .on_click(() => { run("tab.select", { id: tab.id }); showCentre(run, "chat"); }) // a session is the chat
      .when(role === "kolega", (el) => el.on_hover((on, cx) => this.hover(tab.id, on, cx,
        () => this.insights.project ? { mod: "velin-insights", width: 520, height: 0.6, props: { project: this.insights.project, hover: true } } : null)))      .when(fillPct != null && hex(fillColor), (el) => el
        .child(div().absolute().top(0).left(0).h_full().w(`${fillPct}%`).bg(`${fillColor}${sel ? "30" : "22"}`))
        .child(div().absolute().top(0).h_full().w(2).left(`${fillPct}%`).bg(fillColor)
          .when(status === "working", (e) => e.loop("opacity", { from: 0.9, to: 0.25, period: 1600 }))
          .when(status !== "working", (e) => e.opacity(0.55))))
      .child(main).children(restoreRow(t, agent?.address ?? pane?.terminal))
      .when(open && Boolean(agent), (el) => el.child(this.details(t, s, fillPct, pane?.cwd)));
  }

  /** the folded part of a session: folder, model and effort, context in tokens, cost and lines */
  details(t, s, fillPct, cwd) {
    const line = (label, value, tip) => h_flex().min_w(0).gap(8).text_size(11)
      .when(Boolean(tip), (el) => el.id(`d-${label}`).tooltip(tip))
      .child(div().flex_none().w(46).text_color(t.dim).child(label))
      .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(value));
    const cw = s?.context_window;
    const cost = s?.cost;
    const h = home();
    const where = cwd === h ? "~" : cwd?.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
    const rows = [
      cwd ? line("složka", where, cwd) : null,
      s?.model?.display_name ? line("model", [s.model.display_name, s.effort?.level ? `effort ${EFFORT[s.effort.level] ?? s.effort.level}` : null].filter(Boolean).join(" · ")) : null,
      cw?.total_input_tokens != null ? line("kontext", `${kilo(cw.total_input_tokens)} / ${kilo(cw.context_window_size)} tokenů`,
        `Tokeny z celého okna. ${fillPct != null ? `${Math.round(fillPct)} % nahoře je` : "Procento je"} z okna automatického zhuštění, jako /context v Claude Code.`) : null,
      cost?.total_cost_usd != null ? line("cena", `~$${cost.total_cost_usd.toFixed(2)}${cost.total_lines_added || cost.total_lines_removed ? ` · +${cost.total_lines_added ?? 0} −${cost.total_lines_removed ?? 0}` : ""}`,
        "Cena podle Claude Code; řádky přidané a odebrané v tomto sezení.") : null,
    ].filter(Boolean);
    return v_flex().gap(1).pl(9).pt(3).border_t(1).border_color(t.border)
      .children(rows.length ? rows : [div().text_size(11).text_color(t.dim).child("Podrobnosti přijdou s první odpovědí agenta.")]);
  }

  fold(id, cx) {
    this.open[id] = !this.open[id];
    if (!this.open[id]) delete this.open[id];
    localStorage.setItem("open", JSON.stringify(this.open));
    cx.notify();
  }

  /** the agent's own robot (Velín's RobotAvatar) for its row, following its state; and the tool it runs */
  robotOf(t, tab, agent, s, role) {
    const term = terminals().find((k) => k.address === agent.address);
    const conv = conversation(agent, term, this.hook[agent.address], s);
    const sleep = Number(settings().robotSleep ?? 5);
    const robot = this.avatar.robot(agent.address, role ?? "", (Number.isFinite(sleep) ? sleep : 5) * 60000, settings().avatars);
    robot.zoom = Number(look()?.zoom) || 1; // drawn one sheet pixel to one screen pixel
    robot.follow(conv, role === "kolega" ? kolegaMoment(conv, this.hook[agent.address], this.nudge) : null);
    const shown = this.avatar.element(t, robot, settings().robot !== false && !checking(), `robot-${tab.id}`);
    return { el: shown.el, word: shown.word, kind: conv.tool ? toolKind(conv.tool) : null, tool: conv.tool };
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

  render() {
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
    this.avatar.keep(all.map((a) => a.address)); // robots of ended sessions go

    const helpersOf = (address, depth = 0) => depth > 3 ? [] : live
      .filter((k) => k.parent === address && !allPanes.some((p) => p.terminal === k.address))
      .flatMap((k) => [this.helper(t, k, depth), ...helpersOf(k.address, depth + 1)]);

    return v_flex().id("root").size_full().bg(glass(t.chrome)).p(8).gap(6)
      .child(h_flex().h(26).px(4).items_center()
        .child(div().flex_1().text_size(11.5).font_semibold().text_color(t.muted).child(`SEZENÍ${tabs.length ? ` · ${tabs.length}` : ""}`))
        .child(div().id("new-session").size(24).rounded(6).flex().items_center().justify_center().cursor_pointer()
          .text_color(t.velin_spark ?? t.accent).hover((s) => s.bg(t.velin_spark_bg ?? t.hover))
          .tooltip("Nové sezení (role)")
          .on_click(() => openOverlay(popup({ mod: MOD, props: { menu: "new" }, width: 300, height: 450 })))
          .child(svg("mods/workspace-chrome/plus.svg").size(14))))
      .child(v_flex().id("list").flex_1().min_h(0).overflow_y_scrollbar().gap(2)
        .when(!space, (el) => el.child(div().p(8).text_size(12).text_color(t.dim).child("Otevřete projekt tlačítkem + nahoře.")))
        .children(tabs.flatMap((tab) => {
          const agent = all.find((a) => a.tab === tab.id);
          const pane = allPanes.find((p) => p.tab === tab.id);
          return [this.row(t, tab, agent, pane), ...(agent ? helpersOf(agent.address) : [])];
        })));
  }
}
