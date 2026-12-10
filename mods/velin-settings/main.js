// Velín's settings dialog (the gear in the top bar). Sections:
// - Vzhled: the theme (only here; the top bar applies it), the wallpaper of the theme, how much of it shows
//   through the terminal, the place the sun is counted for in "auto";
// - Robot: smooth animation, falls asleep after;
// - Programy: what Velín needs, installed or missing and what stops working without it (Velín's
//   Setup panel): claude, git, hc, magick, curl and spai (its file can be chosen).
// Everything is saved at once (shared/settings.js: ~/.config/herdr-app/velin/settings.json).
// The gap, the font and the keys stay in Herdr's settings (a button at the bottom opens them).

import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex, Input, InputState } from "gpui-base";
import { theme, run, props, closeOverlay, exec, home, pickFiles, checking, shared } from "herdr";
import { settings, save, file, ERROR_KEY, PLACES, OPACITY } from "./shared/settings.js";
import { AUTO, CYCLE, LABEL, choice, choose, slotNow } from "./shared/theme.js";
import { section, row, toggle, choices, button } from "./shared/ui.js";

const AVATARS = [["robot", "Roboti"], ["meiji", "Venkov (Meidži)"]];
const SLEEP = [[0, "nikdy"], [5, "5 min"], [15, "15 min"], [30, "30 min"]];

