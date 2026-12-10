// The weather chip after the tabs (`⛅ 4°`): the current yr.no weather of the chosen place (w in the popup). It reads the
// forecast in init and every 5 minutes (shared/weather.js fetches only when its cache is older than 30 minutes),
// not while the window is hidden. After the pointer rests 400 ms on it, or on a click, the popup mod velin-weather
// opens; the shared keys tell that popup whether the pointer is on the chip and tell the chip whether it is open.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { window, openOverlay, shared, setShared } from "herdr";
import { load, chosenPlace, placeOf, tempText } from "../../shared/weather.js";
import { glass } from "../../shared/settings.js";

const PLACE = "velin.weather.place"; // the chosen place id, set by the popup (w)
export const HOVER = "velin.weather.hover"; // the pointer is on the chip
export const OPEN = "velin.weather.open"; // the popup is open (set by the popup)

export class WeatherChip {
  data = null; // null: loading
  failed = false;

  place = placeOf(); // the first place until the chosen one is read

  /** In init: first read, then every 5 minutes; every second a light look whether the popup chose another place. */
  start(cx) {
    setShared(HOVER, false);
    setShared(OPEN, false); // a crash may have left it true
    cx.spawn(async (cx) => { this.place = placeOf(await chosenPlace()); this.refresh(cx); });
    cx.timer.every(5 * 60 * 1000, (c) => { if (window()?.visible !== false) this.refresh(c); });
    cx.timer.every(1000, (c) => {
      const id = shared(PLACE);
      if (id && id !== this.place.id) { this.place = placeOf(id); this.data = null; this.refresh(c); }
    });
  }

  refresh(cx) {
    if (this.busy) { this.again = true; return; } // the place changed during a fetch: loop once more
    this.busy = true;
    cx.spawn(async (cx) => {
      do {
        this.again = false;
        const place = this.place;
        try { const d = await load(place); if (place === this.place) { this.data = d; this.failed = false; } }
        catch { if (place === this.place) this.failed = !this.data; }
        cx.notify();
      } while (this.again);
      this.busy = false;
    });
  }

  /** The pointer enters or leaves: the popup opens after it rests 400 ms (not while one is open). */
  hover(on, cx) {
    if (on !== this.on) setShared(HOVER, this.on = on);
    if (!on || shared(OPEN)) return;
    cx.timer.after(400, () => {
      if (this.on && !shared(OPEN)) openOverlay({ mod: "velin-weather", kind: "popup", props: { hover: true } });
    });
  }

  /** The chip; `t` is theme(). */
  chip(t) {
    const c = this.data?.current;
    const tint = c ? t[c.color] ?? t.muted : t.dim;
    return h_flex().id("weather").flex_none().h(28).px(10).gap(6).items_center().rounded(6)
      .border(1).border_color(t.chrome).bg(glass(t.chrome)).text_color(t.muted).cursor_pointer()
      .hover((st) => st.bg(t.hover).text_color(t.foreground))
      .on_hover((on, cx) => this.hover(on, cx))
      .on_click(() => { if (!shared(OPEN)) openOverlay({ mod: "velin-weather", kind: "popup", props: {} }); })
      .child(c ? div().text_color(tint).child(c.icon) : div())
      .child(div().when(!c && this.failed, (el) => el.text_color(t.dim)).child(c ? tempText(c.temp) : this.failed ? "–" : "…"))
      .when(Boolean(c) && this.place.name.length <= 12, (el) => el.child(div().text_color(t.dim).text_size(12).child(this.place.name)));
  }
}
