// Velín's project tabs: one Herdr space per project, across the top of the window.
// A badge says what needs you: "!" an agent waits for you, a dot a turn finished unseen,
// a spinner someone works. Click a tab to show the project, "+" opens a folder as a new one.

import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, theme, run, pickFolder, keys, window, layout, settings, props, openOverlay, closeOverlay } from "herdr";

const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

function badge(t, status) {
  if (status === "blocked") {
    return div().flex_none().px(5).rounded(7).bg(t.blocked).text_color(t.accent_foreground).text_size(10).font_semibold().child("!");
  }
  if (status === "done") return div().flex_none().size(7).rounded(4).bg(t.done);
  if (status === "working") return div().flex_none().w(10).text_size(11).text_color(t.working).frames(SPIN, 90).child(SPIN[0]);
  return null;
}

// The palette key as bound, or none when unbound.
function paletteKey() {
  const mac = window()?.platform === "macos";
  const b = keys().find((k) => k.section === "global" && k.action === "app.palette");
  if (!b) return null;
  const names = { cmd: mac ? "⌘" : "Ctrl+", ctrl: mac ? "⌃" : "Ctrl+", shift: mac ? "⇧" : "Shift+", alt: mac ? "⌥" : "Alt+" };
  return b.keys.split("-").map((p) => names[p.toLowerCase()] ?? p.toUpperCase()).join("");
}

// Velín's themes (themes/velin-*.json), light ones first, in Velín's words.
const THEMES = [
  { name: "velin-day", label: "Den", dark: false },
  { name: "velin-classic", label: "Klasický", dark: false },
  { name: "velin-dawn", label: "Svítání", dark: true },
  { name: "velin-dusk", label: "Soumrak", dark: true },
  { name: "velin-night", label: "Noc", dark: true },
];

// The theme shown now: the layout's root theme for the current appearance.
function currentTheme() {
  const th = layout()?.theme;
  const dark = Boolean(settings()?.dark);
  return typeof th === "string" ? th : th?.[dark ? "dark" : "light"] ?? null;
}

// A layout node's hidden flag as shown now (the layout plus the person's clicks).
function hidden(node, id) {
  if (!node || typeof node !== "object") return false;
  if (node.id === id) return Boolean(node.hidden);
  return (node.children ?? []).some((c) => hidden(c, id));
}

export default class Projects extends View {
  // Shows or hides a side of the window (the layout keeps the choice).
  toggle(t, id, iconName, hint) {
    const shown = !hidden(layout(), id);
    return div().id(`toggle-${id}`).flex_none().size(26).rounded(6).flex().items_center().justify_center().cursor_pointer()
      .text_color(shown ? t.foreground : t.dim).hover((st) => st.bg(t.hover))
      .tooltip(`${shown ? "Skrýt" : "Ukázat"}: ${hint}`)
      .on_click(() => run("layout.toggle", { id }))
      .child(svg(`mods/workspace-chrome/${iconName}.svg`).size(14));
  }

  // Velín's theme button: a click takes the next theme of this appearance, ▾ lists them all.
  themeButton(t) {
    const now = currentTheme();
    const dark = Boolean(settings()?.dark);
    const same = THEMES.filter((x) => x.dark === dark);
    const label = THEMES.find((x) => x.name === now)?.label ?? now ?? "Motiv";
    const next = same[(same.findIndex((x) => x.name === now) + 1) % same.length];
    return h_flex().flex_none().h(26).items_center().rounded(6).border(1).border_color(t.border).text_size(11.5)
      .child(div().id("theme-next").h_full().px(8).flex().items_center().rounded_l(6).cursor_pointer()
        .text_color(t.muted).hover((st) => st.bg(t.hover).text_color(t.foreground))
        .tooltip(`Motiv: další (${next.label})`)
        .on_click(() => run("app.theme", { name: next.name }))
        .child(label))
      .child(div().id("theme-menu").h_full().px(5).flex().items_center().rounded_r(6).border_l(1).border_color(t.border).cursor_pointer()
        .text_color(t.muted).hover((st) => st.bg(t.hover).text_color(t.foreground))
        .tooltip("Všechny motivy")
        .on_click(() => openOverlay({ mod: "velin-projects", props: { menu: "theme" }, kind: "popup", width: 190, height: 214 }))
        .child(svg("mods/workspace-chrome/chevron-down.svg").size(12)));
  }

