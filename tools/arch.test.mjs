// Velín's code rules (VSA, length, width, theme colours): node tools/arch.test.mjs [root]
// Port of Velín's ArchitectureTest. Excuses live in tools/arch-exceptions.txt ('<path> <rule>  # reason').
// With a root argument (a fixture folder) the exceptions are not applied.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_LINES = 400;
const MAX_WIDTH = 140;
const HERDR_MODULES = ["herdr", "gpui-kit", "gpui-base"];
const BASE_ONLY = ["h_flex", "v_flex", "TextView", "Input", "InputState", "Editor", "EditorState"];
const SCAN = ["mods", "shared", "agent", "tools"];

// Blank out comments, keep strings and newlines (so line numbers stay). Regex literals are not understood.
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
  const add = (path, line, rule, what) => bad.push({ path, line, rule, what });
  for (const file of files) {
    const path = relative(root, file).split(sep).join("/");
    const text = readFileSync(file, "utf8");
    const lines = text.split("\n");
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
  const out = [];
  for (const [i, raw] of readFileSync(file, "utf8").split("\n").entries()) {
    const l = raw.replace(/#.*/, "").trim();
    if (!l) continue;
    const [path, rule, ...rest] = l.split(/\s+/);
    if (!path || !/^R[1-6]$/.test(rule ?? "") || rest.length) throw new Error(`${file}:${i + 1}: expected '<path> <rule>  # reason'`);
    out.push({ path, rule, line: i + 1 });
  }
  return out;
}

// Returns the report lines that fail the test: unexcused violations and stale excuses.
export function run(root, exceptionsFile) {
  const bad = check(root);
  const excuses = exceptionsFile ? readExceptions(exceptionsFile) : [];
  const key = (x) => `${x.path} ${x.rule}`;
  const excused = new Set(excuses.map(key));
  const fail = bad.filter((v) => !excused.has(key(v))).map((v) => `${v.path}:${v.line}: ${v.rule}: ${v.what}`);
  const seen = new Set(bad.map(key));
  for (const e of excuses.filter((x) => !seen.has(key(x)))) {
    fail.push(`${exceptionsFile}:${e.line}: stale: '${e.path} ${e.rule}' excuses nothing, delete it`);
  }
  return fail;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const root = process.argv[2] ? resolve(process.argv[2]) : repo;
  const fail = run(root, process.argv[2] ? null : join(repo, "tools", "arch-exceptions.txt"));
  if (fail.length) {
    console.error(fail.join("\n"));
    console.error(`arch: ${fail.length} problem(s)`);
    process.exit(1);
  }
  console.log("arch: ok");
}
