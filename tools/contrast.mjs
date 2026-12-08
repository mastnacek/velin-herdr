#!/usr/bin/env node
// Checks the colour pairs the mods draw against each other, in every themes/velin-*.json (WCAG ratio).
// Text needs 4.5:1, dimmed text and small marks 3:1. Prints the pairs below their minimum.
// Run: node tools/contrast.mjs [-v]

import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { wcag, lum } from "./colour.mjs";

const KINDS = ["edit", "read", "search", "run", "other"];
const ROLES = ["orchestrator", "coder", "tester", "kolega", "reviewer", "fable", "maintainer", "other"];

/** [what, foreground, background, minimum] */
function pairs(c) {
  return [
    ["text on panel", c.foreground, c.surface, 4.5],
    ["terminal text on selection", c.foreground, c.selection, 4.5],
    ["selection against terminal", c.selection, c.background, 1.6],
    ["muted on panel", c.muted, c.surface, 4.5],
    ["muted on chrome", c.muted, c.chrome, 4.5],
    ["dim on panel", c.dim, c.surface, 3],
    ["dim on chrome", c.dim, c.chrome, 3],
    ["text on selected row", c.foreground, c.selected, 4.5],
    ["muted on selected row", c.muted, c.selected, 4.5],
    ["button text on accent", c.accent_foreground, c.accent, 4.5],
    ["git chip, ! badge (on warn)", c.accent_foreground, c.velin_warn, 4.5],
    ["git chip clean (on ok)", c.accent_foreground, c.velin_ok, 4.5],
    ["confirm button (on err)", c.accent_foreground, c.velin_err, 4.5],
    ["accent text on panel", c.accent, c.surface, 4.5],
    ["accent text on chrome", c.accent, c.chrome, 4.5],
    ["ok text on panel", c.velin_ok, c.surface, 4.5],
    ["warn text on panel", c.velin_warn, c.surface, 4.5],
    ["err text on panel", c.velin_err, c.surface, 4.5],
    ["warn text on selected row", c.velin_warn, c.selected, 4.5],
    ["ok text on selected row", c.velin_ok, c.selected, 4.5],
    ["accent text on selected row", c.accent, c.selected, 4.5],
    ["accent dot on chrome", c.accent, c.chrome, 3],
    ["bar track (border) on panel", c.border, c.surface, 1.3],
    ["spark on chrome", c.velin_spark, c.chrome, 4.5],
    ["spark on panel", c.velin_spark, c.surface, 4.5],
    ["spark on selected row", c.velin_spark, c.selected, 4.5],
    ["Zastavit text (on spark)", c.accent_foreground, c.velin_spark, 4.5],
    ...KINDS.map((k) => [`tool label ${k}`, c[`velin_${k}`], c[`velin_${k}_bg`], 4.5]),
    ...ROLES.flatMap((r) => [
      [`role ${r} on chrome`, c[`velin_role_${r}`], c.chrome, 4.5],
      [`role ${r} on selected row`, c[`velin_role_${r}`], c.selected, 4.5],
    ]),
    // Programs print text in the ANSI colours on the terminal background. ANSI 8 is their dim text (3:1).
    // ANSI 0 is skipped in dark themes only: there it is a background twin (bg mixed 15 % to fg), not text.
    ...c.ansi.map((a, i) => [`terminal ANSI ${i}`, a, c.background, i === 8 ? 3 : 4.5])
      .filter((_, i) => !(i === 0 && lum(c.background) < 0.5)),
  ];
}

const verbose = process.argv.includes("-v");
const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "themes");
let bad = 0;
for (const f of readdirSync(dir).filter((n) => /^velin-.*\.json$/.test(n)).sort()) {
  const t = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const c = { ...t.colors, foreground: t.foreground, background: t.background, selection: t.selection, ansi: t.ansi };
  const stem = f.replace(/\.json$/, "").padEnd(14);
  for (const [what, fg, bg, need] of pairs(c)) {
    const r = wcag(fg, bg);
    if (r < need) {
      bad++;
      console.log(`${stem} FAIL ${r.toFixed(2).padStart(5)} < ${need}  ${what} (${fg} on ${bg})`);
    } else if (verbose) {
      console.log(`${stem} ok   ${r.toFixed(2).padStart(5)}  ${what}`);
    }
  }
}
console.log(`${bad} pairs below their minimum`);
process.exit(bad ? 1 : 0);
