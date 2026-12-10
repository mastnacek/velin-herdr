// The forecast popup (the TUI plugin's weather_ui.rs day_row): the place and when the data came, one row per day
// (`Po  24.11.  −3° … 4°  2,1 mm  🌧`, today bold, the icon last so the columns line up), then the current wind and
// humidity. Opened from the weather chip of velin-centre (props.hover: after the pointer rests there, it closes when
// the pointer is over neither the chip nor the popup), from the palette or by a shortcut. It reads the cache and
// fetches only when the cache is stale (shared/weather.js). w moves to the next of the 9 places, Esc closes it.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, props, closeOverlay, checking, shared, setShared } from "herdr";
import {
  load, cachedForecast, chosenPlace, choosePlace, PLACES, placeOf, nextPlace, tempText, tempColor, precipText, dateLabel, hhmm,
} from "./shared/weather.js";
import { shouldClose } from "./shared/insights.js";

const HOVER = "velin.weather.hover"; // set by the chip of velin-centre
const OPEN = "velin.weather.open";
const PLACE = "velin.weather.place"; // the chosen place id, told to the chip

export default class Weather extends View {
  init(_props, cx) {
    // a popup does not take the keyboard when it opens: without the focus Esc goes to the terminal behind it
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.data = null; // null: loading
    this.error = "";
    this.place = placeOf(); // the first place until the chosen one is read
    if (checking()) return;
    setShared(OPEN, true);
    cx.spawn(async (cx) => {
      this.place = placeOf(await chosenPlace());
      cx.notify();
      await this.show(cx);
    });
    // the timer lives in init (one made in render does not run); no setShared on it
    this.hover = Boolean(props()?.hover);
    let awaySince = Date.now() + 500; // grace: the popup has just opened under the pointer
    if (this.hover) this.timer = cx.timer.every(150, () => {
      if (shared(HOVER) || this.popupHover) awaySince = Date.now();
      else if (!this.closed && shouldClose(false, false, Date.now() - awaySince)) { this.closed = true; closeOverlay(props().overlay); }
    });
  }

  /** the host closes this copy (Esc, a click beside, the timer): stop the timer, tell the chip */
  close() { this.closed = true; this.timer?.cancel(); setShared(OPEN, false); }

  /** Show the forecast of this.place: the cache at once (when there is one), then load (fresh cache or a fetch). */
  async show(cx) {
    const place = this.place;
    const seq = (this.seq = (this.seq ?? 0) + 1);
    const mine = () => this.seq === seq; // w pressed meanwhile: drop this answer
    this.error = "";
    try { this.data = await cachedForecast(place); } catch { this.data = null; }
    if (!mine()) return;
    cx.notify();
    try { const d = await load(place); if (mine()) this.data = d; } catch (e) { if (mine()) this.error = String(e?.message ?? e); }
    cx.notify();
  }

  /** w: the next place, remembered, the chip told (setShared in the key handler, not on a timer) */
  next(cx) {
    this.place = placeOf(nextPlace(this.place.id));
    this.data = null;
    const id = this.place.id;
    cx.spawn(async (cx) => {
      await choosePlace(id);
      setShared(PLACE, id);
      await this.show(cx);
    });
    cx.notify();
  }

  day(t, d) {
    const col = (name) => t[name] ?? t.muted;
    return h_flex().id(`day-${d.date}`).gap(8).items_center().h(26).px(6).rounded(5).text_size(12.5)
      .when(d.today, (el) => el.bg(t.selected))
      .child(div().flex_none().w(22).text_color(d.today ? t.foreground : t.muted).when(d.today, (el) => el.font_bold()).child(d.weekday))
      .child(div().flex_none().w(46).text_right().text_color(t.dim).child(dateLabel(d.date)))
      .child(div().flex_none().w(36).text_right().text_color(col(tempColor(d.min))).child(tempText(d.min)))
      .child(div().flex_none().text_color(t.dim).child("…"))
      .child(div().flex_none().w(32).text_right().text_color(col(tempColor(d.max))).child(tempText(d.max)))
      .child(div().flex_none().w(62).text_right().text_color(t.velin_search ?? t.accent).child(precipText(d.precip)))
      .child(div().flex_none().w(26).text_center().text_size(15).text_color(col(d.color)).child(d.icon));
  }

  render() {
    const t = theme();
    const d = this.data;
    const i = PLACES.indexOf(this.place) + 1;
    const c = d?.current;
    return v_flex().id("weather-popup").track_focus(this.handle).size_full().min_h(0).p(10).gap(6).rounded(8).bg(t.popover)
      .on_key_down((e, cx) => {
        if (e.key === "escape") { closeOverlay(props().overlay); cx.stop_propagation(); }
        else if (e.key === "w") { this.next(cx); cx.stop_propagation(); }
      })
      .on_hover((on) => { this.popupHover = on; })
      .child(h_flex().items_center().gap(8).px(4)
        .child(div().flex_1().min_w(0).truncate().text_size(13).font_semibold().text_color(t.foreground)
          .child(`Počasí · [${i} / ${PLACES.length}] ${this.place.name}`))
        .child(div().flex_none().w(28).text_right().text_size(11).text_color(t.dim).child("Esc")))
      .child(h_flex().items_center().gap(8).px(4).text_size(11)
        .child(div().flex_1().min_w(0).text_color(t.dim).child("w další místo"))
        .when(Boolean(d), (el) => el.child(div().flex_none().text_color(d.stale ? t.velin_warn ?? t.blocked : t.dim)
          .child(d.stale ? `zastaralé, z ${hhmm(d.fetchedAt)}` : `aktualizováno ${hhmm(d.fetchedAt)}`))))
      .when(!d && !this.error, (el) => el.child(div().p(8).text_color(t.dim).child("Načítám…")))
      .when(Boolean(this.error), (el) => el.child(div().p(8).text_color(t.velin_err ?? t.blocked).child(this.error)))
      .when(Boolean(d), (el) => el.child(v_flex().id("days").flex_1().min_h(0).overflow_y_scrollbar().gap(1)
        .children(d.days.map((x) => this.day(t, x)))))
      .when(Boolean(c), (el) => el.child(h_flex().gap(14).px(6).pt(6).border_t(1).border_color(t.border).text_size(11.5)
        .text_color(t.muted)
        .child(div().child(`Vítr ${c.wind.toFixed(1).replace(".", ",")} m/s`))
        .when(c.humidity !== null, (e) => e.child(div().child(`Vlhkost ${Math.round(c.humidity)} %`)))));
  }
}
