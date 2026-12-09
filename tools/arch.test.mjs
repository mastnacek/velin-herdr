// Velín's code rules (VSA, length, width, theme colours): node tools/arch.test.mjs [root]
// Port of Velín's ArchitectureTest. Excuses live in tools/arch-exceptions.txt ('<path> <rule>=<n>  # reason').
// With a root argument (a fixture folder) exceptions apply only when a file is given as the third argument.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_LINES = 400;
const MAX_WIDTH = 140;
const HERDR_MODULES = ["herdr", "gpui-kit", "gpui-base"];
const BASE_ONLY = ["h_flex", "v_flex", "TextView", "Input", "InputState", "Editor", "EditorState"];
const SCAN = ["mods", "shared", "agent", "tools"];

// Blank out comments, keep strings and newlines (so line numbers stay).
// shortcut: regex literals are not stripped, a quote inside one can hide code from R3-R6; parse them when a false result shows up
export function strip(src) {
  let out = "";
  for (let i = 0; i < src.length; ) {
    const c = src[i], n = src[i + 1];
    if (c === "/" && n === "/") {
      while (i < src.length && src[i] !== "\n") i++;
    } else if (c === "/" && n === "*") {
      const end = src.indexOf("*/", i + 2);
      const stop = end < 0 ? src.length : end + 2;
      out += src.slice(i, stop).replace(/[^\n]/g, " ");
      i = stop;
    } else if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && (c === "`" || src[j] !== "\n")) j += src[j] === "\\" ? 2 : 1;
      out += src.slice(i, j + 1);
      i = j + 1;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

function walk(dir, out) {
  if (!existsSync(dir)) return;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "node_modules" && e.name !== "bundled") walk(p, out);
    } else if (/\.m?js$/.test(e.name)) out.push(p);
  }
}

const lineOf = (text, index) => text.slice(0, index).split("\n").length;

// Every import: { spec, names, line }. Static `from`, bare `import "x"` and dynamic import("x").
function imports(code) {
  const found = [];
  for (const m of code.matchAll(/\bimport\s*(?:([^"'`;]*?)\s*from\s*)?["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) {
    const names = [...(m[1]?.match(/\{([^}]*)\}/)?.[1] ?? "").split(",")]
      .map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean);
    found.push({ spec: m[2] ?? m[3], names, line: lineOf(code, m.index) });
  }
  return found;
}

export function check(root) {
  const files = [];
  for (const d of SCAN) walk(join(root, d), files);
  const bad = [];
  // n: how much the violation weighs against an excuse (R1: the line count, otherwise 1)
  const add = (path, line, rule, what) => bad.push({ path, line, rule, what, n: rule === "R1" ? line : 1 });
  for (const file of files) {
    const path = relative(root, file).split(sep).join("/");
    const text = readFileSync(file, "utf8");
    const lines = text.split("\n");
    if (lines.at(-1) === "") lines.pop(); // the empty element after the final newline is not a line
    if (lines.length > MAX_LINES) add(path, lines.length, "R1", `${lines.length} lines, max ${MAX_LINES}`);
    lines.forEach((l, i) => {
      const w = l.replace(/\r$/, "").length;
      if (w > MAX_WIDTH) add(path, i + 1, "R2", `${w} characters, max ${MAX_WIDTH}`);
    });
    const code = strip(text);
    const parts = path.split("/");
    const slice = parts[0] === "mods" && parts[2] === "features" && parts.length > 4 ? parts.slice(0, 4).join("/") : null;
    const inModel = parts[0] === "mods" && (parts[2] === "model" || (parts[2] === "features" && parts[4] === "model"));
    for (const imp of imports(code)) {
      if (slice && imp.spec.startsWith(".")) {
        const target = relative(root, resolve(dirname(file), imp.spec)).split(sep).join("/");
        if (/^mods\/[^/]+\/features\/[^/]+(\/|$)/.test(target) && !(target + "/").startsWith(slice + "/")) {
          add(path, imp.line, "R3", `imports another slice: ${imp.spec}`);
        }
      }
      if (inModel && HERDR_MODULES.includes(imp.spec)) add(path, imp.line, "R4", `model imports ${imp.spec}`);
      if (imp.spec === "gpui-kit") {
        for (const n of imp.names.filter((x) => BASE_ONLY.includes(x))) add(path, imp.line, "R6", `${n} must come from gpui-base`);
      }
    }
    if (parts[0] === "mods" || parts[0] === "shared") {
      code.split("\n").forEach((l, i) => {
        for (const m of l.matchAll(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_])/g)) {
          add(path, i + 1, "R5", `hex colour ${m[0]}, take it from theme()`);
        }
      });
    }
  }
  return bad;
}

