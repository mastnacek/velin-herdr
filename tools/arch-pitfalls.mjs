// Detectors of Herdr pitfalls (AGENTS.md "Záludnosti Herdru"), used by arch.test.mjs as rules R8-R11.
// All work on text with comments stripped (strip() of arch.test.mjs); `closing` is its bracket matcher.
// shortcut: text-based like R7, no parser; each detector lists what it misses.

// The same text with the inside of every string blanked (newlines kept), so a call named in a string is not a call.
function blankStrings(code) {
  let out = "";
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (c !== '"' && c !== "'" && c !== "`") {
      out += c;
      continue;
    }
    let j = i + 1;
    while (j < code.length && code[j] !== c) j += code[j] === "\\" ? 2 : 1;
    out += c + code.slice(i + 1, j).replace(/[^\n]/g, " ") + (j < code.length ? c : "");
    i = j;
  }
  return out;
}

// Methods of a class: two-space indent `name(params) {`. Misses classes indented otherwise and object-literal methods.
function methods(code, closing) {
  const re = /^ {2}(?:async\s+)?(?!(?:for|if|while|switch|catch)\b)(\w+)\s*\([^)]*\)\s*\{/gm;
  return [...code.matchAll(re)].map((m) => {
    const open = m.index + m[0].length - 1;
    return { name: m[1], open, end: closing(code, open) };
  });
}

// Returns [{ index, rule, what }] for one file. `inMod`: file is under mods/ or shared/ (R8, R11 apply only there).
export function pitfalls(source, closing, inMod) {
  const code = blankStrings(source);
  const found = [];
  const add = (index, rule, what) => found.push({ index, rule, what });
  if (inMod) {
    // R8: Herdr builds an input/editor state only in init. Misses a helper that init calls and a state made in a constructor.
    const ms = methods(code, closing);
    for (const s of code.matchAll(/\b(InputState|EditorState)\.new\(/g)) {
      const own = ms.find((m) => s.index > m.open && s.index < m.end);
      if (own?.name !== "init") add(s.index, "R8", `${s[1]}.new outside init`);
    }
    // R11: popups go through popup() of shared/centre.js. Misses a spec built elsewhere and passed by name.
    for (const s of code.matchAll(/\bopenOverlay\s*\(/g)) {
      const open = s.index + s[0].length - 1;
      if (/\bkind\s*:\s*["']popup["']/.test(source.slice(open, closing(code, open)))) add(s.index, "R11", 'openOverlay with kind: "popup"');
    }
  }
  // R9: Herdr never returns from readTextFile(path, undefined). Misses an argument that is a variable holding undefined.
  for (const s of code.matchAll(/\breadTextFile\s*\(/g)) {
    const at = s.index + s[0].length;
    const comma = closing(code, at, true);
    if (code[comma] === "," && code.slice(comma + 1, closing(code, comma + 1, true)).trim() === "undefined") {
      add(s.index, "R9", "readTextFile with undefined as second argument");
    }
  }
  // R10: child(null) crashes Herdr. Misses a variable that is null; use .children([...].filter(Boolean)) or .when().
  for (const s of code.matchAll(/\.child\(\s*(?:null|undefined)\s*\)/g)) add(s.index, "R10", `${s[0]} crashes Herdr`);
  return found;
}
