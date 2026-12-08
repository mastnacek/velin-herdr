// Cut-out rig for the carpenter (the coder's Meiji figure), like rig.mjs does for the station master. The six key poses
// are bodies for the head swaps (idle, think, blocked, done, error, sleep); the parts sheets supply the planing side
// view, shavings, the mallet, the measuring square, the ink line, the bicycle, the pencil, the cracked plank and the Zs.
// Everything is cut, scaled, moved and combined, nothing is drawn.
// buildCarpenter({ magick, frames, parts, parts3, sheet, pose, cell, belt }) -> { list, seq: { name: [first, n, mode] } }
// parts = carpenter-parts.jpg (v2), parts3 = carpenter-parts-v3.jpg (the better measuring frame), sheet = the key sheet.

import { join } from "node:path";
import { ease, off } from "./rig.mjs";

// --- config: crop boxes [x, y, w, h] in the parts sheets (found with magick -connected-components) ------------------
const HEAD_X = [29, 152, 276, 400, 522, 644, 769, 890]; // 0 neutral, 1 half, 2 closed, 3 left, 4 right, 5 smile, 6 surprised, 7 focused
const HEAD_BOX = (x) => [x - 1, 21, 106, 109];
const HEAD_S = 0.26, HEAD_S2 = 0.274; // heads on the key poses / on the standing parts (their bodies are a little bigger)
const STAND = 0.365; // standing figures: the body comes out about 68 rows of the 72, like the key poses
const PLANE = 0.35; // the planing side view is bent over and 80 wide: a little smaller
const FEET = 41; // x of the boots' centre in the cell (the key poses stand there)
const PLANE_R = [235, 476, 715, 963]; // x of the right trestle in the four planing phases (the beams end 30 px right of it)
// standing parts: [sheet, box, x of the boots' centre in the sheet, feet x in the cell (default FEET), head swap]
// head swap: [centre x, top y, wipe box] in the sheet, relative to the part's box (the baked head is wiped, a rig head is pasted)
const STANDING = {
  mal0: ["v2", [29, 429, 137, 208], 115.5], mal1: ["v2", [199, 439, 136, 198], 287.5],
  mal2: ["v2", [370, 440, 188, 197], 428, 32], // the strike reaches right: the feet move left so the star stays in the cell
  square: ["v3", [630, 436, 182, 201], 715.5, FEET, [81, 4, [40, 2, 84, 81]]], // the box stops right of the big impact star
  ink: ["v2", [823, 437, 163, 200], 892, FEET, [69, 5, [28, 3, 86, 80]]],
};
const SHAVING = { sh0: [160, 362, 47, 42], sh1: [273, 366, 52, 38], sh2: [388, 348, 111, 63], sh3: [553, 345, 148, 71],
  pile: [752, 342, 129, 75] };
const SHAVING_S = 0.2;
const BIKE_X = [29, 278, 526, 773], BIKE_S = 0.3;
const OTHER = { pencil: [[51, 928, 63, 64], 0.17], plank: [[147, 934, 143, 51], 0.2],
  puff0: [[328, 934, 56, 49], 0.2], z0: [[690, 933, 54, 57], 0.2], z1: [[793, 926, 62, 67], 0.2], z2: [[899, 913, 79, 86], 0.2] };
const CLOUD_BOX = [988, 143, 108, 92]; // in avatars/meiji/source/carpenter-sheet.jpg: the rain cloud of "error"
const CLOUD_S = HEAD_S; // the cloud is scaled like the heads; with only 5 rows above the hair it sits beside the head, upper right

// Per key pose: head anchor (cx = centre of the headband, top = first hair row, in cell pixels) and what to wipe out of
// the key pose (the head area is wiped for all; `x` narrows it, `also` = the plank at the feet, the Zs) and
// `keep` = a part of the old pose pasted back over the new head (the hand that scratches the head).
const POSES = {
  idle: { cx: 40, top: 3 },
  think: { cx: 35, top: 5, x: [28, 50], keep: [16, 10, 13, 22] },
  blocked: { cx: 34.5, top: 3, x: [20, 49] },
  done: { cx: 39, top: 5 },
  error: { cx: 43, top: 5, also: [[8, 62, 27, 10]] },
  sleep: { cx: 38.7, top: 5, also: [[50, 0, 30, 20]] },
};
const HEAD_H = 26; // rows wiped under the hair line: the pasted head (28 rows) covers the rest and the old neck stays

