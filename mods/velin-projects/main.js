// Velín's project tabs: one Herdr space per project, across the top of the window.
// A badge on a project that is not shown (Velín): "!" on the warning colour while a request waits
// for approval there, a dot in the accent when a turn finished unseen; a spinner while someone works.
// "×" closes a project (after asking), only while more than one is open,
// a spinner someone works. Click a tab to show the project, "+" opens a folder as a new one.
// The theme is chosen in Nastavení Velínu (⚙); this bar applies it and lets "auto" follow the sun.
// Text size is Herdr's zoom (Ctrl+= / Ctrl+- / Ctrl+0).

import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, theme, run, pickFolder, keys, window, layout, openOverlay, checking } from "herdr";
import { AUTO, choice, apply, look } from "./shared/theme.js";
import { glass, load } from "./shared/settings.js";
import { AutoStates, letter } from "./shared/automode.js";


const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

function badge(t, status) {
  if (status === "blocked") {
    return div().flex_none().size(16).rounded(8).flex().items_center().justify_center().bg(t.velin_warn ?? t.blocked)
      .text_color(t.accent_foreground).text_size(10).font_semibold().tooltip("Čeká na vaše schválení").child("!");
  }
  if (status === "done") return div().flex_none().size(8).rounded(4).bg(t.accent).tooltip("Tah skončil, ještě jste ho neviděli");
  if (status === "working") return div().flex_none().w(10).text_size(11).text_color(t.velin_spark ?? t.working).frames(SPIN, 90).child(SPIN[0]);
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

  init(_props, cx) {
    this.auto = new AutoStates();
    if (checking()) return;
    this.auto.start(cx);
    // Show the chosen theme now, and let "auto" follow the sun.
    cx.spawn(async () => { await load(); apply(); });
    cx.timer.every(60000, () => { if (choice() === AUTO) apply(); });
    // a setting changed the look (wallpaper, terminal opacity, place of the sun): show it within a second
    cx.timer.every(1000, () => {
      const want = JSON.stringify(look());
      if (this.look !== undefined && this.look !== want) apply();
      this.look = want;
    });
  }

  render() {
    const t = theme();
    const list = spaces();
    const key = paletteKey();
    return h_flex().id("root").size_full().px(8).gap(4).items_center().bg(glass(t.chrome)).border_b(1).border_color(t.border)
      .text_size(12.5)
      .children(list.map((s) => {
        const active = s.active;
        const au = this.auto.of(s); // automode of this project: a bold "A" while on, a muted one on the active chip to switch it on
        return h_flex().id(`p-${s.id}`).flex_none().max_w(220).h(28).px(10).gap(6).items_center().rounded(6)
          .cursor_pointer()
          .bg(active ? t.surface : t.chrome)
          .border(1).border_color(active ? t.accent : t.chrome)
          .text_color(active ? t.foreground : t.muted)
          .hover((st) => st.bg(active ? t.surface : t.hover))
          .on_click(() => run("space.select", { id: s.id }))
          .tooltip(s.folder || s.name)
          .child(div().truncate().when(active, (el) => el.font_semibold()).child(s.machine ? `${s.machine}: ${s.name}` : s.name))
          .when(Boolean(au) && (au.on || active), (el) => el.child(letter(t, au.on).id(`auto-${s.id}`).cursor_pointer()
            .tooltip(`Automode tohoto projektu: ${au.on ? "zapnuto" : "vypnuto"}`)
            .on_click((_e, cx) => { cx.stop_propagation?.(); cx.spawn(() => this.auto.toggle(s, cx)); })))
          .when(!active && Boolean(badge(t, s.status)), (el) => el.child(badge(t, s.status)))
          .when(list.length > 1, (el) => el.child(div().id(`close-${s.id}`).flex_none().size(16).rounded(4).flex().items_center()
            .justify_center().text_color(t.dim).hover((st) => st.bg(t.hover).text_color(t.foreground))
            .tooltip("Zavřít projekt")
            .on_click((_e, cx) => {
              cx.stop_propagation?.();
              openOverlay({ mod: "velin-confirm", kind: "dialog", width: 420, height: 170, props: {
                title: `Zavřít projekt ${s.name}?`,
                detail: "Ukončí všechna jeho sezení a terminály.",
                yes: "Zavřít",
                command: { name: "space.close", args: { id: s.id, confirmed: true } },
              } });
            })
            .child(svg("mods/workspace-chrome/x.svg").size(11))));
      }))
      .child(div().id("new-project").flex_none().size(26).rounded(6).flex().items_center().justify_center().cursor_pointer()
        .text_color(t.velin_spark ?? t.muted).hover((st) => st.bg(t.velin_spark_bg ?? t.hover))
        .tooltip("Otevřít projekt (složku)")
        .on_click((_e, cx) => cx.spawn(async () => {
          const folder = await pickFolder({ prompt: "Složka projektu" });
          if (folder) run("space.new", { folder });
        }))
        .child(svg("mods/workspace-chrome/plus.svg").size(14)))
      .child(div().flex_1())
      .child(this.toggle(t, "sessions", "panel-left", "Seznam sezení"))
      .child(this.toggle(t, "side", "panel-right", "Boční panel"))
      .child(div().id("palette").flex_none().px(8).text_size(11.5).text_color(t.dim).cursor_pointer()
        .hover((st) => st.text_color(t.muted))
        .on_click(() => run("app.palette"))
        .child(key ? `${key}  příkazy` : "příkazy"))
      .child(div().id("settings").flex_none().size(26).rounded(6).flex().items_center().justify_center().cursor_pointer()
        .text_color(t.muted).hover((st) => st.bg(t.hover).text_color(t.foreground))
        .tooltip("Nastavení Velínu")
        .on_click(() => openOverlay({ mod: "velin-settings", kind: "dialog", width: 640, height: 600 }))
        .child(svg("mods/workspace-chrome/settings.svg").size(14)));
  }
}
