// install.sh must copy every agent module: node tools/install.test.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const install = readFileSync(join(root, "install.sh"), "utf8");
const globbed = install.includes("agent/*.mjs");

// Every agent/*.mjs and every relative import of one must be copied (by name or by the glob).
const files = readdirSync(join(root, "agent")).filter(f => f.endsWith(".mjs"));
const needed = new Set(files);
for (const f of files) {
  const src = readFileSync(join(root, "agent", f), "utf8");
  for (const m of src.matchAll(/(?:from|import)\s*\(?\s*["']\.\/([^"']+)["']/g)) needed.add(m[1]);
}
const missing = [...needed].filter(f => !globbed && !install.includes(`agent/${f}`));
assert.deepEqual(missing, [], `install.sh does not copy: ${missing.join(", ")}`);

// A failing `velin-agent.mjs templates` must stop the install, not only print a hint.
const line = install.split("\n").find(l => l.includes("velin-agent.mjs\" templates"));
assert.ok(line, "install.sh runs velin-agent.mjs templates");
assert.ok(/exit 1/.test(line), "a failed templates run exits non-zero");
assert.ok(!/>\s*\/dev\/null\s*2>/.test(line) && !/2>\s*\/dev\/null/.test(line), "stderr of templates is not hidden");
console.log("install.test: ok");
