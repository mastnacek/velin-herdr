#!/usr/bin/env node
// Builds the Meiji station master (the orchestrator's figure) from the generated source sheet:
//   1. cuts the six key poses of the top row (one common scale, bottom-centred on 80x72, transparent),
//   2. cleans stray pixels and the sparkle that leaked into a neighbour pose,
//   3. animates them with small motions only (a 1-px bob of everything above the belt),
//   4. writes avatars/meiji/orchestrator/<pose>.png, avatars/meiji/meiji_orchestrator_sheet.png + .json
//      (same format as Velín's robot sheets; tools/robot.mjs picks them up) and a preview of every sequence.
// Usage: node tools/avatars/build.mjs [path/to/generated-sheet.jpg]   (given: copied to avatars/meiji/source/)
// Needs ImageMagick (magick). The preview goes to .claude/tmp/meiji-preview.png.

import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const base = join(root, "avatars", "meiji");
const source = join(base, "source", "stationmaster-sheet.jpg");
const posesDir = join(base, "orchestrator");
const tmp = join(root, ".claude", "tmp");
const frames = join(tmp, "meiji-frames");
const magick = (...args) => execFileSync("magick", args, { encoding: "utf8" });

const CELL = [80, 72];
const COLS = 20;
const BELT = 52; // rows above this bob; the legs, the book on the floor and the hands stay put
// x ranges of the top row's six poses in the 1376x768 source (y 0-384)
const POSES = [
  ["idle", [0, 235]], ["think", [235, 480]], ["blocked", [480, 760]],
  ["done", [755, 925]], ["error", [900, 1165]], ["sleep", [1160, 1376]],
];
// Pixels the cut leaves outside the figure, found as separate connected components (the "done" sparkle that
// reaches into the "error" cell, a speck beside "blocked", a speck of red at the foot of "done").
const CLEAN = { blocked: [[63, 44, 5, 9]], done: [[50, 67, 8, 5]], error: [[13, 33, 8, 9]] };
// sequence: [pose, frames, bob period in frames (0 = no bob)]; the order is the order in the sheet
const SEQ = [["idle", 40, 20], ["think", 24, 24], ["blocked", 24, 6], ["done", 24, 24], ["error", 24, 12], ["sleep", 32, 32]];

try { magick("-version"); } catch { console.error("avatars/build.mjs: needs ImageMagick (magick)"); process.exit(1); }
if (process.argv[2]) { mkdirSync(dirname(source), { recursive: true }); copyFileSync(process.argv[2], source); }
if (!existsSync(source)) { console.error(`avatars/build.mjs: no source sheet (${source}); pass it as an argument`); process.exit(1); }

rmSync(frames, { recursive: true, force: true });
mkdirSync(frames, { recursive: true });
mkdirSync(posesDir, { recursive: true });

// 1 + 2: the key poses
for (const [name, [a, b]] of POSES) {
  const clear = (CLEAN[name] ?? []).flatMap(([x, y, w, h]) =>
    ["-region", `${w}x${h}+${x}+${y}`, "-channel", "A", "-evaluate", "set", "0", "+channel", "+region"]);
  magick(source, "-crop", `${b - a}x384+${a}+0`, "+repage", "-alpha", "set", "-fuzz", "8%", "-fill", "none",
    "-draw", "color 1,1 floodfill", "-draw", `color ${b - a - 2},1 floodfill`,
    "-draw", "color 1,382 floodfill", "-draw", `color ${b - a - 2},382 floodfill`,
    "-filter", "box", "-resize", "18.75%", "-background", "none", "-gravity", "south", "-extent", CELL.join("x"), "+repage",
    "-colors", "40", "-depth", "8", join(posesDir, `${name}.png`));
  // cleared in a second call: the -gravity above would move a region
  if (clear.length) magick(join(posesDir, `${name}.png`), ...clear, join(posesDir, `${name}.png`));
}

// 3: frame 0 = the pose, frame 1 = everything above the belt one pixel lower
const frameOf = (name, bob) => {
  const pose = join(posesDir, `${name}.png`);
  if (!bob) return pose;
  const out = join(frames, `${name}-bob.png`);
  if (!existsSync(out)) {
    magick("-size", CELL.join("x"), "xc:none",
      "(", pose, "-crop", `${CELL[0]}x${CELL[1] - BELT}+0+${BELT}`, "+repage", ")", "-geometry", `+0+${BELT}`, "-composite",
      "(", pose, "-crop", `${CELL[0]}x${BELT}+0+0`, "+repage", ")", "-geometry", "+0+1", "-composite", out);
  }
  return out;
};
const list = [];
const seq = {};
for (const [name, n, period] of SEQ) {
  seq[name] = [list.length, n, "loop"];
  for (let f = 0; f < n; f++) list.push(frameOf(name, period ? Math.floor(f / (period / 2)) % 2 : 0));
}
const rows = Math.ceil(list.length / COLS);
const blank = join(frames, "blank.png");
magick("-size", CELL.join("x"), "xc:none", blank);
const rowFiles = [];
for (let r = 0; r < rows; r++) {
  const cells = Array.from({ length: COLS }, (_, c) => list[r * COLS + c] ?? blank);
  const file = join(frames, `row${r}.png`);
  magick(...cells, "+append", "+repage", file);
  rowFiles.push(file);
}
magick(...rowFiles, "-append", "+repage", "-depth", "8", join(base, "meiji_orchestrator_sheet.png"));
writeFileSync(join(base, "meiji_orchestrator_sheet.json"), `${JSON.stringify({ cell: CELL, cols: COLS, fps: 10, seq })}\n`);

// 4: the preview: one row per sequence, a frame every half bob period, x4 on a light ground
const previewRows = [];
for (const [name, n, period] of SEQ) {
  const step = Math.max(1, period / 2);
  const picks = [];
  for (let f = 0; f < n; f += step) picks.push(list[seq[name][0] + f]);
  const file = join(frames, `prev-${name}.png`);
  magick(...picks, "+append", "+repage", file);
  previewRows.push(file);
}
magick(...previewRows, "-background", "none", "-gravity", "west", "-append", "+repage", "-background", "#fdf6e3", "-flatten",
  "-filter", "point", "-resize", "400%", join(tmp, "meiji-preview.png"));
rmSync(frames, { recursive: true, force: true });
console.log(`meiji: ${POSES.length} poses, ${list.length} frames in ${rows} rows -> ${join(base, "meiji_orchestrator_sheet.png")}`);
