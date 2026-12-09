// The Kolega of the robot set: a big helmet with the glowing eye moving inside its visor, no body (not a Meiji figure).
// The parts sheet (avatars/kolega-eye/kolega-eye-parts.jpg: helmet, eye, eyelid) is cut, scaled, moved and combined; glow, tint,
// flare, sparkle and shake are ImageMagick operations; the Z letters come from the station master's parts sheet. Nothing is drawn
// except the visor mask (a circle) and the little sparkle.
// Usage: node tools/avatars/eye.mjs [parts.jpg]   (given: copied to avatars/kolega-eye/kolega-eye-parts.jpg)
// Writes avatars/kolega-eye/eye_sheet.png + .json (tools/robot.mjs makes it the Kolega's robot-set sheet) and the previews and
// GIFs in avatars/kolega-eye/wip/. Needs ImageMagick (magick).

import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const off = (x, y) => `${x < 0 ? "-" : "+"}${Math.abs(x)}${y < 0 ? "-" : "+"}${Math.abs(y)}`;
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const HELMET = [40, 198, 456, 360], EYE = [565, 231, 302, 295], LID = [965, 242, 277, 279]; // crop boxes [x, y, w, h]
const HELMET_SCALE = 13; // % : the helmet (446 px wide in the source) is about three quarters of the 80-px cell width
const VISOR = [231, 182, 18]; // visor centre in the trimmed helmet (source px) and its radius in cell px
const EYE_D = 18, REACH = 7; // eye diameter and the farthest it travels from the visor centre (cell px)
const Z_BOX = { z0: [790, 833, 36, 40], z1: [899, 822, 43, 51], z2: [994, 806, 66, 79] }, Z_SCALE = 17;
const OUTLINE = "#1c1a33";
const ORANGE = "rgba(255,120,20,0.5)", RED = "rgb(215,30,30)";

