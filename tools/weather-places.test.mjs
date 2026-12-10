// The places of shared/weather.js (the TUI's 9 places, w cycles them): node tools/weather-places.test.mjs. No network.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const src = readFileSync(new URL("../shared/weather.js", import.meta.url), "utf8")
  .replace(/^import .*$/m, "").replace(/export /g, "");
const { PLACES, placeOf, nextPlace, cachedEntry } = new Function(
  `${src};return { PLACES, placeOf, nextPlace, cachedEntry }`)();

assert.deepEqual(PLACES.map((p) => p.id),
  ["otovice", "spindleruv", "hradec", "praha", "plzen", "budejovice", "brno", "zlin", "ostrava"]);
assert.deepEqual(PLACES.map((p) => p.name), ["Otovice u Broumova", "Špindlerův Mlýn", "Hradec Králové", "Praha", "Plzeň",
  "České Budějovice", "Brno", "Zlín", "Ostrava"]);
assert.deepEqual([PLACES[0].lat, PLACES[0].lon], [50.5936, 16.3231]);
assert.deepEqual([PLACES[8].lat, PLACES[8].lon], [49.8209, 18.2609]);

assert.equal(placeOf("brno").name, "Brno");
assert.equal(placeOf("nope").id, "otovice", "unknown id: the TUI default");
assert.equal(placeOf(undefined).name, "Otovice u Broumova");

assert.equal(nextPlace("otovice"), "spindleruv");
assert.equal(nextPlace("brno"), "zlin");
assert.equal(nextPlace("ostrava"), "otovice", "wraps");
assert.equal(nextPlace("nope"), "spindleruv", "unknown counts as the first place");

const entry = { lat: 49.1951, lon: 16.6068, fetched_at: 5, body: "{}" };
const cache = { place: "brno", entries: { brno: entry } };
assert.equal(cachedEntry(cache, "brno"), entry);
assert.equal(cachedEntry(cache, "praha"), null, "another place has no entry");
assert.equal(cachedEntry({ lat: 1, lon: 2, fetched_at: 5, body: "{}" }, "brno"), null, "the old single-entry file is empty");
assert.equal(cachedEntry(null, "brno"), null);
console.log("weather places ok");
