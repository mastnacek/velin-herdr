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
import { homedir, userInfo } from "node:os";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { insightLine } from "./insight-line.mjs";
import { CACHE, hc, sleep, stateOf, inside, readJson, terminals, statusOf, singleton, lastTurnText } from "./watch-lib.mjs";

const [NAME, PROJECT, READ_PY] = process.argv.slice(2);
if (!NAME || !PROJECT || !READ_PY) { console.error("kolega-watch <name> <project-dir> <kolega-read.py>"); process.exit(2); }

const ME = fileURLToPath(import.meta.url);
const CURSORS = join(CACHE, "kolega-cursors.json");
const QUIET = 4000, LONGEST = 16000, FIRST_LINES = 400, TICK = 1000;
const REASON = { TURN: "tah dokončen", BLOCKED: "blokováno", ENDED: "sezení ukončeno" };

const kolegaOf = (ts) => ts.find((t) => t.name === NAME && t.state === "live");

// transcript line count: line ends, as Velín counts them
function countLines(path) {
  try { const s = readFileSync(path, "latin1"); let n = 0; for (let i = s.indexOf("\n"); i >= 0; i = s.indexOf("\n", i + 1)) n++; return n; }
  catch { return 0; }
}

// INSIGHT (Velín's KolegaWatch.insights): when a turn of the Kolega ends, the ids SPAI-NNN of its answer are looked
// up in the home backlog; an id that is a note (not reported yet) becomes one line for the orchestrator, the Kolega's
// parent: `INSIGHT SPAI-NNN @<user>: <title> (spai show SPAI-NNN --project <home> --json)`.
// An id that is no note is forgotten, so a later answer may name it again.
const HOME = process.env.KOLEGA_HOME || homedir();
const REPORTED = join(CACHE, "kolega-reported.json");
const reported = new Set(readJson(REPORTED) || []);
let pending = []; // lines for the orchestrator that wait for its idle moment

function insights(kolega) {
  const text = lastTurnText(statusOf(kolega.address)?.transcript_path);
  for (const id of new Set(text.match(/\bSPAI-\d+\b/g) || [])) {
    if (reported.has(id)) continue;
    const r = spawnSync("spai", ["show", id, "--project", HOME, "--json"], { encoding: "utf8", windowsHide: true });
    let d; try { d = JSON.parse(r.stdout).data; } catch { continue; }
    if (d?.status !== "note") continue;
    reported.add(id);
    writeFileSync(REPORTED, JSON.stringify([...reported]));
    pending.push(insightLine(id, userInfo().username, d.title_cs || d.title, HOME));
  }
}

singleton(`kolega-${NAME}`); // one watcher per Kolega

// -- the Kolega itself --------------------------------------------------------------------------
if (!kolegaOf(terminals() || [])) {
  const r = spawnSync(process.execPath, [join(dirname(ME), "velin-agent.mjs"), "agent", "start", NAME, "--role", "kolega", "--cwd", PROJECT, "--notify", "none"], { encoding: "utf8", windowsHide: true });
  if (r.status !== 0) process.exit(1);
}

// -- the watch ----------------------------------------------------------------------------------
const cursors = readJson(CURSORS) || {};
const saveCursors = () => { const tmp = `${CURSORS}.${process.pid}`; writeFileSync(tmp, JSON.stringify(cursors)); renameSync(tmp, CURSORS); };
const known = new Map(); // address -> { state, name, transcript }
const NUDGE = join(CACHE, "kolega-nudge.json");
const saveNudge = (reasons) => {
  const tmp = `${NUDGE}.${process.pid}`;
  writeFileSync(tmp, JSON.stringify({ reasons, ts: Date.now() }));
  renameSync(tmp, NUDGE);
};
let burst = null;       // { first, last, urgent, events: Map(address -> { name, transcript, reasons:Set }) }
let missing = 0, kolegaWas = null;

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
  const reasons = [...new Set([...burst.events.values()].flatMap((e) => [...e.reasons]))];
  burst = null;
  if (!parts.length) return null;
  saveCursors();
  try { saveNudge(reasons); } catch {} // the side panel's Kolega eye reads why it was nudged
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
      const st = statusOf(t.address);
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
    if (kolega) {
      if (kolegaWas === "working" && free) insights(kolega);
      kolegaWas = stateOf(kolega);
      // to the orchestrator (the Kolega's parent), together, while it is idle (a working one gets them after its turn)
      const boss = ts.find((t) => t.address === kolega.parent && t.state === "live");
      if (pending.length && boss && ["idle", "done"].includes(stateOf(boss))) { hc(["send", boss.address, pending.join(" | ")]); pending = []; }
    }
    if (burst && free && (burst.urgent || now - burst.last >= QUIET || now - burst.first >= LONGEST)) {
      const text = prompt();
      if (text) hc(["send", NAME, text]);
    }
  }
  sleep(TICK);
}
