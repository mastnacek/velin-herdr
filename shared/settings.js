// Velín's own settings (the Nastavení dialog, mods/velin-settings): kept in
// ~/.config/herdr-app/velin/settings.json, shown live through shared "velin.settings" (setShared
// re-renders every mod). The file wins at start (load), so it can also be edited by hand.
// The theme choice stays in shared "velin.theme" (mods/velin-projects/theme.js).

import { appHome, readTextFile, writeTextFile, shared, setShared } from "herdr";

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

export const DEFAULTS = {
  wallpaper: false, // the theme's wallpaper under the window
  terminalOpacity: 0.78, // with the wallpaper: how much the theme's background covers it behind the terminal
  robot: true, // smooth robot (frame timer)
  robotSleep: 5, // minutes of quiet before the robot falls asleep (0 = never)
  avatars: "robot", // figure set of the session list: "robot" | "meiji" (a role without a figure in the set keeps its robot)
  focusOnApproval: true, // show the terminal of an agent or the orchestrator that waits for approval
  place: "praha",
  lat: 50.08,
  lon: 14.42,
  spai: "", // the spai program; empty = from PATH
};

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
  if (!text) return;
  try {
    const saved = JSON.parse(text);
    if (JSON.stringify(saved) !== JSON.stringify(shared(KEY))) setShared(KEY, saved);
  } catch {}
}

/** Changes some settings: shown at once, then written to the file (a stale file is read again once). */
export async function save(patch) {
  const next = { ...settings(), ...patch };
  setShared(KEY, next);
  const text = `${JSON.stringify(next, null, 2)}\n`;
  for (let i = 0; i < 2; i++) {
    let old = null;
    try { old = await readTextFile(file()); } catch {}
    try { await writeTextFile(file(), text, old); return true; } catch {}
  }
  return false;
}

/** a theme colour, a little transparent while the wallpaper is on (bars and panels let it through) */
export function glass(c) {
  return settings().wallpaper === true && /^#[0-9a-f]{6}$/i.test(c) ? `${c}c8` : c;
}