  smallButton(t, id, label, hint, command) {
    return div().id(id).flex_none().h(26).px(6).flex().items_center().rounded(6).cursor_pointer().text_size(11.5)
      .text_color(t.muted).hover((st) => st.bg(t.hover).text_color(t.foreground))
      .tooltip(hint).on_click(() => run(command, {})).child(label);
  }

  // The ▾ popup: every Velín theme; picking one sets that half (light or dark) of the layout.
  themeMenu(t) {
    const now = currentTheme();
    const p = props();
    const row = (x) => h_flex().id(`tm-${x.name}`).h(28).px(10).gap(8).items_center().rounded(5).cursor_pointer()
      .text_size(12.5).text_color(t.foreground).hover((st) => st.bg(t.hover))
      .on_click(() => { closeOverlay(p.overlay); run("app.theme", { name: x.name }); })
      .child(div().w(12).text_color(t.accent).child(x.name === now ? "✓" : ""))
      .child(div().flex_1().child(x.label))
      .child(div().text_size(10.5).text_color(t.dim).child(x.dark ? "tmavý" : "světlý"));
    return v_flex().id("theme-menu-root").size_full().p(6).gap(1).bg(t.popover)
      .child(div().px(10).py(4).text_size(10.5).font_semibold().text_color(t.dim).child("MOTIV"))
      .children(THEMES.map(row));
  }

  render(cx) {
    const t = theme();
    if (props()?.menu === "theme") return this.themeMenu(t);
    const list = spaces();
    const key = paletteKey();
    return h_flex().id("root").size_full().px(8).gap(4).items_center().bg(t.chrome).border_b(1).border_color(t.border)
      .text_size(12.5)
      .children(list.map((s) => {
        const active = s.active;
        return h_flex().id(`p-${s.id}`).flex_none().max_w(220).h(28).px(10).gap(6).items_center().rounded(6)
          .cursor_pointer()
          .bg(active ? t.surface : t.chrome)
          .border(1).border_color(active ? t.border : t.chrome)
          .text_color(active ? t.foreground : t.muted)
          .hover((st) => st.bg(active ? t.surface : t.hover))
          .on_click(() => run("space.select", { id: s.id }))
          .tooltip(s.folder || s.name)
          .child(div().truncate().when(active, (el) => el.font_semibold()).child(s.machine ? `${s.machine}: ${s.name}` : s.name))
          .when(Boolean(badge(t, s.status)), (el) => el.child(badge(t, s.status)));
      }))
      .child(div().id("new-project").flex_none().size(26).rounded(6).flex().items_center().justify_center().cursor_pointer()
        .text_color(t.muted).hover((st) => st.bg(t.hover).text_color(t.foreground))
        .tooltip("Otevřít projekt (složku)")
        .on_click((_e, cx) => cx.spawn(async () => {
          const folder = await pickFolder({ prompt: "Složka projektu" });
          if (folder) run("space.new", { folder });
        }))
        .child(svg("mods/workspace-chrome/plus.svg").size(14)))
      .child(div().flex_1())
      .child(this.themeButton(t))
      .child(this.smallButton(t, "zoom-out", "A−", "Menší písmo", "app.zoom_out"))
      .child(this.smallButton(t, "zoom-in", "A+", "Větší písmo", "app.zoom_in"))
      .child(div().w(6))
      .child(this.toggle(t, "sessions", "panel-left", "Seznam sezení"))
      .child(this.toggle(t, "side", "panel-right", "Boční panel"))
      .child(div().id("palette").flex_none().px(8).text_size(11.5).text_color(t.dim).cursor_pointer()
        .hover((st) => st.text_color(t.muted))
        .on_click(() => run("app.palette"))
        .child(key ? `${key}  příkazy` : "příkazy"))
      .child(div().id("settings").flex_none().size(26).rounded(6).flex().items_center().justify_center().cursor_pointer()
        .text_color(t.muted).hover((st) => st.bg(t.hover).text_color(t.foreground))
        .tooltip("Nastavení")
        .on_click(() => run("app.settings", {}))
        .child(svg("mods/workspace-chrome/settings.svg").size(14)));
  }
}
