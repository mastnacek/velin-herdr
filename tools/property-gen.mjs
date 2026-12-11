// A small seeded generator for property tests: mulberry32 PRNG, seed from PROPERTY_SEED (default fixed).

export const SEED = Number(process.env.PROPERTY_SEED ?? 20261211) >>> 0;

/** mulberry32: a deterministic PRNG returning floats in [0, 1) */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** generator helpers over one PRNG */
export function gen(seed = SEED) {
  const rnd = mulberry32(seed);
  const g = {
    rnd,
    int: (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1)),
    pick: (xs) => xs[Math.floor(rnd() * xs.length)],
    bool: (p = 0.5) => rnd() < p,
    /** a string of 0..max pieces, each from a pool of awkward fragments or a random code point */
    text(max = 12) {
      const pool = [
        " ", "  ", "\n", "\r\n", "\t", "`", "```", "[", "]", "(", ")", "SPAI-1", "SPAI-22", "AB-3", "spai-id:", "https://x.cz/a?b=1",
        "---", "--flag", "/", "\\", ":", "!", "@2026-12-11", ":tag:", "é", "č", "ř", "😀", "\u0000", "\u200b", "a", "word", "~/x",
      ];
      let s = "";
      for (let i = g.int(0, max); i > 0; i--) {
        s += g.bool(0.7) ? g.pick(pool) : String.fromCodePoint(g.int(0, 0x2ff) + (g.bool(0.1) ? 0x1f300 : 0));
      }
      return s;
    },
    /** a Windows, POSIX or odd path with random trailing separators */
    path() {
      const seps = ["/", "\\", "//", "\\\\"];
      const parts = Array.from({ length: g.int(0, 6) }, () => g.pick(["a", "b c", "velin-herdr", "é", "D:", "x.y", ""]));
      const head = g.pick(["", "/", "D:\\", "C:/", "~/", "\\\\srv\\", "rel/"]);
      let p = head;
      for (const part of parts) p += part + g.pick(seps);
      return g.bool(0.5) ? p.replace(/[\\/]+$/, "") : p;
    },
  };
  return g;
}

/** runs `check(g, i)` `cases` times; a failure is rethrown with the seed, the case index and the input from `show()` */
export function property(name, cases, body, seed = SEED) {
  const g = gen(seed);
  for (let i = 0; i < cases; i++) {
    let shown = "";
    try {
      body(g, (v) => { shown = JSON.stringify(v); });
    } catch (e) {
      console.error(`property "${name}" failed: PROPERTY_SEED=${seed}, case ${i}, input ${shown}`); // the stack keeps the old message
      throw e;
    }
  }
}
