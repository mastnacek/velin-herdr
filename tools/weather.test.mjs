// The pure part of shared/weather.js (yr.no forecast): node tools/weather.test.mjs. No network: a small inline payload.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const src = readFileSync(new URL("../shared/weather.js", import.meta.url), "utf8")
  .replace(/^import .*$/m, "").replace(/export /g, "");
const { parse, symbolIcon, tempText, precipText, dateLabel, tempColor, isFresh, hhmm, UA } = new Function(
  `${src};return { parse, symbolIcon, tempText, precipText, dateLabel, tempColor, isFresh, hhmm, UA }`)();

// Local times (the test must pass in any time zone): the payload is built from local clock hours.
const base = new Date(2026, 10, 24); // Tue 24.11.2026 local midnight
const at = (dayOffset, hour) => new Date(2026, 10, 24 + dayOffset, hour).toISOString();
const sym = (code, mm) => ({ summary: { symbol_code: code }, details: mm === undefined ? {} : { precipitation_amount: mm } });
const entry = (time, temp, data = {}) => ({
  time,
  data: { instant: { details: { air_temperature: temp, wind_speed: 3.2, relative_humidity: 81 } }, ...data },
});
const body = JSON.stringify({ properties: { updated_at: at(0, 9), timeseries: [
  entry(at(-1, 20), 9, { next_1_hours: sym("rain", 9) }), // yesterday: dropped
  entry(at(0, 6), -3.4, { next_1_hours: sym("clearsky_night", 0.1) }),
  entry(at(0, 9), -0.4, { next_1_hours: sym("lightrain", 0.5), next_6_hours: sym("cloudy", 3) }), // the current one
  entry(at(0, 12), 2, { next_1_hours: sym("rain", 1.5), next_12_hours: sym("heavyrain") }), // nearest noon: 12h symbol
  entry(at(0, 18), 1, { next_6_hours: sym("snow", 2) }), // no next_1_hours: the 6 h amount counts
  entry(at(1, 0), 0.4, { next_6_hours: sym("fog", 0.3) }),
  entry(at(1, 11), 5, { next_6_hours: sym("partlycloudy_day", 0) }), // no 12 h: the 6 h symbol
  entry(at(1, 15), 12.2, { next_1_hours: sym("fair_day", 0) }),
  entry(at(2, 12), 27, { next_1_hours: sym("clearsky_day", 0), next_12_hours: sym("clearsky_day") }),
] } });
const now = new Date(2026, 10, 24, 10, 30).getTime();

const w = parse(body, now);
assert.equal(w.days.length, 3, "three local days, yesterday dropped");
const [d0, d1, d2] = w.days;
assert.deepEqual([d0.date, d1.date, d2.date], ["2026-11-24", "2026-11-25", "2026-11-26"]);
assert.deepEqual([d0.weekday, d1.weekday, d2.weekday], ["Út", "St", "Čt"]);
assert.deepEqual([d0.today, d1.today], [true, false]);
assert.deepEqual([d0.min, d0.max], [-3.4, 2]);
assert.deepEqual([d1.min, d1.max], [0.4, 12.2]);
assert.ok(Math.abs(d0.precip - (0.1 + 0.5 + 1.5 + 2)) < 1e-9, `precip ${d0.precip}: 1 h amounts, the 6 h one only without next_1_hours`);
assert.ok(Math.abs(d1.precip - 0.3) < 1e-9, `precip ${d1.precip}`);
assert.equal(d0.symbol, "heavyrain", "next_12_hours of the entry nearest noon");
assert.equal(d1.symbol, "partlycloudy_day", "no 12 h: the 6 h symbol of the entry nearest noon");
assert.equal(d2.symbol, "clearsky_day");
assert.equal(d0.icon, "🌧");
assert.equal(w.current.temp, -0.4, "latest entry not in the future");
assert.equal(w.current.symbol, "lightrain");
assert.equal(w.current.icon, "🌦");
assert.deepEqual([w.current.wind, w.current.humidity], [3.2, 81]);
assert.equal(w.updated, at(0, 9));

// at most 10 days from today
const long = JSON.stringify({ properties: { timeseries: Array.from({ length: 14 }, (_, i) =>
  entry(at(i, 12), i, { next_1_hours: sym("cloudy", 0) })) } });
assert.equal(parse(long, now).days.length, 10);
// before the first entry: the first one is the current one
assert.equal(parse(long, base.getTime() - 86_400_000).current.temp, 0);

assert.throws(() => parse("not json", now), /nečitelná odpověď yr\.no/);
assert.throws(() => parse(JSON.stringify({ properties: { timeseries: [] } }), now), /prázdná předpověď/);

// texts
assert.equal(tempText(-0.4), "0°");
assert.equal(tempText(-3), "−3°");
assert.equal(tempText(12.6), "13°");
assert.equal(precipText(0.1), "");
assert.equal(precipText(0.2), "0,2 mm");
assert.equal(precipText(2.06), "2,1 mm");
assert.equal(dateLabel("2026-09-05"), "5.9.");
assert.equal(hhmm(new Date(2026, 10, 24, 18, 24, 8).getTime()), "18:24", "24 hours, no seconds");
assert.equal(hhmm(new Date(2026, 10, 24, 6, 5).getTime()), "06:05");
assert.equal(hhmm(new Date(2026, 10, 24, 0, 0).getTime()), "00:00");
assert.equal(tempColor(-6), "velin_read");
assert.equal(tempColor(-0.4), "velin_search");
assert.equal(tempColor(8), "muted");
assert.equal(tempColor(20), "velin_warn");
assert.equal(tempColor(27), "velin_edit");

// symbol mapping (the TUI's symbol_to_icon: most specific first, night variants)
const map = (s) => symbolIcon(s).icon;
assert.deepEqual(["lightrainandthunder", "heavysnow", "sleet", "heavyrain", "lightrain", "rain", "fog"].map(map),
  ["⛈", "❄", "🌧", "🌧", "🌦", "🌧", "🌫"]);
assert.deepEqual(["partlycloudy_day", "partlycloudy_night", "cloudy", "fair_day", "fair_night", "clearsky_day", "clearsky_night",
  "x"].map(map),
  ["⛅", "☁", "☁", "🌤", "🌙", "☀", "🌙", "•"]);
assert.equal(symbolIcon("clearsky_day").color, "velin_warn");

// cache freshness: 30 minutes, same place
const cache = { lat: 50.08, lon: 14.42, fetched_at: 1_000_000, body: "{}" };
assert.ok(isFresh(cache, { lat: 50.08, lon: 14.42 }, 1_000_000 + 29 * 60_000));
assert.ok(!isFresh(cache, { lat: 50.08, lon: 14.42 }, 1_000_000 + 30 * 60_000));
assert.ok(!isFresh(cache, { lat: 49.2, lon: 16.61 }, 1_000_000), "another place");
assert.ok(!isFresh(null, { lat: 1, lon: 1 }, 0));
assert.match(UA, /^velin-herdr\/0\.1 /);
console.log("weather ok");
