// Velín's settings dialog (the gear in the top bar). Sections:
// - Vzhled: the theme (as the top bar's button), the wallpaper of the theme, how much of it shows
//   through the terminal, the place the sun is counted for in "auto";
// - Robot: smooth animation, falls asleep after;
// - Programy: what Velín needs, installed or missing and what stops working without it (Velín's
//   Setup panel): claude, git, python3, hc, magick, curl and spai (its file can be chosen).
// Everything is saved at once (shared/settings.js: ~/.config/herdr-app/velin/settings.json).
// The gap, the font and the keys stay in Herdr's settings (a button at the bottom opens them).

import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex, Input, InputState } from "gpui-base";
import { theme, run, props, closeOverlay, exec, home, pickFiles, checking } from "herdr";
import { settings, save, file, PLACES, OPACITY } from "./shared/settings.js";
import { AUTO, CYCLE, LABEL, choice, choose, slotNow } from "./shared/theme.js";

const SLEEP = [[0, "nikdy"], [5, "5 min"], [15, "15 min"], [30, "30 min"]];

// Velín's Setup: the program, what it is for, what stops without it, how to get it (Linux)
const PROGRAMS = [
  { name: "claude", why: "sezení agentů", without: "nejde spustit žádné sezení", how: "npm i -g @anthropic-ai/claude-code" },
  { name: "git", why: "čip gitu, worktree agentů", without: "hlavička sezení neukáže větev", how: "balíček git" },
  { name: "python3", why: "boční panel čte transkript sezení", without: "boční panel neukáže nástroje a plán", how: "balíček python" },
  { name: "hc", why: "pomocníci agentů (hc run, hc send)", without: "seznam sezení neukáže pomocníky", how: "herdr-core z herdr.dev" },
  { name: "magick", why: "tapety motivů (install.sh)", without: "install.sh nepřipraví noční tapetu", how: "balíček imagemagick", optional: true },
  { name: "curl", why: "stažení noční tapety (install.sh)", without: "install.sh nestáhne noční tapetu", how: "balíček curl", optional: true },
  { name: "spai", why: "úkoly SPAI (Kanban)", without: "Kanban je jen ke čtení", how: "cargo install --path cli v repu spai, nebo vyberte soubor", optional: true },
];

