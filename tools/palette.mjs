#!/usr/bin/env node
// Accent colours of a picture by hue: raw RGB on stdin (from magick ... rgb:-).
// Usage: magick picture.jpg -resize 768x384 -depth 8 rgb:- | node tools/palette.mjs
// Only saturated, visible pixels count; each hue family reports its share and a few
// lightness levels (median colour of the dark, mid and bright third).

import { readFileSync } from "node:fs";
import { rgbToHls } from "./colour.mjs";

const data = readFileSync(0);
const px = [];
for (let i = 0; i + 2 < data.length; i += 3) px.push([data[i], data[i + 1], data[i + 2]]);

const FAMILIES = [["red", 345, 15], ["rose/pink", 300, 345], ["orange", 15, 40], ["gold/yellow", 40, 70],
  ["olive/lime", 70, 100], ["green", 100, 150], ["jade/teal", 150, 185], ["cyan", 185, 200],
  ["blue", 200, 260], ["violet", 260, 300]];
const fam = (h) => FAMILIES.find(([, a, b]) => (a < b ? a <= h && h < b : h >= a || h < b))?.[0];

const groups = {}, dark = [];
for (const [r, g, b] of px) {
  const [h, l, s] = rgbToHls(r / 255, g / 255, b / 255);
  if (l < 0.10) { dark.push([r, g, b]); continue; }
  if (s < 0.30) continue;
  (groups[fam(h * 360)] ??= []).push([l, [r, g, b]]);
}
const total = px.length;
const hexc = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
const sum = (c) => c[0] + c[1] + c[2];
const med = (cs) => { const s = [...cs].sort((a, b) => sum(a) - sum(b)); return s[Math.floor(s.length / 2)]; };
const pct = (n, d = 1) => `${((100 * n) / total).toFixed(d)}%`.padStart(6);

if (dark.length) console.log(`near-black ${pct(dark.length)}  median ${hexc(med(dark))}`);
for (const [name] of FAMILIES) {
  const g = groups[name];
  if (!g?.length) continue;
  // by lightness, then colour (as Python sorts the tuples)
  g.sort((a, b) => a[0] - b[0] || a[1][0] - b[1][0] || a[1][1] - b[1][1] || a[1][2] - b[1][2]);
  const n = g.length;
  const third = (a, b) => { const s = g.slice(a, b); return (s.length ? s : g).map(([, c]) => c); };
  const top = g.slice(Math.floor(n * 0.95)); // the brightest 5 % = how it glows
  console.log(`${name.padEnd(12)} ${pct(n, 2)}  dark ${hexc(med(third(0, Math.floor(n / 3))))}`
    + `  mid ${hexc(med(third(Math.floor(n / 3), Math.floor((2 * n) / 3))))}`
    + `  bright ${hexc(med(third(Math.floor((2 * n) / 3), n)))}  glow ${hexc(med((top.length ? top : g).map(([, c]) => c)))}`);
}
