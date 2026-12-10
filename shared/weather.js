// The weather of the centre's tab bar and its forecast popup (mods/velin-centre, mods/velin-weather): a port of the
// herdr TUI plugin pi-herdr-sidebar (yr_api.rs, weather_live.rs, weather_ui.rs). Data: MET Norway Locationforecast 2.0
// (api.met.no, no key, an identifying User-Agent is required). The parsing is pure (tools/weather.test.mjs);
// the fetch and the cache (~/.config/herdr-app/velin/weather-cache.json) use herdr.

import { appHome, readTextFile, writeTextFile, exec } from "herdr";

export const UA = "velin-herdr/0.1 github.com/mastnacek/velin-herdr";
export const TTL_MS = 30 * 60 * 1000; // yr.no asks to honour its Expires; 30 minutes is safe
const DAYS = 10;
const WEEKDAYS = ["Ne", "Po", "Út", "St", "Čt", "Pá", "So"];

// -- symbols and texts (pure) ----------------------------------------------------------------------

/** A yr.no symbol_code (`lightrainshowers_day`) as an emoji and a theme colour NAME; most specific first. */
export function symbolIcon(symbol) {
  const s = String(symbol ?? "").toLowerCase();
  const night = s.includes("night");
  const is = (word) => s.includes(word);
  if (is("thunder")) return { icon: "⛈", color: "velin_run" };
  if (is("snow")) return { icon: "❄", color: "velin_search" };
  if (is("sleet")) return { icon: "🌧", color: "velin_search" };
  if (is("rain")) return { icon: is("light") && !is("heavy") ? "🌦" : "🌧", color: "velin_read" };
  if (is("fog")) return { icon: "🌫", color: "muted" };
  if (is("partlycloudy")) return night ? { icon: "☁", color: "muted" } : { icon: "⛅", color: "velin_warn" };
  if (is("cloudy")) return { icon: "☁", color: "muted" };
  if (is("fair")) return night ? { icon: "🌙", color: "velin_spark" } : { icon: "🌤", color: "velin_warn" };
  if (is("clearsky")) return night ? { icon: "🌙", color: "velin_spark" } : { icon: "☀", color: "velin_warn" };
  return { icon: "•", color: "muted" };
}

/** Rounded, with a real minus sign (`−3°`) and never `-0°`. */
export function tempText(t) {
  const n = Math.round(t);
  return n < 0 ? `−${-n}°` : `${n}°`;
}

/** Frost blue, cool teal, mild grey, warm, hot: a theme colour NAME. */
export function tempColor(t) {
  const n = Math.round(t);
  return n <= -5 ? "velin_read" : n <= 0 ? "velin_search" : n <= 14 ? "muted" : n <= 24 ? "velin_warn" : "velin_edit";
}

/** Local clock time as 24-hour `HH:MM` (not toLocaleTimeString: its format depends on the host locale). */
export const hhmm = (ms) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** Rain shows only from 0,2 mm, with a decimal comma. */
export const precipText = (mm) => (mm >= 0.2 ? `${mm.toFixed(1).replace(".", ",")} mm` : "");

/** `2026-09-05` -> `5.9.` */
export const dateLabel = (date) => {
  const [, m, d] = String(date).split("-");
  return m && d ? `${Number(d)}.${Number(m)}.` : "";
};

// -- parsing (pure) --------------------------------------------------------------------------------

const localKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The compact payload (text) as `{ updated, current, days }`; throws the TUI's error texts. */
export function parse(body, now = Date.now()) {
  let root;
  try { root = JSON.parse(body); } catch { throw new Error("nečitelná odpověď yr.no"); }
  const series = root?.properties?.timeseries;
  if (!Array.isArray(series)) throw new Error("nečitelná odpověď yr.no");
  if (series.length === 0) throw new Error("prázdná předpověď");
  const entries = series.map((e) => ({ time: new Date(e.time), d: e.data ?? {} })).filter((e) => !Number.isNaN(e.time.getTime()));
  if (entries.length === 0) throw new Error("prázdná předpověď");
  const code = (p) => p?.summary?.symbol_code;
  const temp = (e) => e.d.instant?.details?.air_temperature;

  const past = entries.filter((e) => e.time.getTime() <= now).sort((a, b) => b.time - a.time)[0] ?? entries[0];
  const det = past.d.instant?.details ?? {};
  const symbol = code(past.d.next_1_hours) ?? code(past.d.next_6_hours) ?? code(past.d.next_12_hours) ?? "clearsky_day";
  const current = temp(past) === undefined ? null : {
    temp: temp(past), symbol, ...symbolIcon(symbol), wind: det.wind_speed ?? 0, humidity: det.relative_humidity ?? null,
  };

  const byDay = new Map(); // local date -> entries (insertion order = chronological)
  for (const e of entries) {
    const key = localKey(e.time);
    byDay.set(key, [...(byDay.get(key) ?? []), e]);
  }
  const today = localKey(new Date(now));
  const days = [];
  for (const [date, list] of [...byDay].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const temps = list.map(temp).filter((x) => x !== undefined);
    if (date < today || temps.length === 0 || days.length >= DAYS) continue;
    const [y, m, d] = date.split("-").map(Number);
    const noon = new Date(y, m - 1, d, 12).getTime();
    const near = list.reduce((a, b) => (Math.abs(b.time - noon) < Math.abs(a.time - noon) ? b : a));
    const sym = code(near.d.next_12_hours) ?? code(near.d.next_6_hours) ?? code(near.d.next_1_hours) ?? "clearsky_day";
    const precip = list.reduce((sum, e) =>
      sum + (e.d.next_1_hours?.details?.precipitation_amount ?? e.d.next_6_hours?.details?.precipitation_amount ?? 0), 0);
    days.push({
      date, weekday: WEEKDAYS[new Date(y, m - 1, d).getDay()], min: Math.min(...temps), max: Math.max(...temps),
      precip, symbol: sym, ...symbolIcon(sym), today: date === today,
    });
  }
  return { updated: root.properties.updated_at ?? "", current, days };
}