export default class Settings extends View {
  init(_props, cx) {
    this.found = {}; // program -> path, "" when missing, undefined while checking
    const s = settings();
    this.lat = InputState.new({ placeholder: "zeměpisná šířka", value: String(s.lat) });
    this.lon = InputState.new({ placeholder: "zeměpisná délka", value: String(s.lon) });
    const own = (_e, cx) => {
      const lat = Number(this.lat.value().replace(",", "."));
      const lon = Number(this.lon.value().replace(",", "."));
      if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
        cx.spawn(async () => save({ place: "vlastni", lat, lon }));
      }
    };
    this.lat.on("change", own);
    this.lon.on("change", own);
    if (!checking()) this.check(cx);
  }

  // Which programs are installed: one `sh -c 'command -v …'` per program; spai also from the setting
  // and ~/.cargo/bin (as pi-spai looks for it).
  check(cx) {
    this.found = {};
    cx.notify();
    cx.spawn(async (cx) => {
      for (const p of PROGRAMS) {
        let path = "";
        const own = p.name === "spai" ? settings().spai : "";
        const candidates = own ? [own] : [p.name, ...(p.name === "spai" ? [`${home()}/.cargo/bin/spai`] : [])];
        for (const c of candidates) {
          try {
            const r = await exec("sh", ["-c", 'command -v "$1"', "sh", c], { timeout: 5000 });
            if (r.code === 0 && r.stdout.trim()) { path = r.stdout.trim(); break; }
          } catch {}
        }
        this.found[p.name] = path;
        cx.notify();
      }
    });
  }

  // -- small widgets ---------------------------------------------------------------------------

  section(t, title, ...rows) {
    return v_flex().gap(2)
      .child(div().pt(10).pb(4).text_size(10.5).font_semibold().text_color(t.dim).child(title))
      .child(v_flex().rounded(8).border(1).border_color(t.border).bg(t.surface).children(rows));
  }

  // a setting: the name and its hint, the control on the right (a switch, a mark) or under the text
  // (a choice of several), so the dialog reads the same at any width
  row(t, id, label, hint, control, last = false, below = false) {
    const text = v_flex().flex_1().min_w(0).gap(1)
      .child(div().text_size(12.5).text_color(t.foreground).child(label))
      .when(Boolean(hint), (el) => el.child(div().text_size(11).text_color(t.muted).child(hint)));
    return v_flex().id(id).px(12).py(8).gap(7)
      .when(!last, (el) => el.border_b(1).border_color(t.border))
      .child(below ? text : h_flex().gap(12).items_center().child(text).child(control))
      .when(below, (el) => el.child(h_flex().child(control)));
  }

  // a switch: the track in the accent when on
  toggle(t, id, on, action, enabled = true) {
    return div().id(id).flex_none().w(34).h(18).rounded(9).p(2).flex().items_center()
      .bg(on ? t.accent : t.border).when(on, (el) => el.justify_end())
      .when(!enabled, (el) => el.opacity(0.4))
      .when(enabled, (el) => el.cursor_pointer().on_click(action))
      .child(div().size(14).rounded(7).bg(on ? t.accent_foreground : t.muted));
  }

  // segmented choice: the chosen one on the theme's selection with the accent text
  choices(t, id, items, value, pick, enabled = true) {
    return h_flex().flex_none().gap(2).p(2).rounded(6).bg(t.chrome).border(1).border_color(t.border)
      .when(!enabled, (el) => el.opacity(0.4))
      .children(items.map(([v, label]) => {
        const on = v === value;
        return div().id(`${id}-${v}`).px(8).h(22).flex().items_center().rounded(4).text_size(11.5)
          .bg(on ? t.selected : t.chrome).text_color(on ? t.foreground : t.muted).when(on, (el) => el.font_semibold())
          .when(enabled && !on, (el) => el.cursor_pointer().hover((s) => s.bg(t.hover)).on_click(() => pick(v)))
          .child(label);
      }));
  }

  button(t, id, label, action) {
    return div().id(id).flex_none().h(26).px(10).flex().items_center().rounded(6).text_size(11.5).cursor_pointer()
      .bg(t.raised).border(1).border_color(t.border).text_color(t.foreground).hover((s) => s.bg(t.hover))
      .on_click(action).child(label);
  }

  // -- sections ----------------------------------------------------------------------------------

  look(t, s) {
    const c = choice();
    const themes = [[AUTO, "Auto"], ...CYCLE.map((n) => [n, LABEL[n]])];
    const places = Object.entries(PLACES).map(([k, p]) => [k, p.label]);
    return this.section(t, "VZHLED",
      this.row(t, "r-theme", "Motiv", c === AUTO ? `Automaticky podle slunce, teď ${LABEL[slotNow()]}` : "Pevně zvolený",
        this.choices(t, "theme", themes, c, (v) => choose(v)), false, true),
      this.row(t, "r-wall", "Tapeta podle motivu",
        "Pod oknem obrázek motivu: Den, Svítání, Soumrak, Noc (Klasický je bez tapety).",
        this.toggle(t, "wall", s.wallpaper, (_e, cx) => cx.spawn(async () => save({ wallpaper: !s.wallpaper })))),
      this.row(t, "r-opacity", "Krytí terminálu", s.wallpaper ? "Kolik barvy motivu leží na tapetě za textem terminálu." : "Jen s tapetou.",
        this.choices(t, "opacity", OPACITY.map((o) => [o, `${Math.round(o * 100)} %`]), s.terminalOpacity,
          (v) => save({ terminalOpacity: v }), s.wallpaper), false, true),
      this.row(t, "r-place", "Místo pro slunce", "Podle něj Auto přepíná Den, Svítání, Soumrak a Noc.",
        this.choices(t, "place", places, s.place, (v) => save({ place: v })), s.place !== "vlastni", true),
      ...(s.place === "vlastni" ? [this.row(t, "r-own", "Vlastní místo", "Šířka a délka ve stupních (Praha 50,08 a 14,42).",
        h_flex().flex_none().gap(6)
          .child(div().w(90).h(26).px(6).flex().items_center().rounded(5).border(1).border_color(t.border).bg(t.chrome)
            .child(Input.new(this.lat).flex_1().text_size(12).text_color(t.foreground)))
          .child(div().w(90).h(26).px(6).flex().items_center().rounded(5).border(1).border_color(t.border).bg(t.chrome)
            .child(Input.new(this.lon).flex_1().text_size(12).text_color(t.foreground))), true, true)] : []));
  }

  robot(t, s) {
    return this.section(t, "ROBOT",
      this.row(t, "r-smooth", "Plynulý robot", "Animace po snímcích; vypnuto = robot jen mění pózy (šetří procesor).",
        this.toggle(t, "smooth", s.robot, (_e, cx) => cx.spawn(async () => save({ robot: !s.robot })))),
      this.row(t, "r-sleep", "Robot usne po", "Když se v sezení nic neděje.",
        this.choices(t, "sleep", SLEEP, s.robotSleep, (v) => save({ robotSleep: v })), true, true));
  }

  programs(t, s) {
    const rows = PROGRAMS.map((p, i) => {
      const path = this.found[p.name];
      const state = path === undefined ? ["…", t.dim, "zjišťuji"] : path ? ["✓", t.velin_ok ?? t.done, path]
        : p.optional ? ["○", t.muted, `volitelný: ${p.without}`] : ["✕", t.velin_err ?? t.blocked, `chybí: ${p.without}`];
      const hint = path || path === undefined ? `${p.why} · ${state[2]}` : `${state[2]} · ${p.how}`;
      const mark = div().flex_none().w(16).text_size(13).font_semibold().text_color(state[1]).child(state[0]);
      const control = p.name !== "spai" ? mark : h_flex().flex_none().gap(6).items_center()
        .when(Boolean(s.spai), (el) => el.child(this.button(t, "spai-clear", "Z PATH", (_e, cx) =>
          cx.spawn(async (cx) => { await save({ spai: "" }); this.check(cx); }))))
        .child(this.button(t, "spai-pick", "Vybrat soubor…", (_e, cx) => cx.spawn(async (cx) => {
          const files = await pickFiles({ prompt: "Program spai" });
          if (files?.[0]) { await save({ spai: files[0] }); this.check(cx); }
        })))
        .child(mark);
      return this.row(t, `p-${p.name}`, p.name, hint, control, i === PROGRAMS.length - 1);
    });
    return v_flex()
      .child(h_flex().items_end()
        .child(div().flex_1().pt(10).pb(4).text_size(10.5).font_semibold().text_color(t.dim).child("PROGRAMY"))
        .child(div().pb(4).child(this.button(t, "recheck", "Znovu zkontrolovat", (_e, cx) => this.check(cx)))))
      .child(v_flex().rounded(8).border(1).border_color(t.border).bg(t.surface).children(rows));
  }

  render() {
    const t = theme();
    const s = settings();
    const close = () => closeOverlay(props()?.overlay);
    return v_flex().id("root").size_full().bg(t.popover ?? t.background).text_color(t.foreground)
      .child(h_flex().flex_none().h(44).px(16).items_center().border_b(1).border_color(t.border)
        .child(div().flex_1().text_size(14).font_semibold().child("Nastavení Velínu"))
        .child(div().id("close").size(26).rounded(6).flex().items_center().justify_center().cursor_pointer()
          .text_color(t.muted).hover((st) => st.bg(t.hover).text_color(t.foreground)).tooltip("Zavřít (Esc)")
          .on_click(close).child(svg("mods/workspace-chrome/x.svg").size(13))))
      .child(v_flex().id("body").flex_1().min_h(0).overflow_y_scrollbar().px(16).pb(12)
        .child(this.look(t, s))
        .child(this.robot(t, s))
        .child(this.programs(t, s)))
      .child(h_flex().flex_none().h(44).px(16).gap(8).items_center().border_t(1).border_color(t.border)
        .child(div().flex_1().truncate().text_size(10.5).text_color(t.dim).child(file().replace(home(), "~")))
        .child(this.button(t, "herdr-settings", "Nastavení Herdru…", () => { close(); run("app.settings", {}); }))
        .child(div().id("done").flex_none().h(26).px(12).flex().items_center().rounded(6).text_size(11.5).font_semibold()
          .cursor_pointer().bg(t.accent).text_color(t.accent_foreground).hover((st) => st.opacity(0.85))
          .on_click(close).child("Hotovo")));
  }
}
