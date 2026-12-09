#!/usr/bin/env node
// Builds the Meiji figures (FIGURES below: the orchestrator's station master, the coder's carpenter) from their
// generated source sheets, each from a small config:
//   1. cuts the six key poses of the source row (one common scale per figure, bottom-centred on 80x72, transparent),
//   2. cleans stray pixels and effects that leaked into a neighbour pose,
//   3. animates them with small motions only (a 1-px bob of everything above the belt),
//   4. writes avatars/meiji/<role>/<pose>.png, avatars/meiji/meiji_<role>_sheet.png + .json
//      (same format as Velín's robot sheets; tools/robot.mjs picks them up) and a preview of every sequence.
// Usage: node tools/avatars/build.mjs [role=path/to/generated-sheet.jpg ...]   (given: copied to avatars/meiji/source/)
// Needs ImageMagick (magick). The preview of all figures goes to .claude/tmp/meiji-preview.png.

import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildRig } from "./rig.mjs";
import { buildCarpenter } from "./carpenter.mjs";
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const base = join(root, "avatars", "meiji");
const tmp = join(root, ".claude", "tmp");
const frames = join(tmp, "meiji-frames");
const magick = (...args) => execFileSync("magick", args, { encoding: "utf8" });

// Copies a built file over its target only when the pixels differ, so a rebuild leaves unchanged figures (and their
// PNG timestamp chunks) alone.
const place = (built, target) => {
  // compare prints the metric on stderr; "0" = same pixels (a size mismatch prints an error instead)
  const cmp = existsSync(target) && spawnSync("magick", ["compare", "-metric", "AE", target, built, "null:"], { encoding: "utf8" });
  if (cmp && cmp.stderr.trim().startsWith("0")) return;
  copyFileSync(built, target);
};

// Writes a sheet's json only when its content differs, so a checkout's line endings (CRLF) are left alone.
const putJson = (file, json) => {
  if (existsSync(file) && JSON.stringify(JSON.parse(readFileSync(file, "utf8"))) === JSON.stringify(JSON.parse(json))) return;
  writeFileSync(file, json);
};

const CELL = [80, 72];
const COLS = 20;
// sequence: [pose, frames, bob period in frames (0 = no bob)]; the order is the order in the sheet (same for all figures)
const SEQ = [["idle", 40, 20], ["think", 24, 24], ["blocked", 24, 6], ["done", 24, 24], ["error", 24, 12], ["sleep", 32, 32]];

// A figure: role, source sheet, crop rows [y, height] and x ranges of its six poses in the source,
// the one scale of all poses, BELT (rows above this bob; legs, floor props and hands stay put),
// CLEAN (pixels the cut leaves outside the figure, [x, y, w, h] in the cropped source) and
// CLOUD (the rain cloud of "error", rows above `split`, is shrunk and put over the cap, centred on headX).
const FIGURES = [
  {
    // The crop ends at source row 378, the soles of the boots, so the feet sit on the bottom line of the cell.
    // The body (cap to boots, 299-303 source rows) comes out about 68 rows of the 72.
    role: "orchestrator", source: "stationmaster-sheet.jpg", rig: "stationmaster-parts.jpg", rows: [0, 379], scale: "22.4%", belt: 50,
    preview: ["rig-preview.png", "gif-stationmaster"],
    poses: [["idle", [0, 235]], ["think", [235, 480]], ["blocked", [480, 760]],
      ["done", [755, 925]], ["error", [900, 1165]], ["sleep", [1160, 1376]]],
    // the "done" sparkle that reaches into the "error" cell, a speck beside "blocked", a speck of red at the foot of "done"
    clean: { blocked: [[278, 247, 3, 27]], done: [[149, 364, 22, 18]], error: [[0, 184, 26, 36]] },
    cloud: { error: { split: 78, shrink: 0.7, headX: 135 } },
  },
  {
    // One row of six poses at source rows 150-574: the soles are at row 572, the headband tuft at 237, so the
    // body (335 rows) at 20.3% is about 68 rows of the 72; the think bubble (top at 222) still fits the cell.
    // The carpenter's rig (carpenter.mjs) takes the key poses without the rain cloud (it cuts the cloud from the key sheet itself).
    role: "coder", source: "carpenter-sheet.jpg", rig: "carpenter-parts.jpg", rig3: "carpenter-parts-v3.jpg",
    rows: [150, 424], scale: "20.3%", belt: 56, preview: ["carp-preview.png", "gif"],
    poses: [["idle", [0, 235]], ["think", [235, 480]], ["blocked", [480, 715]],
      ["done", [715, 925]], ["error", [895, 1140]], ["sleep", [1140, 1376]]],
    // "done": the plank of "error" reaches in at the feet; "error": the sparkle and the right thumb of "done" lie in its cell
    clean: { done: [[185, 380, 25, 44]], error: [[0, 0, 55, 372]] },
    cloud: { error: { split: 82, shrink: 0.85, headX: 135 } },
  },
];