/** Is the cached body fresh for this place (30 minutes)? */
export const isFresh = (cache, { lat, lon }, now = Date.now()) =>
  Boolean(cache?.body) && cache.lat === lat && cache.lon === lon && now - cache.fetched_at < TTL_MS;

// -- places (pure): the 9 places of the TUI plugin (weather_live.rs), coordinates = lat_x10k / 10000 ------

export const PLACES = [
  ["otovice", "Otovice u Broumova", 505936, 163231], ["spindleruv", "Špindlerův Mlýn", 507238, 156244],
  ["hradec", "Hradec Králové", 502092, 158328], ["praha", "Praha", 500755, 144378], ["plzen", "Plzeň", 497384, 133736],
  ["budejovice", "České Budějovice", 489757, 144749], ["brno", "Brno", 491951, 166068], ["zlin", "Zlín", 492268, 176687],
  ["ostrava", "Ostrava", 498209, 182609],
].map(([id, name, lat, lon]) => ({ id, name, lat: lat / 10000, lon: lon / 10000 }));

const indexOf = (id) => Math.max(0, PLACES.findIndex((p) => p.id === id)); // unknown: the first, as the TUI

export const placeOf = (id) => PLACES[indexOf(id)];

export const nextPlace = (id) => PLACES[(indexOf(id) + 1) % PLACES.length].id;

/** The cached entry of a place; the old single-entry file (no `entries`) counts as empty. */
export const cachedEntry = (cache, id) => cache?.entries?.[id] ?? null;

// -- fetch and cache (herdr) -----------------------------------------------------------------------

const cacheFile = () => `${appHome()}/velin/weather-cache.json`;

/** The forecast text from api.met.no: fetch, and when it fails or answers 403, curl (as the TUI plugin did). */
export async function fetchForecast({ lat, lon }) {
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`;
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (r.ok) return await r.text();
  } catch {}
  const r = await exec("curl", ["-s", "-m", "8", "-A", UA, url], { timeout: 12000 });
  if (r.code !== 0 || !(r.stdout || "").trim()) throw new Error("yr.no nedostupné");
  return r.stdout;
}

async function readCache() {
  try { return JSON.parse(await readTextFile(cacheFile())); } catch { return null; }
}

async function writeCache(cache) {
  const text = JSON.stringify(cache);
  for (let i = 0; i < 2; i++) {
    let old = null;
    try { old = await readTextFile(cacheFile()); } catch {}
    try { await writeTextFile(cacheFile(), text, old); return; } catch {}
  }
}

/**
 * The forecast of a place: the cache while fresh, else a fetch; on a network error the cached body of the
 * same place, marked stale. Returns `{ ...parse(), fetchedAt, stale }` or throws the error text.
 */
export async function load(place) {
  const cache = await readCache();
  const hit = cachedEntry(cache, place.id);
  const same = hit?.body && hit.lat === place.lat && hit.lon === place.lon ? hit : null;
  if (same && isFresh(same, place)) return { ...parse(same.body), fetchedAt: same.fetched_at, stale: false };
  try {
    const body = await fetchForecast(place);
    const data = parse(body);
    const fetchedAt = Date.now();
    // re-read: another popup or the chip may have written meanwhile
    const now = await readCache();
    const entries = { ...(now?.entries ?? {}), [place.id]: { lat: place.lat, lon: place.lon, fetched_at: fetchedAt, body } };
    await writeCache({ place: now?.place, entries });
    return { ...data, fetchedAt, stale: false };
  } catch (e) {
    if (same) return { ...parse(same.body), fetchedAt: same.fetched_at, stale: true };
    throw e;
  }
}

/** The chosen place id (unknown or none: the first place). */
export async function chosenPlace() {
  return placeOf((await readCache())?.place).id;
}

export async function choosePlace(id) {
  const cache = await readCache();
  await writeCache({ place: id, entries: cache?.entries ?? {} });
}

/** The cached forecast of a place without any fetch (for an instant switch), or null. */
export async function cachedForecast(place) {
  const hit = cachedEntry(await readCache(), place.id);
  return hit?.body ? { ...parse(hit.body), fetchedAt: hit.fetched_at, stale: !isFresh(hit, place) } : null;
}
