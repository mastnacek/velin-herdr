// Velín's themes in Herdr. The choice ("auto" or one theme) is kept in shared "velin.theme".
// A choice is applied by setting both halves of the layout's theme ({light, dark}) to the same
// Velín theme with layout.set, so it shows whatever the system's appearance is ("app.theme" only
// sets the half matching the theme's lightness, and the other half stays shown).
// "auto" follows the sun, as Velín does (Palette.slot): above -0.833° day, below -12° night,
// in between dawn (sun rising) or dusk (sun setting); the place is Prague unless
// shared "velin.location" = { lat, lon } says otherwise.

import { layout, layoutOptions, run, shared, setShared } from "herdr";

export const CHOICE_KEY = "velin.theme";
export const AUTO = "auto";
// Velín's cycle (Palette.CYCLE) and words (ChatTheme.label).
export const CYCLE = ["day", "dawn", "dusk", "night", "classic"];
export const LABEL = { day: "Den", dawn: "Svítání", dusk: "Soumrak", night: "Noc", classic: "Klasický" };
export const DETAIL = {
  day: "Solarized Light",
  dawn: "Gruvbox, tmavý",
  dusk: "Catppuccin, tmavý",
  night: "Osaka Jade, tmavý",
  classic: "bílý",
};
const PRAGUE = { lat: 50.08, lon: 14.42 };

/** "day", "dawn", "dusk" or "night" at the moment `date` at lat / lon (Velín's Palette.slot). */
export function slot(lat, lon, date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.floor((date.getTime() - start) / 86400000) + 1;
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const g = 2 * Math.PI / 365 * (dayOfYear - 1 + (hours - 12) / 24);
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
    + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  let hourAngle = ((hours * 60 + eqt + 4 * lon) / 4 - 180) * Math.PI / 180;
  while (hourAngle > Math.PI) hourAngle -= 2 * Math.PI;
  while (hourAngle < -Math.PI) hourAngle += 2 * Math.PI;
  const la = lat * Math.PI / 180;
  const cosZen = Math.sin(la) * Math.sin(decl) + Math.cos(la) * Math.cos(decl) * Math.cos(hourAngle);
  const elevation = 90 - Math.acos(Math.max(-1, Math.min(1, cosZen))) * 180 / Math.PI;
  if (elevation > -0.833) return "day";
  if (elevation < -12) return "night";
  return hourAngle < 0 ? "dawn" : "dusk"; // before solar noon the sun is rising
}

export function slotNow() {
  const loc = shared("velin.location");
  const ok = loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lon);
  return slot(ok ? loc.lat : PRAGUE.lat, ok ? loc.lon : PRAGUE.lon);
}

/** The person's choice: "auto" (default) or a theme from CYCLE. */
export function choice() {
  const c = shared(CHOICE_KEY);
  return c === AUTO || CYCLE.includes(c) ? c : AUTO;
}

/** The theme that should show now. */
export function resolved(c = choice()) {
  return c === AUTO ? slotNow() : c;
}

/** The next theme of the button, as Velín's Palette.next ("auto" starts from the sun's slot). */
export function next(c = choice()) {
  const from = c === AUTO ? slotNow() : c;
  return CYCLE[(CYCLE.indexOf(from) + 1) % CYCLE.length];
}

// The wallpaper of each theme (backgrounds/velin/<theme>.jpg, installed by install.sh): the same street
// at day, in the afternoon (dawn = Gruvbox's amber), in the evening (dusk = Catppuccin's violet) and at
// night (Osaka Jade). Classic has none.
const WALLPAPER = new Set(["day", "dawn", "dusk", "night"]);

/** the root background for a theme: its wallpaper when the "wallpaper" option is on, else the canvas */
export function background(slot) {
  return layoutOptions().wallpaper === true && WALLPAPER.has(slot)
    ? { image: `backgrounds/velin/${slot}.jpg`, fit: "cover" }
    : "canvas";
}

/** Puts the resolved theme and its wallpaper on the layout when they aren't there yet. Call from a
 *  handler, a timer or a spawned task, never from render itself: layout.set redraws every mod. */
export function apply(c = choice()) {
  const slot = resolved(c);
  const want = `velin-${slot}`;
  const bg = background(slot);
  const current = layout();
  if (!current || typeof current !== "object") return;
  const th = current.theme;
  const sameTheme = th && typeof th === "object" && th.light === want && th.dark === want;
  if (sameTheme && JSON.stringify(current.background ?? "canvas") === JSON.stringify(bg)) return;
  run("layout.set", { layout: { ...current, theme: { light: want, dark: want }, background: bg } });
}

/** Saves a choice and shows it. */
export function choose(c) {
  setShared(CHOICE_KEY, c);
  apply(c);
}
