// Cut-out rig for the station master (the orchestrator's Meiji figure). The six key poses are the bodies; the parts
// sheet (avatars/meiji/source/stationmaster-parts.jpg) supplies heads, flags, spectacles, steam, Z letters and the
// bicycle. A frame = body variant + head pasted at an anchor + flag + a small shift of everything above the belt,
// then loose overlays (steam, Z, spectacles, bicycle). Everything is cut, scaled, moved and combined, nothing drawn.
// buildRig({ magick, frames, parts, pose, cell, belt }) -> { list: [png files in sheet order], seq: { name: [first, n, mode] } }

import { join } from "node:path";

// --- config: crop boxes in the parts sheet [x, y, w, h] (found with magick -connected-components) -----------------
const HEAD_X = [22, 168, 315, 461, 610, 757, 904, 1050]; // 0 neutral, 1 half, 2 closed, 3 left, 4 right, 5 smile, 6 surprised, 7 whistle
const HEAD_BOX = (x) => [x - 3, 17, 134, 140];
const FLAG_X = { red: [37, 187, 337, 487], green: [629, 776, 926, 1076] };
const FLAG_BOX = (x) => [x - 2, 476, 97, 126];
const BIKE_X = [67, 352, 619, 922];
const BIKE_BOX = (x) => [x, 605, 211, 193];
const OTHER = { // name: [box, scale %]
  // boxes keep a margin of background around each part so the flood fill from the corners reaches it
  glasses: [[167, 833, 123, 44], 22.7],
  puff0: [[370, 818, 63, 59], 17], puff1: [[490, 810, 85, 78], 17], puff2: [[615, 802, 112, 80], 17],
  z0: [[790, 833, 36, 40], 22.7], z1: [[899, 822, 43, 51], 22.7], z2: [[994, 806, 66, 79], 22.7],
};
const HEAD_SCALE = 22.7, FLAG_SCALE = 20, BIKE_SCALE = 29;
const OUTLINE = "#1c1a33";
const CLOUD_BOX = [995, 0, 100, 78]; // in avatars/meiji/source/stationmaster-sheet.jpg: the cloud above the "error" cap
// Only 7 rows lie above the cap of "error" (it starts at row 8): too few for a cloud with drops, so the cloud sits
// above-right of the cap, 13 rows tall, one pixel clear of the cap's right edge.
const CLOUD_H = 13;

// Per key pose: head anchor (cx = centre of the cap, top = first cap row, in cell pixels), what to wipe out of the
// key pose (head area is wiped for all; `also` = a bubble, the old flag, the old Zs) and where its flag/glasses go.
const POSES = {
  idle: { cx: 40, top: 3 },
  think: { cx: 35, top: 5, half: 16, bubble: [51, 0, 20, 21] },
  blocked: { cx: 28, top: 4, flag: [49, 7, 23, 20], flagAt: [49, 26] },
  done: { cx: 40, top: 7 },
  error: { cx: 41, top: 8, cloud: [20, 0, 45, 8] }, // the old cloud is wiped; the whole cloud comes back as an overlay
  sleep: { cx: 35, top: 5, z: [50, 0, 30, 20] },
};
const FACE_Y = 20; // spectacles centre below the cap top
const WIPE_TO = 31; // the head wipe ends above the collar

