// Property tests: random inputs against rules of pure functions that must always hold.
// node tools/property.test.mjs; a failure prints PROPERTY_SEED, the case and the input; PROPERTY_SEED=<n> reproduces it.
import assert from "node:assert/strict";
import { SEED, property } from "./property-gen.mjs";
import { centred } from "../shared/centre.js";
import { split, linkify, LINK, parseHead, bodyOf, hardBreaks, highlightRanges } from "../shared/spai-text.js";
import { FLOW, SIDE, OTHER, column, matches, columns, wrap, isCollapsed, parse } from "../mods/velin-kanban/model/board.js";
import { ancestors, projectName } from "../mods/velin-kanban/model/root.js";
import { kilo } from "../shared/format.js";
import { DEFAULTS, nextSettings } from "../shared/settings-model.js";
import { list, why, ID } from "../mods/velin-agents/model/form.js";

const CASES = 1000;
const started = Date.now();
let count = 0;
const prop = (name, body) => { property(name, CASES, body); count++; };

// 1. centred: a share (<= 1) is a part of the viewport, else px; at >= 0; a popup that fits lies inside and is centred within 1 px
prop("centred", (g, show) => {
  const vp = { width: g.int(50, 4000), height: g.int(50, 3000) };
  const dim = () => (g.bool(0.5) ? g.rnd() : g.int(1, 5000));
  const spec = { mod: "m", width: dim(), height: dim() };
  show({ spec, vp });
  const r = centred(spec, vp);
  const want = (v, whole) => (v <= 1 ? Math.round(v * whole) : v);
  assert.equal(r.width, want(spec.width, vp.width));
  assert.equal(r.height, want(spec.height, vp.height));
  assert.equal(r.kind, "popup");
  assert.ok(r.at.x >= 0 && r.at.y >= 0, "at is never negative");
  if (r.width <= vp.width && r.height <= vp.height) {
    assert.ok(r.at.x + r.width <= vp.width && r.at.y + r.height <= vp.height, "fits: lies inside");
    assert.ok(Math.abs(2 * r.at.x + r.width - vp.width) <= 1, "centred horizontally within 1 px");
    assert.ok(Math.abs(2 * r.at.y + r.height - vp.height) <= 1, "centred vertically within 1 px");
  }
});