// Velín's Setup: the program, what it is for, what stops without it, how to get it (Linux)
const PROGRAMS = [
  { name: "claude", why: "sezení agentů", without: "nejde spustit žádné sezení", how: "npm i -g @anthropic-ai/claude-code" },
  { name: "git", why: "čip gitu, worktree agentů", without: "hlavička sezení neukáže větev", how: "balíček git" },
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
      if (!this.lat.value().trim() || !this.lon.value().trim()) return; // empty would be Number("") = 0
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

  // -- sections ----------------------------------------------------------------------------------

  look(t, s) {
    const c = choice();
    const themes = [[AUTO, "Auto"], ...CYCLE.map((n) => [n, LABEL[n]])];
    const places = Object.entries(PLACES).map(([k, p]) => [k, p.label]);
    return section(t, "VZHLED", [
      row(t, "r-theme", "Motiv", c === AUTO ? `Automaticky podle slunce, teď ${LABEL[slotNow()]}` : "Pevně zvolený",
        choices(t, "theme", themes, c, (v) => choose(v)), false, true),
      row(t, "r-wall", "Tapeta podle motivu",
        "Pod oknem obrázek motivu: Den, Svítání, Soumrak, Noc (Klasický je bez tapety).",
        toggle(t, "wall", s.wallpaper, (_e, cx) => cx.spawn(async () => save({ wallpaper: !s.wallpaper })))),
      row(t, "r-opacity", "Krytí terminálu", s.wallpaper ? "Kolik barvy motivu leží na tapetě za textem terminálu." : "Jen s tapetou.",
        choices(t, "opacity", OPACITY.map((o) => [o, `${Math.round(o * 100)} %`]), s.terminalOpacity,
          (v) => save({ terminalOpacity: v }), s.wallpaper), false, true),
      row(t, "r-place", "Místo pro slunce", "Podle něj Auto přepíná Den, Svítání, Soumrak a Noc.",
        choices(t, "place", places, s.place, (v) => save({ place: v })), s.place !== "vlastni", true),
      ...(s.place === "vlastni" ? [row(t, "r-own", "Vlastní místo", "Šířka a délka ve stupních (Praha 50,08 a 14,42).",
        h_flex().flex_none().gap(6)
          .child(div().w(90).h(26).px(6).flex().items_center().rounded(5).border(1).border_color(t.border).bg(t.chrome)
            .child(Input.new(this.lat).flex_1().text_size(12).text_color(t.foreground)))
          .child(div().w(90).h(26).px(6).flex().items_center().rounded(5).border(1).border_color(t.border).bg(t.chrome)
            .child(Input.new(this.lon).flex_1().text_size(12).text_color(t.foreground))), true, true)] : [])]);
  }

  robot(t, s) {
    return section(t, "ROBOT", [
      row(t, "r-smooth", "Plynulý robot", "Animace po snímcích; vypnuto = robot jen mění pózy (šetří procesor).",
        toggle(t, "smooth", s.robot, (_e, cx) => cx.spawn(async () => save({ robot: !s.robot })))),
      row(t, "r-sleep", "Robot usne po", "Když se v sezení nic neděje.",
        choices(t, "sleep", SLEEP, s.robotSleep, (v) => save({ robotSleep: v })), true, true),
      row(t, "r-avatars", "Postavy", "Vzhled postav v seznamu sezení; role bez postavy v sadě zůstane robotem.",
        choices(t, "avatars", AVATARS, s.avatars, (v) => save({ avatars: v })), true, true)]);
  }

  approval(t, s) {
    return section(t, "SCHVALOVÁNÍ", [
      row(t, "a-focus", "Ukázat schvalování", "Když agent nebo orchestrátor čeká na schválení, Herdr přepne na jeho terminál.",
        toggle(t, "focus", s.focusOnApproval, (_e, cx) => cx.spawn(async () => save({ focusOnApproval: !s.focusOnApproval }))), true)]);
  }

  programs(t, s) {
    const rows = PROGRAMS.map((p, i) => {
      const path = this.found[p.name];
      const state = path === undefined ? ["…", t.dim, "zjišťuji"] : path ? ["✓", t.velin_ok ?? t.done, path]
        : p.optional ? ["○", t.muted, `volitelný: ${p.without}`] : ["✕", t.velin_err ?? t.blocked, `chybí: ${p.without}`];
      const hint = path || path === undefined ? `${p.why} · ${state[2]}` : `${state[2]} · ${p.how}`;
      const mark = div().flex_none().w(16).text_size(13).font_semibold().text_color(state[1]).child(state[0]);
      const control = p.name !== "spai" ? mark : h_flex().flex_none().gap(6).items_center()
        .when(Boolean(s.spai), (el) => el.child(button(t, "spai-clear", "Z PATH", (_e, cx) =>
          cx.spawn(async (cx) => { await save({ spai: "" }); this.check(cx); }))))
        .child(button(t, "spai-pick", "Vybrat soubor…", (_e, cx) => cx.spawn(async (cx) => {
          const files = await pickFiles({ prompt: "Program spai" });
          if (files?.[0]) { await save({ spai: files[0] }); this.check(cx); }
        })))
        .child(mark);
      return row(t, `p-${p.name}`, p.name, hint, control, i === PROGRAMS.length - 1);
    });
    return section(t, "PROGRAMY", rows, button(t, "recheck", "Znovu zkontrolovat", (_e, cx) => this.check(cx)));
  }

  render() {
    const t = theme();
    const s = settings();
    const bad = shared(ERROR_KEY);
    const close = () => closeOverlay(props()?.overlay);
    return v_flex().id("root").size_full().bg(t.popover ?? t.background).text_color(t.foreground)
      .child(h_flex().flex_none().h(44).px(16).items_center().border_b(1).border_color(t.border)
        .child(div().flex_1().text_size(14).font_semibold().child("Nastavení Velínu"))
        .child(div().id("close").size(26).rounded(6).flex().items_center().justify_center().cursor_pointer()
          .text_color(t.muted).hover((st) => st.bg(t.hover).text_color(t.foreground)).tooltip("Zavřít (Esc)")
          .on_click(close).child(svg("mods/workspace-chrome/x.svg").size(13))))
      .child(v_flex().id("body").flex_1().min_h(0).overflow_y_scrollbar().px(16).pb(12)
        .when(Boolean(bad), (el) => el.child(div().flex_none().mt(10).text_size(12).font_semibold().text_color(t.velin_err ?? t.blocked)
          .child(`settings.json nejde přečíst (${bad}): oprav soubor ručně, jinak se změna neuloží`)))
        .child(this.look(t, s))
        .child(this.robot(t, s))
        .child(this.approval(t, s))
        .child(this.programs(t, s)))
      .child(h_flex().flex_none().h(44).px(16).gap(8).items_center().border_t(1).border_color(t.border)
        .child(div().flex_1().truncate().text_size(10.5).text_color(t.dim).child(file().replace(home(), "~")))
        .child(button(t, "herdr-settings", "Nastavení Herdru…", () => { close(); run("app.settings", {}); }))
        .child(button(t, "done", "Hotovo", close, { primary: true })));
  }
}