try { magick("-version"); } catch { console.error("avatars/build.mjs: needs ImageMagick (magick)"); process.exit(1); }
const given = Object.fromEntries(process.argv.slice(2).map((a) => a.split(/=(.*)/s)));
for (const fig of FIGURES) {
  fig.path = join(base, "source", fig.source);
  if (given[fig.role]) { mkdirSync(dirname(fig.path), { recursive: true }); copyFileSync(given[fig.role], fig.path); }
  if (!existsSync(fig.path)) {
    console.error(`avatars/build.mjs: no source sheet (${fig.path}); pass it as ${fig.role}=<path>`);
    process.exit(1);
  }
}

rmSync(frames, { recursive: true, force: true });
mkdirSync(frames, { recursive: true });
const wipe = ([x, y, w, h]) => ["-region", `${w}x${h}+${x}+${y}`, "-channel", "A", "-evaluate", "set", "0", "+channel", "+region"];
const blank = join(frames, "blank.png");
magick("-size", CELL.join("x"), "xc:none", blank);
const previewRows = [];

for (const fig of FIGURES) {
  const { role, scale, belt, clean = {}, cloud: clouds = {} } = fig;
  const [y0, h] = fig.rows;
  const posesDir = join(base, role);
  mkdirSync(posesDir, { recursive: true });

  // 1 + 2: the key poses
  for (const [name, [a, b]] of fig.poses) {
    const w = b - a;
    const prep = join(frames, `src-${role}-${name}.png`); // the pose on a transparent ground, in source pixels
    magick(fig.path, "-crop", `${w}x${h}+${a}+${y0}`, "+repage", "-alpha", "set", "-fuzz", "8%", "-fill", "none",
      "-draw", "color 1,1 floodfill", "-draw", `color ${w - 2},1 floodfill`,
      "-draw", `color 1,${h - 2} floodfill`, "-draw", `color ${w - 2},${h - 2} floodfill`,
      ...(clean[name] ?? []).flatMap(wipe), prep);
    const cloud = clouds[name];
    const body = join(frames, `${role}-${name}.png`);
    magick(prep, ...(cloud ? wipe([0, 0, w, cloud.split]) : []), "-filter", "box", "-resize", scale, "-background", "none",
      "-gravity", "south", "-extent", CELL.join("x"), "+repage", "-depth", "8", body);
    if (cloud) {
      magick(body, join(frames, `${role}-${name}-plain.png`)); // the pose without the cloud, for a rig that draws its own
      // the rain cloud sits above the cap in the source: smaller, over the cap brim, so the body keeps its size
      const small = join(frames, "cloud.png");
      magick(prep, "-crop", `${w}x${cloud.split}+0+0`, "+repage", "-trim", "+repage", "-filter", "box",
        "-resize", `${parseFloat(scale) * cloud.shrink}%`, small);
      const cw = Number(magick("identify", "-format", "%w", small));
      const x = Math.round((CELL[0] - (w * parseFloat(scale)) / 100) / 2 + (cloud.headX * parseFloat(scale)) / 100 - cw / 2);
      magick(body, small, "-gravity", "northwest", "-geometry", `+${x}+0`, "-composite", body);
    }
    magick(body, "-colors", "40", "-depth", "8", body);
    place(body, join(posesDir, `${name}.png`));
  }

  // 3: frame 0 = the pose, frame 1 = everything above the belt one pixel lower
  const frameOf = (name, bob) => {
    const pose = join(frames, `${role}-${name}.png`);
    if (!bob) return pose;
    const out = join(frames, `${role}-${name}-bob.png`);
    if (!existsSync(out)) {
      magick("-size", CELL.join("x"), "xc:none",
        "(", pose, "-crop", `${CELL[0]}x${CELL[1] - belt}+0+${belt}`, "+repage", ")", "-geometry", `+0+${belt}`, "-composite",
        "(", pose, "-crop", `${CELL[0]}x${belt}+0+0`, "+repage", ")", "-geometry", "+0+1", "-composite", out);
    }
    return out;
  };
  let list = [];
  let seq = {};
  if (fig.rig) {
    // the cut-out rig animates the key poses with parts from the parts sheet (rig.mjs)
    const pose = (n) => join(frames, `${role}-${n}.png`);
    const common = { magick, frames, parts: join(base, "source", fig.rig), sheet: fig.path, cell: CELL, belt };
    if (fig.rig3) {
      const plain = (n) => (existsSync(join(frames, `${role}-${n}-plain.png`)) ? join(frames, `${role}-${n}-plain.png`) : pose(n));
      ({ list, seq } = buildCarpenter({ ...common, parts3: join(base, "source", fig.rig3), pose: plain }));
    } else ({ list, seq } = buildRig({ ...common, pose }));
  } else {
    for (const [name, n, period] of SEQ) {
      seq[name] = [list.length, n, "loop"];
      for (let f = 0; f < n; f++) list.push(frameOf(name, period ? Math.floor(f / (period / 2)) % 2 : 0));
    }
  }
  const rows = Math.ceil(list.length / COLS);
  const rowFiles = [];
  for (let r = 0; r < rows; r++) {
    const cells = Array.from({ length: COLS }, (_, c) => list[r * COLS + c] ?? blank);
    const file = join(frames, `${role}-row${r}.png`);
    magick(...cells, "+append", "+repage", file);
    rowFiles.push(file);
  }
  const sheet = join(base, `meiji_${role}_sheet`);
  const built = join(frames, `${role}-sheet.png`);
  magick(...rowFiles, "-append", "+repage", "-depth", "8", built);
  place(built, `${sheet}.png`);
  const json = `${JSON.stringify({ cell: CELL, cols: COLS, fps: 10, seq })}\n`;
  putJson(`${sheet}.json`, json);

  // 4: one preview row per sequence, a frame every half bob period (the rig: rows x3 in rig-preview.png + a GIF each)
  if (fig.rig) {
    const gifs = join(tmp, fig.preview[1]);
    mkdirSync(gifs, { recursive: true });
    const rows = [];
    for (const [name, [first, n]] of Object.entries(seq)) {
      const step = Math.ceil(n / 20);
      const picks = list.slice(first, first + n).filter((_, i) => i % step === 0);
      const file = join(frames, `prev-${role}-${name}.png`);
      magick(...picks, "+append", "+repage", file);
      rows.push(file);
      const look = ["-background", "#fdf6e3", "-flatten", "-filter", "point", "-resize", "300%"];
      const shots = list.slice(first, first + n).flatMap((f) => ["(", f, ...look, ")"]);
      magick("-delay", "10", "-loop", "0", ...shots, join(gifs, `${name}.gif`));
    }
    magick(...rows, "-background", "#fdf6e3", "-gravity", "west", "-append", "+repage", "-filter", "point", "-resize", "300%",
      join(tmp, fig.preview[0]));
  }
  if (!fig.rig) for (const [name, n, period] of SEQ) {
    const step = Math.max(1, period / 2);
    const picks = [];
    for (let f = 0; f < n; f += step) picks.push(list[seq[name][0] + f]);
    const file = join(frames, `prev-${role}-${name}.png`);
    magick(...picks, "+append", "+repage", file);
    previewRows.push(file);
  }
  console.log(`meiji ${role}: ${fig.poses.length} poses, ${list.length} frames in ${rows} rows -> ${sheet}.png`);
}

// the preview: x4 on a light ground
if (previewRows.length) {
  magick(...previewRows, "-background", "none", "-gravity", "west", "-append", "+repage", "-background", "#fdf6e3", "-flatten",
    "-filter", "point", "-resize", "400%", join(tmp, "meiji-preview.png"));
}
rmSync(frames, { recursive: true, force: true });
