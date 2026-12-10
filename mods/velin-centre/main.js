// The centre's tabs (above the centre stack): Chat, SPAI Kanban, Agenti. Velín had these as buttons
// under its session list; in Herdr the layout puts them where the view changes. A click shows that
// child of the stack "center"; Esc in the kanban or the agents page, or a click on a session, goes
// back to the chat. Which child shows: the layout plus the person's clicks (shared/layout.js).

import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme, run, layout, checking } from "herdr";
import { WeatherChip } from "./features/weather/weather.js";
import { activeChild, showCentre, findNode, togglePanel, isFullScreen, toggleFullScreen } from "./shared/layout.js";
import { glass } from "./shared/settings.js";

const TABS = [
  { id: "chat", label: "Chat", icon: "mods/workspace-chrome/terminal.svg", hint: "Sezení agenta" },
  { id: "kanban", label: "SPAI Kanban", icon: "mods/workspace-chrome/layers.svg", hint: "Tabule úkolů SPAI (jen ke čtení) · Esc zpět" },
  { id: "agents", label: "Agenti", icon: "mods/velin-centre/shared/icons/bot.svg", hint: "Role agentů: identita, spuštění, prompt · Esc zpět" },
];

// Side panel toggles (right end): the shipped Files and Changes panels, hidden until asked for.
const PANELS = [
  { id: "files", label: "Soubory", icon: "mods/files/file.svg", hint: "Strom složky projektu" },
  { id: "changes", label: "Změny", icon: "mods/changes/changes.svg", hint: "Git změny, diff a commit" },
];

export default class Centre extends View {
  // Which side blocks were shown before full screen; kept so the restore survives a restart of the mod.
  store = {
    get: () => { try { return JSON.parse(localStorage.getItem("fullscreen-restore") ?? "[]"); } catch { return []; } },
    set: (v) => localStorage.setItem("fullscreen-restore", JSON.stringify(v)),
  };

  weather = new WeatherChip(); // after the tabs: the current weather, its forecast in a popup (mods/velin-weather)

  init(_props, cx) {
    if (!checking()) this.weather.start(cx);
  }

  render() {
    const t = theme();
    const shown = activeChild(layout(), "center") ?? "chat";
    const panel = findNode(layout(), "panel"), body = findNode(layout(), "panel-body");
    return h_flex().id("root").size_full().px(4).gap(2).items_center().text_size(12.5)
      .children([...TABS.map((tab) => {
        const active = tab.id === shown;
        return h_flex().id(`tab-${tab.id}`).flex_none().h(28).px(10).gap(6).items_center().rounded(6)
          .border(1).border_color(active ? t.accent : t.chrome).bg(glass(active ? t.surface : t.chrome))
          .when(active, (el) => el.font_semibold())
          .text_color(active ? t.foreground : t.muted)
          .when(!active, (el) => el.cursor_pointer().hover((st) => st.bg(t.hover).text_color(t.foreground))
            .on_click(() => showCentre(run, tab.id)))
          .tooltip(tab.hint)
          .child(svg(tab.icon).size(13).text_color(active ? t.accent : t.dim))
          .child(div().child(tab.label));
      }), this.weather.chip(t), div().flex_1(), ...PANELS.map((p) => {
        const on = !!panel && !panel.hidden && body?.active === p.id;
        return h_flex().id(`panel-${p.id}`).flex_none().h(28).px(10).gap(6).items_center().rounded(6)
          .border(1).border_color(on ? t.border : t.chrome).bg(glass(on ? t.surface : t.chrome))
          .when(on, (el) => el.font_semibold())
          .text_color(on ? t.foreground : t.muted).cursor_pointer()
          .when(!on, (el) => el.hover((st) => st.bg(t.hover).text_color(t.foreground)))
          .on_click(() => togglePanel(run, layout(), p.id))
          .tooltip(`${p.hint} · ${on ? "skrýt" : "zobrazit"}`)
          .child(svg(p.icon).size(13).text_color(on ? t.accent : t.dim))
          .child(div().child(p.label));
      }), (() => {
        const on = isFullScreen(layout());
        return h_flex().id("fullscreen").flex_none().h(28).px(10).gap(6).items_center().rounded(6)
          .border(1).border_color(on ? t.border : t.chrome).bg(glass(on ? t.surface : t.chrome))
          .when(on, (el) => el.font_semibold())
          .text_color(on ? t.foreground : t.muted).cursor_pointer()
          .when(!on, (el) => el.hover((st) => st.bg(t.hover).text_color(t.foreground)))
          .on_click(() => toggleFullScreen(run, layout(), this.store))
          .tooltip(on ? "Vrátit boční panely" : "Skrýt boční panely, aby měl střed celé okno")
          .child(div().text_color(on ? t.accent : t.dim).child("⛶"))
          .child(div().child(on ? "Zpět" : "Celá obrazovka"));
      })()]);
  }
}
