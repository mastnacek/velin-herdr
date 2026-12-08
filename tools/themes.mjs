#!/usr/bin/env node
// Writes themes/velin-<name>.json for Herdr from Velín's palettes.
// The palettes are copied from Velín's cz.velin.shared.core.Palette (same order of colours).
// Run: node tools/themes.mjs

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { mix, lum, hue, lifted, wcag } from "./colour.mjs";

// bg, panel, userBg, bar, fg, fg2, accent, edit, read, search, run, other, ok, err, warn, approvalBg, onFill
const PALETTES = {
  classic: [false, ["#ffffff", "#f4f6fa", "#e8f0fc", "#ffffff", "#1e1e1e", "#4a5260", "#195fcd", "#b4460a", "#195fcd",
    "#00736b", "#6a3fb0", "#a8236a", "#197d37", "#be1e1e", "#b35c00", "#fff1de", "#ffffff"]],
  day: [false, ["#fdf6e3", "#eee8d5", "#e6dfc8", "#f5eedb", "#073642", "#4f5f66", "#1e70ad", "#a8400f", "#1e6fae",
    "#1d7a72", "#5a5fb0", "#b0286c", "#5f7000", "#c0281f", "#8f6c00", "#f6e7c1", "#fdf6e3"]],
  dawn: [true, ["#32302f", "#3a3837", "#45403d", "#2b2928", "#ddc7a1", "#c3ad8c", "#d8a657", "#e78a4e", "#7daea3",
    "#89b482", "#d3869b", "#e0b05f", "#a9b665", "#f2857e", "#d8a657", "#4a3a2a", "#282828"]],
  dusk: [true, ["#24273a", "#1e2030", "#363a4f", "#1e2030", "#cad3f5", "#a5adcb", "#8aadf4", "#f5a97f", "#8aadf4",
    "#8bd5ca", "#c6a0f6", "#f5bde6", "#a6da95", "#ed8796", "#eed49f", "#3a3348", "#1e2030"]],
  night: [true, ["#1a221e", "#1f2a24", "#27372f", "#16201b", "#d4c8a0", "#acd4cf", "#2dd5b7", "#e5c736", "#8cd3cb",
    "#63b07a", "#d2689c", "#d7c995", "#9eebb3", "#ff5345", "#e5c736", "#2b2a1a", "#1a221e"]],
};
const KEYS = ["bg", "panel", "userBg", "bar", "fg", "fg2", "accent", "edit", "read", "search", "run", "other",
  "ok", "err", "warn", "approvalBg", "onFill"];

// Colours of the theme's own picture, where Velín's palette has none (picked by tools/palette.mjs):
// night = Osaka Jade (omarchy-osaka-jade-theme, backgrounds/osaka-jade-bg-2.jpg): jade leaves, the
// raspberry azaleas (hue ~350°, dim in the picture, lifted here) and the gold of the lamp.
// The second accent ("spark": spinners and action buttons): night = the raspberry of the azaleas,
// the others the pink / magenta of their own palette.
const SPARK = { night: lifted("#712734", 0.62, 0.72), dawn: "#d3869b", dusk: "#f5bde6", day: "#b0286c", classic: "#a8236a" };

const EXTRA = {
  night: { bright_red: lifted("#712734", 0.66, 0.72), bright_magenta: lifted("#712734", 0.74, 0.62), bright_yellow: "#e8e770" },
};

// Velín's RoleLook: role -> [light theme, dark theme] base colour.
const ROLES = {
  orchestrator: ["#6d3fc0", "#b79bff"], coder: ["#1d5fc4", "#6ea8ff"], tester: ["#9a5a00", "#f0b429"],
  kolega: ["#0b7a70", "#3fd0c0"], reviewer: ["#b3261e", "#ff8f82"], fable: ["#b0238a", "#f26bd0"],
  advisor: ["#b0238a", "#f26bd0"], maintainer: ["#2e7d32", "#6fcf7a"], other: ["#5a6068", "#a0a6b0"],
};

/** RoleLook.color: moved towards white / black until it reads 4.5:1 on bar, bg, panel, its own row tint and onFill */
function roleColour(p, dark, base) {
  const worst = (c) => Math.min(...[p.bar, p.bg, p.panel, mix(p.bar, c, 0.18), p.onFill].map((bg) => wcag(c, bg)));
  let c = base;
  for (let i = 0; i < 40; i++) {
    if (worst(c) >= 4.5) break;
    c = mix(c, dark ? "#ffffff" : "#000000", 0.08);
  }
  return c;
}

/** Palette.shiftUntil: towards white (dark theme) or black (light) until c reads `need` on every ground */
function readable(c, dark, grounds, need = 4.5) {
  for (let i = 0; i < 40; i++) {
    if (Math.min(...grounds.map((g) => wcag(c, g))) >= need) break;
    c = mix(c, dark ? "#ffffff" : "#000000", 0.08);
  }
  return c;
}

