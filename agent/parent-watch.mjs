#!/usr/bin/env node
// Notes to the parent (Velín's "notes to the parent", here in Herdr).
//   node parent-watch.mjs <parent-terminal>
// Started by `velin-agent agent start` for the terminal that starts agents. For each live child of that
// terminal (not one started with --notify none) a finished turn is one line `DONE <name>: <first line of
// the answer>` (with --notify blocked only when the parent did not `agent wait`/`agent read` it after
// the finish) and a block is `BLOCKED <name>: <what it waits for>`. The lines of a burst are typed into
// the parent as ONE message, only while the parent is idle: a working parent gets them after its turn,
// together. The end of a child is already noted by hc itself (`<hc>NAME exited ...</hc>`).

import { hc, sleep, stateOf, terminals, statusOf, singleton, lastAnswerLine, focusTerminal } from "./watch-lib.mjs";
import { note, seenAt, seenAfter } from "./watch-lib.mjs";

const PARENT = process.argv[2];
if (!PARENT) { console.error("parent-watch <parent-terminal>"); process.exit(2); }
const QUIET = 2000, TICK = 1000;

singleton(`parent-${PARENT}`);

const children = new Map(); // address -> { state, name, mode: parent|blocked|none }
let lines = [], last = 0;

const modeOf = (address) => { // `hc get` knows the label velin.notify and the --no-notify of a child; ls does not
  const r = hc(["get", address, "--json"]);
  try {
    const g = JSON.parse(r.stdout), l = g.labels;
    const label = Array.isArray(l) ? l.find((x) => String(x).startsWith("velin.notify="))?.slice(13) : l?.["velin.notify"];
    return label === "blocked" ? "blocked" : g.notify === false ? "none" : "parent";
  } catch { return "parent"; }
};

for (let gone = 0;;) {
  const ts = terminals();
  const now = Date.now();
  if (ts) {
    const parent = ts.find((t) => t.address === PARENT && t.state === "live");
    if (!parent) { if (++gone >= 5) break; } else gone = 0;
    for (const t of ts) {
      if (t.parent !== PARENT || t.state !== "live") continue;
      const state = stateOf(t);
      let c = children.get(t.address);
      if (!c) { c = { state, name: t.name || t.address, mode: modeOf(t.address) }; children.set(t.address, c); continue; }
      const what = note(c.mode, c.state, state);
      if (what === "done") {
        const answer = lastAnswerLine(statusOf(t.address)?.transcript_path) ?? "(bez textu)";
        const seen = c.mode === "blocked" ? { address: t.address, at: now - 2 * TICK } : {};
        lines.push({ text: `DONE ${c.name}: ${answer}`, ...seen }); last = now;
      } else if (what === "blocked") {
        const msg = typeof t.status === "object" && t.status?.msg ? t.status.msg : "čeká na schválení";
        lines.push({ text: `BLOCKED ${c.name}: ${msg}` }); last = now;
        focusTerminal(t.address);
      }
      c.state = state;
    }
    const blocked = lines.some((l) => l.text.startsWith("BLOCKED"));
    if (lines.length && parent && ["idle", "done"].includes(stateOf(parent)) && (blocked || now - last >= QUIET)) {
      // --notify blocked: a DONE of a child the parent read or waited on after it finished is dropped
      const send = lines.filter((l) => !(l.address && seenAfter(seenAt(l.address), l.at))).map((l) => l.text);
      if (send.length) hc(["send", PARENT, send.join(" | ").replace(/\s+/g, " ")]);
      lines = [];
    }
  }
  sleep(TICK);
}