export function buildCarpenter({ magick, frames, parts, parts3, sheet, pose, cell, belt }) {
  const src = { v2: parts, v3: parts3 };
  const wipe = ([x, y, w, h]) => ["-region", `${w}x${h}+${x}+${y}`, "-channel", "A", "-evaluate", "set", "0", "+channel", "+region"];
  const dims = (f) => magick("identify", "-format", "%w %h", f).split(" ").map(Number);
  // cut a box out of a sheet (with a margin of background so the flood fill from the corners reaches it), optional wipe, scale
  const mk = (name, sheetName, [x, y, w, h], scale, wipeBox, key) => {
    const m = 4, out = join(frames, `c-${name}.png`);
    const corners = [[1, 1], [w + 2 * m - 2, 1], [1, h + 2 * m - 2], [w + 2 * m - 2, h + 2 * m - 2]];
    magick(src[sheetName] ?? sheetName, "-crop", `${w + 2 * m}x${h + 2 * m}+${x - m}+${y - m}`, "+repage", "-alpha", "set", "-fuzz", "8%",
      "-fill", "none", ...corners.flatMap(([fx, fy]) => ["-draw", `color ${fx},${fy} floodfill`]),
      ...(key ? ["-fuzz", "6%", "-transparent", "rgb(213,213,213)"] : []), // the grey inside the wheels is background too
      "-crop", `${w}x${h}+${m}+${m}`, "+repage", ...(wipeBox ? wipe(wipeBox) : []),
      "-filter", "box", "-resize", `${scale * 100}%`, "-depth", "8", out);
    return { file: out, w: dims(out)[0], h: dims(out)[1], scale };
  };
  const head = HEAD_X.map((x, i) => mk(`head${i}`, "v2", HEAD_BOX(x), HEAD_S));
  const headS = HEAD_X.map((x, i) => mk(`headb${i}`, "v2", HEAD_BOX(x), HEAD_S2));
  const plane = PLANE_R.map((r, i) => mk(`plane${i}`, "v2", [r - 195, 141, 227, 183], PLANE));
  const sh = Object.fromEntries(Object.entries(SHAVING).map(([n, b]) => [n, mk(n, "v2", b, SHAVING_S)]));
  const pile = [0.13, 0.15, 0.17, 0.19].map((s, i) => mk(`pile${i}`, "v2", SHAVING.pile, s));
  const other = Object.fromEntries(Object.entries(OTHER).map(([n, [box, s]]) => [n, mk(n, "v2", box, s)]));
  const bike = BIKE_X.map((x, i) => mk(`bike${i}`, "v2", [x, 657, 227, 238], BIKE_S, null, true));
  const stand = {};
  for (const [n, [sheetName, box, feet, at = FEET, headSwap]] of Object.entries(STANDING)) {
    const p = mk(n, sheetName, box, STAND, headSwap?.[2]);
    p.x = Math.round(at - (feet - box[0]) * STAND);
    p.y = cell[1] - p.h;
    if (headSwap) { p.cx = p.x + headSwap[0] * STAND; p.top = p.y + headSwap[1] * STAND; }
    stand[n] = p;
  }
  // the rain cloud of "error" is cut whole (with its drops) from the key sheet
  const cloud = join(frames, "c-cloud.png");
  const [cx0, cy0, cw, ch] = CLOUD_BOX;
  magick(sheet, "-crop", `${cw}x${ch}+${cx0}+${cy0}`, "+repage", "-alpha", "set", "-fuzz", "8%", "-fill", "none",
    ...[[1, 1], [cw - 2, 1], [1, ch - 2], [cw - 2, ch - 2]].flatMap(([fx, fy]) => ["-draw", `color ${fx},${fy} floodfill`]),
    "-trim", "+repage", "-filter", "box", "-resize", `${CLOUD_S * 100}%`, "-depth", "8", cloud);
  const cloudW = dims(cloud)[0];
  const hw = head[0].w;

  // key poses as bodies: the old head (and plank, Zs) wiped out; the hand over the head of "think" is kept
  const bodies = {};
  for (const [name, p] of Object.entries(POSES)) {
    const [x0, x1] = p.x ?? [Math.round(p.cx - 15), Math.round(p.cx + 15)];
    const out = join(frames, `c-body-${name}.png`);
    magick(pose(name), ...[[x0, p.top - 1, x1 - x0, HEAD_H + 1], ...(p.also ?? [])].flatMap(wipe), out);
    bodies[name] = out;
    if (p.keep) {
      const [kx, ky, kw, kh] = p.keep;
      p.keepFile = join(frames, `c-keep-${name}.png`);
      magick(pose(name), "-crop", `${kw}x${kh}+${kx}+${ky}`, "+repage", p.keepFile);
    }
  }

  const cache = new Map();
  const comp = (layers) => layers.flatMap(([f, x, y]) => [f, "-geometry", off(Math.round(x), Math.round(y)), "-composite"]);
  // spec: { body | part, head, dx, dy (everything above the belt moves), over: [[file, x, y]...] }
  const render = (spec) => {
    const key = JSON.stringify(spec);
    if (cache.has(key)) return cache.get(key);
    const out = join(frames, `rig-${cache.size}.png`);
    const layers = [];
    let base;
    if (spec.body) {
      const p = POSES[spec.body];
      base = bodies[spec.body];
      if (spec.head !== undefined) layers.push([head[spec.head].file, p.cx - hw / 2, p.top]);
      if (p.keepFile) layers.push([p.keepFile, p.keep[0], p.keep[1]]);
    } else {
      const p = stand[spec.part];
      base = null; // a plain transparent cell: blank.png is grey and would turn the colours grey
      layers.push([p.file, p.x, p.y]);
      if (spec.head !== undefined) layers.push([headS[spec.head].file, p.cx - headS[0].w / 2, p.top]);
    }
    const [w, h] = cell;
    const args = [...(base ? [base] : ["-size", `${w}x${h}`, "xc:none"]), ...comp(layers)];
    const { dx = 0, dy = 0 } = spec;
    if (dx || dy) {
      args.push("-write", "mpr:full", "+delete", "-size", `${w}x${h}`, "xc:none",
        "(", "mpr:full", "-crop", `${w}x${h - belt}+0+${belt}`, "+repage", ")", "-geometry", `+0+${belt}`, "-composite",
        "(", "mpr:full", "-crop", `${w}x${belt}+0+0`, "+repage", ")", "-geometry", off(dx, dy), "-composite");
    }
    args.push(...comp(spec.over ?? []));
    magick(...args, "-depth", "8", out);
    cache.set(key, out);
    return out;
  };
  // a loose part (a planing phase, a bicycle) on the transparent cell
  const loose = (key, layers) => {
    if (cache.has(key)) return cache.get(key);
    const out = join(frames, `rig-${cache.size}.png`);
    magick("-size", `${cell[0]}x${cell[1]}`, "xc:none", ...comp(layers), "-depth", "8", out);
    cache.set(key, out);
    return out;
  };

  const blink = (f, at, n = 1) => { // half, closed (n frames), half starting at frame `at`; returns a head index or null
    if (f === at || f === at + 1 + n) return 1;
    return f > at && f <= at + n ? 2 : null;
  };
  const glance = (f) => (f >= 6 && f <= 10 ? 3 : f >= 15 && f <= 19 ? 4 : 0); // left, then right
  const pencilEar = (name) => [other.pencil.file, POSES[name].cx + 10, POSES[name].top + 7]; // behind the right ear
  const pencilAt = (name, t, to) => { // flies from the ear (t = 0) to `to` (t = 1)
    const [, ex, ey] = pencilEar(name), e = ease(t);
    return [other.pencil.file, ex + (to[0] - ex) * e, ey + (to[1] - ey) * e];
  };
  const HAND = [47, 40]; // where the pencil goes (the hand in front of the chest)

  const defs = [];
  const seq = (name, n, mode, fn) => defs.push([name, n, mode, fn]);
  seq("idle", 40, "loop", (f) => {
    const g = f >= 26 && f <= 30 ? 3 : f >= 33 && f <= 35 ? 4 : null;
    return { body: "idle", head: blink(f, 14) ?? g ?? 0, dy: Math.floor(f / 10) % 2 };
  });
  // PLANING: two strokes of 12 frames; the four phases of a stroke, a shaving grows at the plane, a curl flies off, the pile grows
  const PLANE_AT = [27, 41, 46, 41]; // x of the plane's middle in the four phases (cell pixels)
  seq("event", 24, "loop", (f) => {
    const c = f % 12;
    const ph = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3][c];
    const pl = pile[Math.floor(f / 6)];
    const layers = [[pl.file, 34, cell[1] - pl.h], [plane[ph].file, 0, cell[1] - plane[ph].h]];
    const shave = c < 3 ? "sh0" : c < 6 ? "sh1" : c < 9 ? "sh2" : null;
    if (shave) layers.push([sh[shave].file, PLANE_AT[ph] - sh[shave].w / 2, 46 - sh[shave].h]);
    else { // the curl flies off to the upper right
      const t = (c - 9) / 3;
      layers.push([sh.sh3.file, PLANE_AT[2] + 12 + t * 8 - sh.sh3.w / 2, 38 - t * 18 - sh.sh3.h / 2]);
    }
    return { loose: `plane${ph}-${shave ?? "curl" + c}-${Math.floor(f / 6)}`, layers };
  });
  seq("read", 30, "loop", (f) => ({ part: "square", head: blink(f, 24, 2) ?? (f >= 12 && f <= 15 ? 0 : f >= 5 && f <= 8 ? 3 : 4) }));
  seq("think", 24, "loop", (f) => ({ body: "think", head: f >= 9 && f <= 15 ? 7 : 1, dy: 0 }));
  seq("blocked", 24, "loop", (f) => ({ body: "blocked", head: blink(f, 5) ?? (f >= 15 && f <= 18 ? 6 : 0), dy: Math.floor(f / 3) % 2 }));
  seq("done", 24, "loop", (f) => {
    if (f < 18) return { part: ["mal0", "mal0", "mal0", "mal1", "mal2", "mal2"][f % 6] };
    const dy = [0, 1, 2, 2, 1, 0][f - 18];
    return { body: "done", head: 5, dy, dx: dy === 2 ? -1 : 0 };
  });
  seq("error", 24, "loop", (f) => {
    const dx = f < 8 ? [0, -1, 1, -1, 1, -1, 0, 0][f] : 0;
    return { body: "error", head: 6, dx, dy: f >= 12 && f < 18 ? 1 : 0,
      over: [[other.plank.file, 6, 63], [cloud, cell[0] - cloudW - 1, 0]] };
  });
  seq("sleep", 32, "loop", (f) => ({ body: "sleep", head: 2, dy: [0, 1, 1, 0][Math.floor(f / 4) % 4],
    over: [0, 8].map((o) => {
      const q = ((f + o) % 16) / 16; // two Zs, rising and growing
      return [other[`z${q < 0.34 ? 0 : q < 0.67 ? 1 : 2}`].file, 50 + q * 8, 14 - q * 12];
    }) }));
  seq("wake", 17, "once", (f) => ({ body: "idle", head: f < 6 ? 2 : f < 12 ? 6 : 0, dy: f >= 6 && f < 9 ? -1 : 0 }));
  seq("ride", 77, "once", (f) => {
    const w = bike[0].w, x = f < 35 ? (cell[0] - w) / 2 + Math.pow(f / 34, 1.6) * (cell[0] + 10)
      : f < 41 ? -w - 10 : (cell[0] - w) / 2 - (1 - ease((f - 41) / 35)) * (cell[0] / 2 + w / 2 + 5);
    return { bike: f % 4, x };
  });
  seq("talk", 16, "loop", (f) => ({ body: "idle", head: Math.floor(f / 2) % 2 ? 6 : 0, dy: Math.floor(f / 8) % 2 }));
  // the pencil comes from behind the ear to the hand, then he pulls the ink line
  seq("glasses_on", 29, "once", (f) => {
    if (f < 4) return { body: "idle", head: 0, over: [pencilEar("idle")] };
    if (f < 12) return { body: "idle", head: 4, over: [pencilAt("idle", (f - 4) / 7, HAND)] };
    return { part: "ink", head: f % 11 === 0 ? 1 : f < 20 ? 4 : 0 };
  });
  seq("read_g", 30, "loop", (f) => {
    const s = { part: "square", head: blink(f, 24, 2) ?? (f >= 12 && f <= 15 ? 0 : 4) };
    return { ...s, over: [[other.pencil.file, 60 + [0, 1, 2, 1][Math.floor(f / 2) % 4], 36 + [0, 1, 0, 0][Math.floor(f / 3) % 4]]] };
  });
  seq("glasses_off", 29, "once", (f) => { // the pencil goes back behind the ear
    if (f < 5) return { part: "square", head: 4, over: [[other.pencil.file, 60, 36]] };
    if (f < 14) return { body: "idle", head: 4, over: [pencilAt("idle", 1 - (f - 5) / 8, HAND)] };
    return { body: "idle", head: f === 20 ? 1 : 0, over: [pencilEar("idle")] };
  });

  const list = [];
  const out = {};
  for (const [name, n, mode, fn] of defs) {
    out[name] = [list.length, n, mode];
    for (let f = 0; f < n; f++) {
      const s = fn(f);
      list.push(s.bike !== undefined ? loose(`bike${s.bike}@${Math.round(s.x)}`, [[bike[s.bike].file, s.x, cell[1] - bike[s.bike].h]])
        : s.loose ? loose(s.loose, s.layers) : render(s));
    }
  }
  return { list, seq: out };
}