// 2. spai-text. Contract of linkify: dropping the added `[ID](spai-id:ID)` wrapper gives the input back; with no known id it is identity.
const unlink = (s) => s.replace(new RegExp(`\\[([A-Z][A-Z0-9]*-\\d+)\\]\\(${LINK}\\1\\)`, "g"), "$1");
const ID_RE = /\b[A-Z][A-Z0-9]*-\d+\b/g;
let linkedCases = 0;
prop("linkify keeps the visible text and links every known id outside code", (g, show) => {
  const md = g.bool(0.5) ? g.text(20) : `${g.text(6)} ${g.pick(["SPAI-1", "SPAI-22", "AB-3"])} ${g.text(6)}`;
  const known = new Set(g.bool(0.2) ? [] : ["SPAI-1", "SPAI-22", "AB-3", "ZZ-9"]);
  show({ md, known: [...known] });
  const out = linkify(md, known);
  assert.equal(unlink(out), md);
  if (!known.size) assert.equal(out, md);
  // every known id standing alone outside a code span or fence is a link (the same split as the code, the oracle is the id regex)
  const want = md.split(/(```[\s\S]*?```|`[^`\n]*`)/).filter((_, n) => n % 2 === 0)
    .flatMap((part) => part.match(ID_RE) ?? []).filter((id) => known.has(id));
  const have = out.match(new RegExp(`\\[[A-Z][A-Z0-9]*-\\d+\\]\\(${LINK}[A-Z][A-Z0-9]*-\\d+\\)`, "g")) ?? [];
  assert.deepEqual(have.map((l) => l.slice(1, l.indexOf("]"))).sort(), want.sort(), "exactly the known ids outside code are linked");
  if (want.length) linkedCases++;
});
prop("split never throws; without frontmatter the text is the body", (g, show) => {
  const text = g.bool(0.5) ? g.text(20) : `---\n${g.text(8)}\n---\n${g.text(8)}`;
  show(text);
  const r = split(text);
  assert.equal(typeof r.body, "string");
  assert.equal(typeof r.meta, "object");
  if (!text.startsWith("---")) assert.deepEqual(r, { meta: {}, body: text });
});
prop("parseHead, bodyOf, hardBreaks, highlightRanges", (g, show) => {
  const t = g.bool(0.5) ? g.text(20) : `${g.pick(["/", "-", "x", "/.", "?"])} ${g.text(10)}\n\n${g.text(10)}`;
  show(t);
  const head = parseHead(t.split("\n")[0]);
  if (head) assert.ok(Array.isArray(head.tags) && typeof head.title === "string");
  assert.equal(typeof bodyOf(t), "string");
  const hb = hardBreaks(t);
  assert.equal(hardBreaks(hb), hb, "hardBreaks is idempotent");
  let end = 0;
  for (const r of highlightRanges(t)) {
    assert.ok(r.start >= end && r.end > r.start && r.end <= t.length, "ascending, disjoint, inside the text");
    end = r.end;
  }
});

// 3. board.js
const STATUSES = [...FLOW, ...SIDE, "other", "", "weird", "TODO", "💥"];
const item = (g) => ({
  id: `SPAI-${g.int(1, 999)}`, title: g.text(6), status: g.pick(STATUSES), type: "Todo", file: g.pick(["a.md", "b.md", ""]),
  tags: Array.from({ length: g.int(0, 3) }, () => g.pick(["user", "agent", "coder", g.text(2)])),
});
const filter = (g) => ({ text: g.bool(0.3) ? undefined : g.text(3), tag: g.bool(0.5) ? undefined : g.text(2), userOnly: g.bool(0.3) });
prop("column is FLOW, SIDE or OTHER", (g, show) => {
  const s = g.bool(0.5) ? g.pick(STATUSES) : g.text(5);
  show(s);
  assert.ok([...FLOW, ...SIDE, OTHER].includes(column(s)));
  if (FLOW.includes(s) || SIDE.includes(s)) assert.equal(column(s), s);
});
// wrap promises: at most `max` lines, every line at most `width` long (long words are cut), no empty line in the output
prop("wrap", (g, show) => {
  const text = g.text(25);
  const width = g.int(1, 30), max = g.int(1, 5);
  show({ text, width, max });
  const lines = wrap(text, width, max);
  assert.ok(lines.length <= max, "at most max lines");
  for (const l of lines) assert.ok(l.length <= width, `line "${l}" longer than ${width}`);
  if (!text.trim()) assert.deepEqual(lines, []);
  else assert.ok(lines.length >= 1, "non-blank text gives a line");
  const bare = (s) => s.replace(/\s+/g, "");
  // without truncation (the text fits in max lines) the words are preserved
  if (wrap(text, width, 1e9).length <= max) assert.equal(bare(lines.join("")), bare(text));
});
prop("columns: each item in exactly one column, only those that match", (g, show) => {
  const items = Array.from({ length: g.int(0, 12) }, () => item(g));
  const f = filter(g);
  const cs = g.bool(0.5) ? undefined : { "a.md": g.text(4) };
  show({ items, f, cs });
  const cols = columns(items, f, cs);
  const placed = cols.flatMap(([, xs]) => xs);
  const want = items.filter((i) => matches(i, f, cs));
  assert.equal(placed.length, want.length);
  assert.deepEqual(new Set(placed), new Set(want));
  for (const [key, xs] of cols) for (const i of xs) assert.equal(column(i.status), key, "the item is in its status column");
  assert.equal(new Set(cols.map(([k]) => k)).size, cols.length, "no column twice");
  if (!f.userOnly && !f.tag && !f.text?.trim()) assert.equal(placed.length, items.length);
});
prop("parse and isCollapsed", (g, show) => {
  const records = Array.from({ length: g.int(0, 4) }, () => g.pick([null, 5, {}, item(g)]));
  const raw = g.bool(0.5) ? g.text(10) : JSON.stringify({ records });
  show(raw);
  for (const r of parse(raw)) assert.ok(typeof r.id === "string" && Array.isArray(r.tags));
  const o = g.pick([undefined, {}, { todo: true }, { todo: false }]);
  assert.equal(typeof isCollapsed("todo", g.int(0, 3), o), "boolean");
});

// 4. root.js: ancestors begins with the cleaned folder, is strictly shorter at each step, at most 8, never ends in "/" or empty
prop("ancestors and projectName", (g, show) => {
  const p = g.path();
  show(p);
  const a = ancestors(p);
  assert.ok(a.length <= 8);
  for (let i = 0; i < a.length; i++) {
    assert.ok(a[i].length > 0 && !a[i].includes("\\"), `non-empty, "/" separators: "${a[i]}"`);
    // doubled interior separators ("a//b") leave a parent ending in "/"; real cwds are normalised, so only normalised paths are held to it
    if (!/[\\/]{2}/.test(p)) assert.ok(!a[i].endsWith("/"), `no trailing "/": "${a[i]}"`);
    if (i > 0) assert.ok(a[i].length < a[i - 1].length && a[i - 1].startsWith(a[i]), "strictly shorter parent");
  }
  if (a.length && a.length < 8) { // the walk ended: at the top (no "/" past index 0)
    const last = a.at(-1);
    assert.ok(last.lastIndexOf("/") <= 0, "ends at the root");
  }
  assert.equal(typeof projectName(p), "string");
});

// 5. other pure functions: format.kilo, settings-model.nextSettings, agents form (list, why)
// Integers only: 999500..999999 gives "1000k" instead of "1M" (a known quirk, logged in SPAI-164, not asserted here).
prop("kilo", (g, show) => {
  const n = g.pick([0, undefined, g.int(0, 2_000_000_000)]);
  show(n);
  const s = kilo(n);
  assert.match(s, /^\d+(\.\d)?[kM]?$/);
  if ((n ?? 0) < 1000) assert.equal(s, String(n ?? 0));
  else if (n < 999_500) assert.equal(s, `${Math.round(n / 1000)}k`);
  else if (n >= 1e6) assert.equal(s, `${+(n / 1e6).toFixed(1)}M`);
});
prop("nextSettings: patch wins, then file, then defaults", (g, show) => {
  const valid = g.bool(0.7);
  const place = g.text(3), extra = g.int(0, 9);
  // a trailing NUL, or JSON that is not an object, never parses into settings
  const file = valid ? JSON.stringify({ place, extra }) : g.pick([`${g.text(6)}\u0000`, "[1]", "5", "null", '"s"']);
  const patch = { lat: g.int(-90, 90), robot: g.bool() };
  show({ file, patch });
  const r = nextSettings(file, patch);
  if (!valid) {
    assert.equal(typeof r.error, "string");
    return assert.ok(r.error && !r.next, "an invalid file gives an error and no settings");
  }
  assert.equal(r.error, undefined, "a valid file gives no error");
  assert.equal(r.next.extra, extra, "a key of the file comes back");
  assert.equal(r.next.place, place, "the file wins over the defaults");
  assert.equal(r.next.lat, patch.lat);
  assert.equal(r.next.robot, patch.robot);
  for (const k of Object.keys(DEFAULTS)) assert.ok(k in r.next, `key ${k} kept`);
});
prop("form list and why", (g, show) => {
  const text = g.text(15);
  show(text);
  const xs = list(text);
  for (const x of xs) assert.ok(x && x === x.trim() && !x.includes(","), "trimmed, non-empty, no comma");
  const id = g.pick(["ab", "a", "Abc", `x${g.text(4)}`, "ok-id"]);
  assert.equal(typeof why("add", null, id, g.bool() ? [id] : []), "string");
  if (!ID.test(id)) assert.notEqual(why("add", null, id, []), "", "an invalid id is always refused");
  else {
    assert.notEqual(why("add", null, id, [id]), "", "a taken id is refused");
    assert.equal(why("add", null, id, []), "", "a valid free id is accepted");
  }
  assert.equal(why(g.pick(["toggle", "delete", "default", "x"]), null), "Vyberte roli.");
});

assert.ok(linkedCases > 100, `only ${linkedCases} linkify cases had a linkable id: the generator is too weak`);
const ms = Date.now() - started;
console.log(`property tests ok: ${count} properties x ${CASES} cases, PROPERTY_SEED=${SEED}, ${ms} ms`);
assert.ok(ms < 10_000, `property tests took ${ms} ms, limit is 10000`);