export function readExceptions(file) {
  return parseExceptions(readFileSync(file, "utf8"), file);
}

export function parseExceptions(text, file = "exceptions") {
  const out = [];
  for (const [i, raw] of text.split("\n").entries()) {
    const l = raw.replace(/#.*/, "").trim();
    if (!l) continue;
    const [path, rule, ...rest] = l.split(/\s+/);
    const m = /^(R[1-6])=(\d+)$/.exec(rule ?? "");
    if (!path || !m || rest.length) throw new Error(`${file}:${i + 1}: expected '<path> <rule>=<n>  # reason'`);
    out.push({ path, rule: m[1], n: Number(m[2]), line: i + 1 });
  }
  return out;
}

// Violations of "excuses only go down": a number above the base one, or a path+rule pair the base does not have.
export function ratchet(baseText, currentText) {
  const base = new Map(parseExceptions(baseText, "base").map((e) => [`${e.path} ${e.rule}`, e.n]));
  const out = [];
  for (const e of parseExceptions(currentText, "current")) {
    const was = base.get(`${e.path} ${e.rule}`);
    if (was === undefined) out.push(`${e.path} ${e.rule}: new -> ${e.n}`);
    else if (e.n > was) out.push(`${e.path} ${e.rule}: ${was} -> ${e.n}`);
  }
  return out;
}

// The exceptions file at the merge base with main, read in the git checkout of root; null when git, main or the file is missing.
function baseExceptions(root, exceptionsFile) {
  const git = (...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  try {
    const top = git("rev-parse", "--show-toplevel").trim();
    const rel = relative(top, resolve(exceptionsFile)).split(sep).join("/");
    return git("show", `${git("merge-base", "HEAD", "main").trim()}:${rel}`);
  } catch {
    return null;
  }
}

// Returns the report lines that fail the test. An excuse pins the extent: more violations than n is new debt,
// fewer means the excuse must be lowered (ratchet), none means it is stale.
export function run(root, exceptionsFile) {
  const bad = check(root);
  const excuses = exceptionsFile ? readExceptions(exceptionsFile) : [];
  const key = (x) => `${x.path} ${x.rule}`;
  const actual = new Map();
  for (const v of bad) actual.set(key(v), (actual.get(key(v)) ?? 0) + v.n);
  const byKey = new Map(excuses.map((e) => [key(e), e]));
  const fail = bad.filter((v) => !byKey.has(key(v))).map((v) => `${v.path}:${v.line}: ${v.rule}: ${v.what}`);
  for (const e of excuses) {
    const a = actual.get(key(e)) ?? 0;
    const at = `${exceptionsFile}:${e.line}: ${e.path} ${e.rule}`;
    if (a === 0) fail.push(`${at}: stale, excuses nothing, delete it`);
    else if (a > e.n) fail.push(`${at}: new debt, ${a} found, ${e.n} excused (+${a - e.n}); fix the new ones`);
    else if (a < e.n) fail.push(`${at}: ratchet, ${a} found, ${e.n} excused; lower it to ${a}`);
  }
  return fail;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const root = process.argv[2] ? resolve(process.argv[2]) : repo;
  const exceptionsFile = process.argv[2] ? process.argv[3] : join(repo, "tools", "arch-exceptions.txt");
  const fail = run(root, exceptionsFile);
  const base = exceptionsFile && existsSync(exceptionsFile) ? baseExceptions(root, exceptionsFile) : null;
  if (base === null) console.log("arch: ratchet skipped (no git, main or base exceptions file)");
  else fail.push(...ratchet(base, readFileSync(exceptionsFile, "utf8")).map((v) => `ratchet: ${v}`));
  if (fail.length) {
    console.error(fail.join("\n"));
    console.error(`arch: ${fail.length} problem(s)`);
    process.exit(1);
  }
  console.log("arch: ok");
}