function buildEye({ magick, frames, parts, zparts, cell }) {
  const [W, H] = cell;
  const mk = (src, name, [x, y, w, h], resize, trim, clip = []) => {
    const out = join(frames, `eye-${name}.png`);
    magick(src, "-crop", `${w}x${h}+${x}+${y}`, "+repage", "-alpha", "set", "-fuzz", "8%", "-fill", "none",
      ...[[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]].flatMap(([fx, fy]) => ["-draw", `color ${fx},${fy} floodfill`]),
      ...(trim ? ["-trim", "+repage"] : []), ...clip, "-filter", "box", "-resize", resize, "-depth", "8", out);
    return out;
  };
  const dims = (f) => magick("identify", "-format", "%w %h", f).split(" ").map(Number);
  const helmet = mk(parts, "helmet", HELMET, `${HELMET_SCALE}%`, true);
  const [hw, hh] = dims(helmet);
  const hx = Math.round((W - hw) / 2), hy = Math.round((H - hh) / 2);
  const dy = hy - (H - hh); // centred (an eye, not legs); dy = how far it moved up from the bottom line
  const vx = hx + Math.round(VISOR[0] * HELMET_SCALE / 100), vy = hy + Math.round(VISOR[1] * HELMET_SCALE / 100), vr = VISOR[2];
  // the pale peach rim of the source turns white when brightened: keep only the dark-red disc (source px: centre 146,142, r 124)
  const disc = ["(", "+clone", "-alpha", "transparent", "+antialias", "-fill", "white", "-draw", "circle 146,142 270,142",
    "-antialias", ")", "-compose", "DstIn", "-composite", "-compose", "Over", "-trim", "+repage"];
  const eye = mk(parts, "eye", EYE, `${EYE_D}x${EYE_D}!`, true, disc);
  const lid = mk(parts, "lid", LID, `${vr * 2 + 4}x${vr * 2 + 4}!`, true);
  const zs = {};
  for (const [n, box] of Object.entries(Z_BOX)) {
    zs[n] = mk(zparts, n, box, `${Z_SCALE}%`, false);
    // white letters: a 1-px dark outline keeps them readable on light and dark themes
    magick(zs[n], "(", "+clone", "-channel", "A", "-morphology", "Dilate", "Diamond:1", "+channel", "-fill", OUTLINE,
      "-colorize", "100", ")", "+swap", "-composite", zs[n]);
  }
  const circle = (name, fill, r) => { // the visor: a hard-edged disc (mask for the eye and lid, tint for the blink)
    const out = join(frames, `eye-${name}.png`);
    magick("-size", `${W}x${H}`, "xc:none", "+antialias", "-fill", fill, "-draw", `circle ${vx},${vy} ${vx + r},${vy}`, out);
    return out;
  };
  const mask = circle("mask", "white", vr - 1), tint = circle("tint", ORANGE, vr);
  const spark = join(frames, "eye-spark.png"); // a 5-px plus, the little flash of "done"
  magick("-size", "7x7", "xc:none", "+antialias", "-fill", "#fff6c8", "-draw", "rectangle 3,0 3,6", "-draw", "rectangle 0,3 6,3",
    "-fill", "#ffd23c", "-draw", "rectangle 2,2 4,4", spark);

  const cache = new Map();
  // the eye with its glow on a G x G ground: bright = brightness, red = turns red (0..1), glow = size of the halo
  const G = EYE_D * 2; // the halo is a radial gradient (round, fades to nothing inside G), never a resized square
  const eyeVariant = ({ bright = 1, red = 0, glow = 1 }) => {
    const key = `${bright}|${red}|${glow}`;
    if (cache.has(key)) return cache.get(key);
    const out = join(frames, `eyev-${cache.size}.png`);
    const grade = [...(red ? ["-fill", RED, "-colorize", `${Math.round(red * 60)}%`] : []),
      "-modulate", `${Math.round(bright * 100)},${Math.round(100 + (bright - 1) * 20)}`];
    const tone = red ? "rgba(235,40,30," : "rgba(255,130,30,";
    const halo = ["-define", `gradient:radius=${Math.round(EYE_D / 2 * (1.15 + glow * 0.3))}`, "-size", `${G}x${G}`,
      `radial-gradient:${tone}${Math.min(1, 0.35 + glow * 0.2)})-${tone}0)`];
    magick("-size", `${G}x${G}`, "xc:none", "-gravity", "center", "(", ...halo, ")", "-composite",
      "(", eye, ...grade, ")", "-composite", "-depth", "8", out);
    cache.set(key, out);
    return out;
  };
  // spec: { x, y (eye offset), bright, red, glow, lid (0 open .. 1 closed), blink (visor tint), over: [[file, x, y]] }
  const render = (s) => {
    const key = JSON.stringify(s);
    if (cache.has(key)) return cache.get(key);
    const out = join(frames, `eye-f${cache.size}.png`);
    let { x = 0, y = 0 } = s;
    const d = Math.hypot(x, y);
    if (d > REACH) { x *= REACH / d; y *= REACH / d; } // the eye never leaves the visor
    const lidY = vy - vr - 2 - (1 - (s.lid ?? 0)) * (vr * 2 + 6);
    const at = (f, ax, ay) => [f, "-geometry", off(Math.round(ax), Math.round(ay)), "-composite"];
    // the helmet, then the visor layer (tint, eye, lid) clipped to the visor, then loose overlays
    const args = ["-size", `${W}x${H}`, "xc:none", "-gravity", "northwest", ...at(helmet, hx, hy), "(", "-size", `${W}x${H}`, "xc:none"];
    if (s.blink) args.push(...at(tint, 0, 0));
    args.push(...at(eyeVariant(s), vx - G / 2 + x, vy - G / 2 + y));
    if (s.lid) args.push(...at(lid, vx - vr - 2, lidY));
    args.push(...at(mask, 0, 0).slice(0, 3), "-compose", "DstIn", "-composite", ")", "-compose", "Over", "-geometry", "+0+0", "-composite");
    for (const [f, ox, oy] of s.over ?? []) args.push(...at(f, ox, oy));
    magick(...args, "-depth", "8", out);
    cache.set(key, out);
    return out;
  };

  const sin = (f, n, k = 1) => Math.sin((2 * Math.PI * f * k) / n);
  const blink = (f, at) => [0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25][f - at] ?? 0; // eyelid: 3 frames down, 1 closed, 3 up from frame `at`
  const defs = [];
  const seq = (name, n, mode, fn) => defs.push([name, n, mode, fn]);
  seq("idle", 40, "loop", (f) => ({ x: 6 * sin(f, 40), y: 4 * sin(f, 40, 2), lid: blink(f, 28) }));
  seq("event", 24, "loop", (f) => ({ x: (1 - ease(clamp(f / 4, 0, 1))) * 7, y: (1 - ease(clamp(f / 4, 0, 1))) * -4,
    bright: Math.round((1.35 - 0.35 * clamp(f / 14, 0, 1)) * 10) / 10, glow: f < 14 ? 2 : 1 }));
  // reading: four lines, each swept left to right in 7 frames, a jump back to the left one line lower, then back to the top
  seq("read", 30, "loop", (f) => {
    const line = Math.min(3, Math.floor(f / 7)), back = f >= 28; // frames 28-29: the eye is back at the top left
    return { x: back ? -5 : -5 + 10 * ((f % 7) / 6), y: back ? -4 : [-4, -1.3, 1.3, 4][line] };
  });
  seq("think", 24, "loop", (f) => ({ x: 7, y: -6, glow: Math.round((1 + sin(f, 24)) * 10) / 10 }));
  seq("blocked", 24, "loop", (f) => ({ x: 0, y: 3, lid: 0.45, blink: f % 12 < 6 }));
  seq("done", 24, "loop", (f) => ({ x: 0, y: 0, bright: Math.round((1.4 - 0.4 * clamp(f / 10, 0, 1)) * 10) / 10, glow: f < 10 ? 2 : 1,
    over: f >= 3 && f < 11 ? [[spark, f % 2 ? 66 : 70, (f % 2 ? 18 : 22) + dy]] : [] }));
  seq("error", 24, "loop", (f) => ({ x: f < 16 ? [-3, 3, -2, 3, -3, 2][f % 6] : 0, y: f < 16 ? [1, -1, 0, -1, 1, 0][f % 6] : 0, red: 1 }));
  seq("sleep", 32, "loop", (f) => ({ lid: 1, over: [0, 16].map((o) => {
    const q = ((f + o) % 32) / 32; // a Z rises from the right shoulder, growing
    // ends at y 4 so the big Z stays inside the cell
    return [zs[`z${q < 0.34 ? 0 : q < 0.67 ? 1 : 2}`], 58 + q * 9, 28 + dy - q * (24 + dy)];
  }) }));
  seq("wake", 17, "once", (f) => ({ lid: clamp(1 - f / 7, 0, 1), x: f < 8 ? 0 : [-6, -6, -2, 6, 6, 3, 0, 0, 0][f - 8], y: 0 }));
  seq("talk", 16, "loop", (f) => ({ bright: Math.round((1.15 + 0.2 * sin(f, 16)) * 100) / 100,
    glow: Math.round((1 + sin(f, 16)) * 10) / 10 }));

  const list = [];
  const out = {};
  for (const [name, n, mode, fn] of defs) {
    out[name] = [list.length, n, mode];
    for (let f = 0; f < n; f++) list.push(render(fn(f)));
  }
  return { list, seq: out };
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const dir = join(root, "avatars", "kolega-eye"), wip = join(dir, "wip");
const tmp = join(root, ".claude", "tmp"), frames = join(tmp, "eye-frames");
const CELL = [80, 72], COLS = 20;
const magick = (...args) => execFileSync("magick", args, { encoding: "utf8" });
try { magick("-version"); } catch { console.error("eye.mjs: needs ImageMagick (magick)"); process.exit(1); }
const parts = join(dir, "kolega-eye-parts.jpg");
mkdirSync(dir, { recursive: true });
if (process.argv[2]) copyFileSync(process.argv[2], parts);
if (!existsSync(parts)) { console.error(`eye.mjs: no parts sheet (${parts}); pass it as the argument`); process.exit(1); }
rmSync(frames, { recursive: true, force: true });
mkdirSync(frames, { recursive: true });
mkdirSync(wip, { recursive: true });

const zparts = join(root, "avatars", "meiji", "source", "stationmaster-parts.jpg");
const { list, seq } = buildEye({ magick, frames, parts, zparts, cell: CELL });
const blank = join(frames, "blank.png");
magick("-size", CELL.join("x"), "xc:none", blank);
const rowFiles = [];
for (let r = 0; r * COLS < list.length; r++) {
  const file = join(frames, `row${r}.png`);
  magick(...Array.from({ length: COLS }, (_, c) => list[r * COLS + c] ?? blank), "+append", "+repage", file);
  rowFiles.push(file);
}
const built = join(frames, "sheet.png"), target = join(dir, "eye_sheet.png");
magick(...rowFiles, "-append", "+repage", "-depth", "8", built);
// keep the tracked file (and its PNG chunks) when the pixels are the same
const cmp = existsSync(target) && spawnSync("magick", ["compare", "-metric", "AE", target, built, "null:"], { encoding: "utf8" });
if (!(cmp && cmp.stderr.trim().startsWith("0"))) copyFileSync(built, target);
const json = `${JSON.stringify({ cell: CELL, cols: COLS, fps: 10, seq })}\n`;
const meta = join(dir, "eye_sheet.json");
if (!existsSync(meta) || readFileSync(meta, "utf8") !== json) writeFileSync(meta, json);

// previews: a GIF per sequence and strips of all sequences on a light and a dark ground (dark: event, done, error, sleep)
const LIGHT = "#fdf6e3", DARK = "#1a221e";
const strips = { light: [], dark: [] };
const look = (bg) => ["-background", bg, "-flatten", "-filter", "point", "-resize", "300%"];
for (const [name, [first, n]] of Object.entries(seq)) {
  const mine = list.slice(first, first + n);
  magick("-delay", "10", "-loop", "0", ...mine.flatMap((f) => ["(", f, ...look(LIGHT), ")"]), join(wip, `${name}.gif`));
  for (const [key, bg] of [["light", LIGHT], ["dark", DARK]]) {
    if (key === "dark" && !["event", "done", "error", "sleep"].includes(name)) continue;
    const file = join(frames, `strip-${name}-${key}.png`);
    magick(...mine.filter((_, i) => i % Math.ceil(n / 12) === 0), "+append", "+repage", "-background", bg, "-flatten", file);
    strips[key].push(file);
  }
}
for (const [key, files] of Object.entries(strips)) {
  magick(...files, "-background", key === "light" ? LIGHT : DARK, "-gravity", "west", "-append", "+repage", "-filter", "point",
    "-resize", "300%", join(wip, `preview-${key}.png`));
}
rmSync(frames, { recursive: true, force: true });
console.log(`kolega eye: ${list.length} frames -> ${target}`);
