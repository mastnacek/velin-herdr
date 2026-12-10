// Velín's own settings (the Nastavení dialog, mods/velin-settings): kept in
// ~/.config/herdr-app/velin/settings.json, shown live through shared "velin.settings" (setShared
// re-renders every mod). The file wins at start (load), so it can also be edited by hand.
// The theme choice stays in shared "velin.theme" (mods/velin-projects/theme.js).

import { appHome, readTextFile, writeTextFile, shared, setShared } from "herdr";
import { DEFAULTS, parseFile, nextSettings } from "./settings-model.js";

export const KEY = "velin.settings";

// Places for "auto by the sun" (Velín uses Prague when none is set).
export const PLACES = {
  praha: { label: "Praha", lat: 50.08, lon: 14.42 },
  brno: { label: "Brno", lat: 49.2, lon: 16.61 },
  ostrava: { label: "Ostrava", lat: 49.84, lon: 18.29 },
  bratislava: { label: "Bratislava", lat: 48.15, lon: 17.11 },
  vlastni: { label: "Vlastní" },
};

export const OPACITY = [0.6, 0.7, 0.78, 0.85, 0.92, 1];

export { DEFAULTS };
export const ERROR_KEY = "velin.settings.error"; // why the file is not read ("" = fine), shown by the dialog

export const file = () => `${appHome()}/velin/settings.json`;

/** the settings as shown now: defaults, then the saved values */
export function settings() {
  const s = shared(KEY);
  return { ...DEFAULTS, ...(s && typeof s === "object" ? s : {}) };
}

/** where the sun is counted: the chosen place, or the own lat / lon */
export function location(s = settings()) {
  const p = PLACES[s.place];
  if (p?.lat !== undefined) return { lat: p.lat, lon: p.lon };
  return Number.isFinite(s.lat) && Number.isFinite(s.lon) ? { lat: s.lat, lon: s.lon } : { lat: 50.08, lon: 14.42 };
}

/** Reads the file into shared once (call from init, in a spawned task). */
export async function load() {
  let text = null;
  try { text = await readTextFile(file()); } catch {}
  const { saved, error } = parseFile(text);
  setError(error);
  if (text && !error && JSON.stringify(saved) !== JSON.stringify(shared(KEY))) setShared(KEY, saved);
}

const setError = (e) => { if ((shared(ERROR_KEY) ?? "") !== (e ?? "")) setShared(ERROR_KEY, e ?? ""); };

let queue = Promise.resolve(); // saves run one after another, so a later one never loses to an earlier one

async function write(patch) {
  for (let i = 0; i < 2; i++) {
    let old = null;
    try { old = await readTextFile(file()); } catch {}
    const { next, error } = nextSettings(old, patch);
    setError(error);
    if (error) return false; // an unreadable file is left alone
    try { await writeTextFile(file(), `${JSON.stringify(next, null, 2)}\n`, old); return true; } catch {}
  }
  return false;
}

/** Changes some settings: shown at once, then written on top of the file as it is now (a stale file is read again once). */
export function save(patch) {
  setShared(KEY, { ...settings(), ...patch });
  const done = queue.then(() => write(patch));
  queue = done.catch(() => {});
  return done;
}

/** a theme colour, a little transparent while the wallpaper is on (bars and panels let it through) */
export function glass(c) {
  return settings().wallpaper === true && /^#[0-9a-f]{6}$/i.test(c) ? `${c}c8` : c;
}
