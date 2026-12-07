#!/usr/bin/env node
// The Kolega's nudges (Velín's KolegaWatch + Nudges, here in Herdr).
//   node kolega-watch.mjs <kolega-name> <project-dir> <kolega-read.py>
// One watcher per Kolega, started by `velin-agent launch orchestrator` (ensureKolega). It starts the
// Kolega when none lives, then follows the other agents of the project: a finished turn, a block and an
// end are events. A burst is complete after 4 s of quiet or 16 s after its first event, and at once when
// an agent waits for the person. A complete burst is typed into the Kolega as ONE message, only while
// the Kolega is idle (never in the middle of its turn). The message names the transcript and the NEW
// lines since the last nudge; the Kolega reads them with kolega-read.py. No agent's screen is read.

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const [NAME, PROJECT, READ_PY] = process.argv.slice(2);
if (!NAME || !PROJECT || !READ_PY) { console.error("kolega-watch <name> <project-dir> <kolega-read.py>"); process.exit(2); }

const ME = fileURLToPath(import.meta.url);
const CACHE = join(process.env.XDG_CACHE_HOME || join(homedir(), ".cache"), "velin-herdr");
const LOCK = join(CACHE, `kolega-${NAME}.pid`);
const CURSORS = join(CACHE, "kolega-cursors.json");
// KOLEGA_HC (a JSON array, e.g. ["node","fake-hc.mjs"]) replaces `hc` in tests
const HC = process.env.KOLEGA_HC ? JSON.parse(process.env.KOLEGA_HC) : ["hc"];
const hc = (args) => spawnSync(HC[0], [...HC.slice(1), ...args], { encoding: "utf8" });
const QUIET = 4000, LONGEST = 16000, FIRST_LINES = 400, TICK = 1000;
const REASON = { TURN: "tah dokončen", BLOCKED: "blokováno", ENDED: "sezení ukončeno" };

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const norm = (p) => String(p ?? "").replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
const inside = (dir, root) => { const d = norm(dir), r = norm(root); return d === r || d.startsWith(`${r}/`); };
const stateOf = (t) => (typeof t.status === "object" && t.status ? t.status.state : t.status) ?? null;
const readJson = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

function alive(pid) { try { process.kill(pid, 0); return true; } catch { return false; } }
function terminals() {
  const r = hc(["ls", "--json"]);
  if (r.status !== 0) return null; // hc unreachable: ask again, do not conclude anything
  try { return JSON.parse(r.stdout || "{}").terminals || []; } catch { return null; }
}
const kolegaOf = (ts) => ts.find((t) => t.name === NAME && t.state === "live");

// transcript line count: line ends, as Velín counts them
function countLines(path) {
  try { const s = readFileSync(path, "latin1"); let n = 0; for (let i = s.indexOf("\n"); i >= 0; i = s.indexOf("\n", i + 1)) n++; return n; }
  catch { return 0; }
}

// -- one watcher per Kolega ---------------------------------------------------------------------
mkdirSync(CACHE, { recursive: true });
const old = Number(readFileSync(LOCK, { encoding: "utf8", flag: "a+" }).trim());
if (old && old !== process.pid && alive(old)) process.exit(0);
writeFileSync(LOCK, String(process.pid));

// -- the Kolega itself --------------------------------------------------------------------------
if (!kolegaOf(terminals() || [])) {
  const r = spawnSync(process.execPath, [join(dirname(ME), "velin-agent.mjs"), "agent", "start", NAME, "--role", "kolega", "--cwd", PROJECT, "--notify", "none"], { encoding: "utf8" });
  if (r.status !== 0) process.exit(1);
}

// -- the watch ----------------------------------------------------------------------------------
const cursors = readJson(CURSORS) || {};
const saveCursors = () => { const tmp = `${CURSORS}.${process.pid}`; writeFileSync(tmp, JSON.stringify(cursors)); renameSync(tmp, CURSORS); };
const known = new Map(); // address -> { state, name, transcript }
let burst = null;        // { first, last, urgent, events: Map(address -> { name, transcript, reasons:Set }) }
let missing = 0;

function add(address, info, reason, now) {
  burst ??= { first: now, last: now, urgent: false, events: new Map() };
  burst.last = now;
  if (reason === "BLOCKED") burst.urgent = true;
  const e = burst.events.get(address) ?? { ...info, reasons: new Set() };
  e.reasons.add(reason);
  burst.events.set(address, e);
}

function prompt() {
  const parts = [];
  for (const e of burst.events.values()) {
    const total = countLines(e.transcript);
    const from = (cursors[e.transcript] ?? Math.max(0, total - FIRST_LINES)) + 1;
    if (from > total) continue; // nothing new in that session
    cursors[e.transcript] = total;
    const why = ["BLOCKED", "TURN", "ENDED"].filter((r) => e.reasons.has(r)).map((r) => REASON[r]).join(", ");
    parts.push(`sezení ${e.name} | důvod: ${why} | přepis ${e.transcript} | čti řádky ${from}–${total}`);
  }
  burst = null;
  if (!parts.length) return null;
  saveCursors();
  return `Pobídka hlídače: ${parts.join("; ")}. Přečti jen tyto řádky přes python ${READ_PY} <přepis> <od> <do> a napiš další poznámku.`;
}

for (;;) {
  const ts = terminals();
  const now = Date.now();
  if (ts) {
    const kolega = kolegaOf(ts);
    if (!kolega) { if (++missing >= 5) break; } else missing = 0;
    const live = new Set();
    for (const t of ts) {
      if (t.state !== "live" || t.address === kolega?.address) continue;
      const st = readJson(join(CACHE, "status", `${t.address}.json`));
      const transcript = st?.transcript_path;
      const cwd = st?.workspace?.current_dir ?? st?.cwd ?? t.cwd;
      if (!transcript || !inside(cwd, PROJECT)) continue;
      live.add(t.address);
      const state = stateOf(t), was = known.get(t.address);
      const info = { name: t.name || t.address, transcript };
      if (was) {
        if (was.state === "working" && (state === "idle" || state === "done")) add(t.address, info, "TURN", now);
        if (state === "blocked" && was.state !== "blocked") add(t.address, info, "BLOCKED", now);
      }
      known.set(t.address, { ...info, state });
    }
    for (const [address, k] of known) if (!live.has(address)) { add(address, k, "ENDED", now); known.delete(address); }
    const free = kolega && ["idle", "done"].includes(stateOf(kolega));
    if (burst && free && (burst.urgent || now - burst.last >= QUIET || now - burst.first >= LONGEST)) {
      const text = prompt();
      if (text) hc(["send", NAME, text]);
    }
  }
  sleep(TICK);
}