export const off = (x, y) => `${x < 0 ? "-" : "+"}${Math.abs(x)}${y < 0 ? "-" : "+"}${Math.abs(y)}`;
export const ease = (t) => t * t * (3 - 2 * t);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function buildRig({ magick, frames, parts, sheet, pose, cell, belt }) {
  const mk = (name, box, scale, key) => {
    const [x, y, w, h] = box;
    const out = join(frames, `part-${name}.png`);
    const args = [parts, "-crop", `${w}x${h}+${x}+${y}`, "+repage", "-alpha", "set", "-fuzz", key ? "6%" : "8%", "-fill", "none"];
    if (key) args.push("-transparent", "rgb(213,213,213)");
    else for (const [fx, fy] of [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]]) args.push("-draw", `color ${fx},${fy} floodfill`);
    magick(...args, "-filter", "box", "-resize", `${scale}%`, "-depth", "8", out);
    return out;
  };
  const dims = (f) => magick("identify", "-format", "%w %h", f).split(" ").map(Number);
  const head = HEAD_X.map((x, i) => mk(`head${i}`, HEAD_BOX(x), HEAD_SCALE));
  const flag = {};
  for (const c of ["red", "green"]) flag[c] = FLAG_X[c].map((x, i) => mk(`${c}${i}`, FLAG_BOX(x), FLAG_SCALE));
  const bike = BIKE_X.map((x, i) => mk(`bike${i}`, BIKE_BOX(x), BIKE_SCALE, true));
  const other = Object.fromEntries(Object.entries(OTHER).map(([n, [box, s]]) => [n, mk(n, box, s)]));
  // the Zs are white: a 1-px dark outline (the cap's blue) keeps them readable on light and dark themes
  for (const z of ["z0", "z1", "z2"]) {
    magick(other[z], "(", "+clone", "-channel", "A", "-morphology", "Dilate", "Diamond:1", "+channel", "-fill", OUTLINE,
      "-colorize", "100", ")", "+swap", "-composite", other[z]);
  }
  // the rain cloud of "error": cut whole (with its drops) from the key sheet, small enough for the rows above the cap
  const cloud = join(frames, "part-cloud.png");
  const [cx0, cy0, cw, ch] = CLOUD_BOX;
  magick(sheet, "-crop", `${cw}x${ch}+${cx0}+${cy0}`, "+repage", "-alpha", "set", "-fuzz", "8%", "-fill", "none",
    ...[[1, 1], [cw - 2, 1], [1, ch - 2], [cw - 2, ch - 2]].flatMap(([fx, fy]) => ["-draw", `color ${fx},${fy} floodfill`]),
    "-trim", "+repage", "-filter", "box", "-resize", `x${CLOUD_H}`, "-depth", "8", cloud);
  const [hw] = dims(head[0]);
  const bikeW = dims(bike[0])[0], bikeH = dims(bike[0])[1];
  const gw = dims(other.glasses)[0];

  const wipe = ([x, y, w, h]) => ["-region", `${w}x${h}+${x}+${y}`, "-channel", "A", "-evaluate", "set", "0", "+channel", "+region"];
  // body variants: the key pose with its head (and bubble / flag / Zs) wiped out
  const bodies = {};
  for (const [name, p] of Object.entries(POSES)) {
    const half = p.half ?? 17;
    const w = [[p.cx - half, p.top - 1, half * 2, WIPE_TO - p.top + 1]];
    for (const k of ["flag", "z", "cloud"]) if (p[k]) w.push(p[k]);
    const out = join(frames, `body-${name}.png`);
    magick(pose(name), ...w.flatMap(wipe), out);
    bodies[name] = out;
  }
  const readBody = join(frames, "body-read.png"); // the pocket-watch pose without its bubble
  magick(bodies.think, ...wipe(POSES.think.bubble), readBody);
  bodies.read = readBody;
  POSES.read = POSES.think;

  const cache = new Map();
  const comp = (base, layers) => {
    const args = [base];
    for (const [f, x, y] of layers) args.push(f, "-geometry", off(Math.round(x), Math.round(y)), "-composite");
    return args;
  };
  // spec: { body, head, flag: [color, phase], dx, dy (the part above the belt moves), over: [[file, x, y]...] }
  const render = (spec) => {
    const key = JSON.stringify(spec);
    if (cache.has(key)) return cache.get(key);
    const p = POSES[spec.body];
    const out = join(frames, `rig-${cache.size}.png`);
    const layers = [];
    if (spec.head !== undefined) layers.push([head[spec.head], p.cx - hw / 2, p.top]);
    if (spec.flag) {
      const f = flag[spec.flag[0]][spec.flag[1]];
      layers.push([f, p.flagAt[0], p.flagAt[1] - dims(f)[1]]);
    }
    const { dx = 0, dy = 0 } = spec;
    const w = cell[0], h = cell[1];
    const args = comp(bodies[spec.body], layers);
    if (dx || dy) {
      args.push("-write", "mpr:full", "+delete", "-size", `${w}x${h}`, "xc:none",
        "(", "mpr:full", "-crop", `${w}x${h - belt}+0+${belt}`, "+repage", ")", "-geometry", `+0+${belt}`, "-composite",
        "(", "mpr:full", "-crop", `${w}x${belt}+0+0`, "+repage", ")", "-geometry", off(dx, dy), "-composite");
    }
    for (const [f, x, y] of spec.over ?? []) args.push(f, "-geometry", off(Math.round(x), Math.round(y)), "-composite");
    magick(...args, "-depth", "8", out);
    cache.set(key, out);
    return out;
  };
  const bikeFrame = (n, x) => {
    const key = `bike${n}@${x}`;
    if (cache.has(key)) return cache.get(key);
    const out = join(frames, `rig-${cache.size}.png`);
    magick("-size", `${cell[0]}x${cell[1]}`, "xc:none", bike[n], "-geometry", off(Math.round(x), cell[1] - bikeH),
      "-composite", "-depth", "8", out);
    cache.set(key, out);
    return out;
  };

  const blink = (f, at, n = 1) => { // half, closed (n frames), half starting at frame `at`; returns a head index or null
    if (f === at || f === at + 1 + n) return 1;
    return f > at && f <= at + n ? 2 : null;
  };
  const glassesAt = (name, dy = 0) => [POSES[name].cx - gw / 2, POSES[name].top + FACE_Y + dy - dims(other.glasses)[1] / 2];
  const sleepZ = (f) => [0, 8].map((o) => {
    const q = ((f + o) % 16) / 16;
    return [other[`z${q < 0.34 ? 0 : q < 0.67 ? 1 : 2}`], 49 + q * 9, 15 - q * 13];
  });

  const defs = [];
  const seq = (name, n, mode, fn) => defs.push([name, n, mode, fn]);

  seq("idle", 40, "loop", (f) => {
    const g = f >= 26 && f <= 30 ? 3 : f >= 33 && f <= 35 ? 4 : null;
    return { body: "idle", head: blink(f, 14) ?? g ?? 0, dy: Math.floor(f / 10) % 2 };
  });
  const glance = (f) => (f >= 6 && f <= 10 ? 3 : f >= 15 && f <= 19 ? 4 : 0); // left, then right
  seq("event", 24, "loop", (f) => ({ body: "blocked", head: blink(f, 9) ?? (f >= 16 && f <= 19 ? 4 : 0),
    flag: ["green", Math.floor(f / 2) % 4], dy: Math.floor(f / 6) % 2 }));
  seq("read", 30, "loop", (f) => ({ body: "read", head: blink(f, 24, 2) ?? glance(f), dy: Math.floor(f / 15) % 2 }));
  seq("think", 24, "loop", (f) => ({ body: "think", head: f >= 9 && f <= 15 ? 4 : 1, dy: 0 }));
  seq("blocked", 24, "loop", (f) => {
    const q = (f % 8) / 8; // a puff grows from the whistle, rising
    const puff = other[`puff${q < 0.34 ? 0 : q < 0.67 ? 1 : 2}`];
    return { body: "blocked", head: 7, flag: ["red", Math.floor(f / 2) % 4], dy: Math.floor(f / 3) % 2,
      over: [[puff, 36 + q * 4, 20 - q * 8]] };
  });
  seq("done", 24, "loop", (f) => {
    const dy = [0, 1, 2, 2, 1, 0][Math.floor(f / 2) % 6];
    return { body: "done", head: 5, dy, dx: dy === 2 ? -1 : 0 };
  });
  seq("error", 24, "loop", (f) => {
    const dx = f < 8 ? [0, -1, 1, -1, 1, -1, 0, 0][f] : 0;
    return { body: "error", head: 6, dx, dy: f >= 12 && f < 18 ? 1 : 0, over: [[cloud, POSES.error.cx + 16 + dx, 0]] };
  });
  seq("sleep", 32, "loop", (f) => ({ body: "sleep", head: 2, dy: [0, 1, 1, 0][Math.floor(f / 4) % 4], over: sleepZ(f) }));
  seq("wake", 17, "once", (f) => ({ body: "idle", head: f < 6 ? 2 : f < 12 ? 6 : 0, dy: f >= 6 && f < 9 ? -1 : 0 }));
  seq("ride", 77, "once", (f) => {
    if (f < 35) return { bike: f % 4, x: (cell[0] - bikeW) / 2 + Math.pow(f / 34, 1.6) * (cell[0] + 10) };
    if (f < 41) return { bike: f % 4, x: -bikeW - 10 };
    return { bike: f % 4, x: (cell[0] - bikeW) / 2 - (1 - ease((f - 41) / 35)) * (cell[0] / 2 + bikeW / 2 + 5) };
  });
  seq("talk", 16, "loop", (f) => ({ body: "idle", head: Math.floor(f / 2) % 2 ? 6 : 0, dy: Math.floor(f / 8) % 2 }));
  // the spectacles fly from the watch hand to the eyes (and back): t = 0 at the hand, 1 on the face
  const flight = (f, t) => {
    const [gx, gy] = glassesAt("read", 0);
    const e = ease(t);
    const x = gx + (1 - e) * 20, y = gy + (1 - e) * 14;
    return { body: "read", head: t < 1 ? (f % 8 < 4 ? 4 : 0) : (f % 9 === 0 ? 1 : 0), over: [[other.glasses, x, y]] };
  };
  seq("glasses_on", 29, "once", (f) => flight(f, clamp((f - 3) / 12, 0, 1)));
  seq("read_g", 30, "loop", (f) => {
    const [gx, gy] = glassesAt("read", 0);
    return { body: "read", head: blink(f, 24, 2) ?? glance(f), over: [[other.glasses, gx, gy]] };
  });
  seq("glasses_off", 29, "once", (f) => flight(f, clamp(1 - (f - 12) / 12, 0, 1)));

  const list = [];
  const out = {};
  for (const [name, n, mode, fn] of defs) {
    out[name] = [list.length, n, mode];
    for (let f = 0; f < n; f++) {
      const s = fn(f);
      list.push(s.bike !== undefined ? bikeFrame(s.bike, s.x) : render(s));
    }
  }
  return { list, seq: out };
}
