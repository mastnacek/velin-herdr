// Colour arithmetic for the tools (themes.mjs, contrast.mjs, palette.mjs): hex <-> RGB, mixing, WCAG
// contrast and HLS (as Python's colorsys, so the themes come out the same as before the port).

/** Python's round(): halves go to the even neighbour */
export function round(v) {
  const f = Math.floor(v);
  const d = v - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}

export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export const hexc = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, round(v))).toString(16).padStart(2, "0")).join("");

/** a toward b by t, as Velín's Palette.mix */
export function mix(a, b, t) {
  const x = rgb(a), y = rgb(b);
  return hexc(x.map((v, i) => v + (y[i] - v) * t));
}

/** plain (not linearised) luminance, to find the darkest colour */
export function lum(h) {
  const [r, g, b] = rgb(h).map((v) => v / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function lin(v) {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** relative luminance (WCAG) */
export function relLum(h) {
  const [r, g, b] = rgb(h);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast ratio (Palette.contrast) */
export function wcag(a, b) {
  const x = relLum(a), y = relLum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// Python float % 1: fmod, then a negative rest moves up by one
const mod1 = (a) => { const r = a % 1; return r < 0 ? r + 1 : r; };

// colorsys.rgb_to_hls / hls_to_rgb, all values 0..1
export function rgbToHls(r, g, b) {
  const maxc = Math.max(r, g, b), minc = Math.min(r, g, b);
  const sumc = maxc + minc, rangec = maxc - minc;
  const l = sumc / 2;
  if (minc === maxc) return [0, l, 0];
  const s = l <= 0.5 ? rangec / sumc : rangec / (2 - maxc - minc);
  const rc = (maxc - r) / rangec, gc = (maxc - g) / rangec, bc = (maxc - b) / rangec;
  let h;
  if (r === maxc) h = bc - gc;
  else if (g === maxc) h = 2 + rc - bc;
  else h = 4 + gc - rc;
  h = mod1(h / 6);
  return [h, l, s];
}

function v(m1, m2, hue) {
  hue = mod1(hue);
  if (hue < 1 / 6) return m1 + (m2 - m1) * hue * 6;
  if (hue < 0.5) return m2;
  if (hue < 2 / 3) return m1 + (m2 - m1) * (2 / 3 - hue) * 6;
  return m1;
}

export function hlsToRgb(h, l, s) {
  if (s === 0) return [l, l, l];
  const m2 = l <= 0.5 ? l * (1 + s) : l + s - l * s;
  const m1 = 2 * l - m2;
  return [v(m1, m2, h + 1 / 3), v(m1, m2, h), v(m1, m2, h - 1 / 3)];
}

/** hue in degrees */
export function hue(h) {
  const [r, g, b] = rgb(h).map((x) => x / 255);
  return rgbToHls(r, g, b)[0] * 360;
}

/** the same hue at another lightness (and saturation): a dim colour of a picture made readable */
export function lifted(h, lightness, saturation) {
  const [r, g, b] = rgb(h).map((x) => x / 255);
  const [hh, , ss] = rgbToHls(r, g, b);
  return hexc(hlsToRgb(hh, lightness, saturation ?? ss).map((x) => x * 255));
}