/**
 * Herdr's theme from a Velín palette. Velín's roles (Palette) stay whole:
 * - ANSI (the terminal, so Claude Code too): red = err, green = ok, yellow = warn, blue = read,
 *   magenta = run (commands), cyan = the accent when it is cyan, else search; white = fg2;
 * - Herdr's names: working = accent, blocked (waits for you) = warn, done = ok, unknown = other
 *   (Velín: SessionList / HeaderModel);
 * - velin_<role> for the mods: edit, read, search, run, other, ok, err, warn, accent, and
 *   velin_<role>_bg, the tinted line background (Palette: bg mixed 16 % dark, 12 % light).
 */
function theme(name, dark, colours) {
  const p = Object.fromEntries(KEYS.map((k, i) => [k, colours[i]]));
  const x = EXTRA[name] ?? {};
  // Velín tunes its colours on the window (bg); the mods also draw them on the panel, the bar and the
  // selected row, so each state, tool kind and the accent is moved (as Velín moves role colours) until
  // it reads 4.5:1 on all of them, its own tool-line tint and, for fills, under the text on fill.
  const grounds = [p.bg, p.panel, p.bar, p.userBg];
  const tint = dark ? 0.16 : 0.12;
  for (const k of ["accent", "ok", "err", "warn", "edit", "read", "search", "run", "other"]) {
    let c = p[k];
    for (let i = 0; i < 3; i++) c = readable(c, dark, [...grounds, mix(p.bg, c, tint), p.onFill]); // the line tint follows the colour
    p[k] = c;
  }
  const darkest = [p.bg, p.panel, p.bar].reduce((a, b) => (lum(b) < lum(a) ? b : a));
  const chrome = mix(darkest, "#000000", dark ? 0.4 : 0.14); // Velín: the window behind the cards
  const border = mix(p.bg, p.fg, dark ? 0.25 : 0.32);
  const dim = readable(mix(p.fg2, p.bg, 0.35), dark, [p.bg, p.panel, p.bar, p.userBg], 3);
  const cyan = hue(p.accent) >= 150 && hue(p.accent) < 200 ? p.accent : p.search;
  const normal = [dark ? mix(p.bg, p.fg, 0.15) : p.fg, p.err, p.ok, p.warn, p.read, p.run, cyan, p.fg2];
  const toward = dark ? "#ffffff" : "#000000";
  const bright = normal.map((c) => mix(c, toward, dark ? 0.22 : 0.15));
  bright[0] = readable(mix(p.bg, p.fg, 0.4), dark, [p.bg], 3); // programs print dim text in it: 3:1 on the terminal
  bright[7] = p.fg;
  ["", "bright_red", "bright_green", "bright_yellow", "bright_blue", "bright_magenta", "bright_cyan"].forEach((key, i) => {
    if (key in x) bright[i] = x[key];
  });
  // The terminal's selection: the accent mixed into the background, as strong as it can be while the
  // text on it still reads 4.5:1, and at least 1.6:1 against the background so a selection is seen.
  let selection = p.userBg;
  for (let n = 50; n > 9; n -= 2) {
    const cand = mix(p.bg, p.accent, n / 100);
    if (wcag(p.fg, cand) >= 4.5 && wcag(cand, p.bg) >= 1.6) { selection = cand; break; }
  }
  const roles = {};
  for (const k of ["accent", "edit", "read", "search", "run", "other", "ok", "err", "warn"]) roles[`velin_${k}`] = p[k];
  for (const k of ["edit", "read", "search", "run", "other"]) roles[`velin_${k}_bg`] = mix(p.bg, p[k], tint);
  roles.velin_approval_bg = p.approvalBg;
  let spark = SPARK[name];
  for (let i = 0; i < 3; i++) spark = readable(spark, dark, [...grounds, mix(p.bg, spark, tint), p.onFill]); // text on every surface and under the text on fill
  roles.velin_spark = spark;
  roles.velin_spark_bg = mix(p.bg, spark, tint);
  for (const [role, [light, darkBase]] of Object.entries(ROLES)) { // RoleLook: the stripe, the badge, the role word
    roles[`velin_role_${role}`] = readable(roleColour(p, dark, dark ? darkBase : light), dark, grounds);
  }
  return {
    background: p.bg,
    foreground: p.fg,
    selection,
    cursor: p.accent,
    ansi: [...normal, ...bright],
    colors: {
      canvas: chrome,
      chrome: p.bar,
      surface: p.panel,
      popover: p.panel,
      raised: p.userBg,
      hover: mix(p.bg, p.fg, 0.08),
      selected: p.userBg,
      border,
      input: mix(p.bg, p.fg, 0.45),
      muted: p.fg2,
      dim,
      accent: p.accent,
      accent_foreground: p.onFill,
      solid: p.accent,
      solid_foreground: p.onFill,
      working: p.accent,
      blocked: p.warn,
      done: p.ok,
      idle: dim,
      unknown: p.other,
      ...roles,
    },
  };
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "themes");
mkdirSync(out, { recursive: true });
for (const [name, [dark, colours]] of Object.entries(PALETTES)) {
  const path = join(out, `velin-${name}.json`);
  writeFileSync(path, JSON.stringify(theme(name, dark, colours), null, 2) + "\n");
  console.log(relative(root, path));
}
