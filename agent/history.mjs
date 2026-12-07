// Earlier sessions of a folder (Velín's history slice, SessionScan): every session is a Claude Code transcript
// ~/.claude/projects/<folder>/<id>.jsonl. A Herdr mod cannot stat or open files, so this Node script does it:
//   node history.mjs <directory of transcripts>  ->  one JSON line [{ id, first, last, kind, time, size }], newest first
// An error prints {"error": "..."} and exits 1; a missing directory is the empty list.

import * as fs from "node:fs/promises";
import { pathToFileURL } from "node:url";

const LIMIT = 80; // sessions listed
const CUT = 140; // characters of a message shown
const END = 128 * 1024; // bytes read from each end of a transcript

const fold = (s) => String(s).replace(/\s+/g, " ").trim();
const cut = (s) => (s.length > CUT ? `${s.slice(0, CUT - 1)}…` : s);

const HC_TAG = /<hc(?:\s[^>]*)?>|<\/hc>/g; // the wrapper hc puts around a message: <hc from="t1">text</hc>

/** { text, agent } of one parsed transcript line (agent: the text came in an `<hc from=...>` wrapper), or null. */
function parseUser(entry) {
  if (!entry || entry.type !== "user" || entry.isMeta || entry.isSidechain) return null;
  const c = entry.message?.content;
  const raw = typeof c === "string" ? c
    : Array.isArray(c) ? c.filter((b) => b?.type === "text" && typeof b.text === "string").map((b) => b.text).join(" ")
    : "";
  const body = fold(raw.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, ""));
  if (!body || /^<(command-name|command-message|command-args|local-command)/.test(body)) return null;
  const text = fold(body.replace(HC_TAG, " "));
  return text ? { text, agent: /^<hc\s+from=/.test(body) } : null;
}

/** The person's words of one parsed transcript line, or null (not a person's line, a tool result, a system echo). */
export const userText = (entry) => parseUser(entry)?.text ?? null;

/** Who wrote a session's first message: "agent" (a task in `<hc from=...>`), "note" (DONE, BLOCKED, INSIGHT), else "person". */
const kindOf = (text, agent) => (agent ? "agent" : /^(DONE|BLOCKED|INSIGHT)\b/.test(text) ? "note" : "person");

/** { first, last, time, lines } of one transcript text; a line that is not valid JSON (a cut line) is skipped. */
export function scan(text, fileMtimeMs) {
  let first = "", last = "", kind = "person", stamp = null, lines = 0;
  for (const line of String(text).split("\n")) {
    if (!line.trim()) continue;
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    lines++;
    const ms = Date.parse(e?.timestamp);
    if (!Number.isNaN(ms)) stamp = ms;
    const u = parseUser(e);
    if (u) { if (!first) { first = u.text; kind = kindOf(u.text, u.agent); } last = u.text; }
  }
  return { first: cut(first), last: cut(last), kind, time: stamp ?? fileMtimeMs, lines };
}

/**
 * Like scan, from the two ends of a big transcript: the person's first words from `head` (the first bytes), the last
 * words and the time from `tail` (the last bytes). A tail that starts in the middle of a file begins with a cut
 * line, which is dropped; `whole` says head and tail are the whole file read once.
 */
export function scanEnds(head, tail, fileMtimeMs, whole = false) {
  const t = whole ? tail : String(tail).slice(String(tail).indexOf("\n") + 1);
  const h = scan(head, fileMtimeMs), e = scan(t, fileMtimeMs);
  return { first: h.first || e.first, last: e.last || h.last, kind: h.kind, time: e.time, lines: h.lines + e.lines };
}

/** The head and the tail of a file (the whole file, once, when it is not bigger than one end). */
async function ends(path, size) {
  const fh = await fs.open(path, "r");
  try {
    const read = async (len, pos) => {
      const buf = Buffer.alloc(len);
      const { bytesRead } = await fh.read(buf, 0, len, pos);
      return buf.toString("utf8", 0, bytesRead);
    };
    if (size <= END) { const all = await read(size, 0); return { head: all, tail: all, whole: true }; }
    return { head: await read(END, 0), tail: await read(END, size - END), whole: false };
  } finally { await fh.close(); }
}

/** The sessions of a directory, newest first: `[{ id, first, last, kind, time, size }]`, at most 80, empty files left out. */
export async function listSessions(dir) {
  let names;
  try { names = await fs.readdir(dir); } catch (e) { if (e.code === "ENOENT") return []; throw e; }
  const files = [];
  for (const name of names) {
    if (!name.endsWith(".jsonl")) continue;
    try {
      const st = await fs.stat(`${dir}/${name}`);
      if (st.isFile() && st.size > 0) files.push({ id: name.slice(0, -6), size: st.size, mtime: st.mtimeMs });
    } catch {} // a file that vanished between readdir and stat
  }
  files.sort((a, b) => b.mtime - a.mtime);
  const out = [];
  for (const f of files.slice(0, LIMIT)) {
    try {
      const { head, tail, whole } = await ends(`${dir}/${f.id}.jsonl`, f.size);
      const s = scanEnds(head, tail, f.mtime, whole);
      out.push({ id: f.id, first: s.first, last: s.last, kind: s.kind, time: s.time, size: f.size });
    } catch {} // unreadable: skip it, the list stays
  }
  return out.sort((a, b) => b.time - a.time);
}

// run as a script (not when a test imports it)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (!process.argv[2]) throw new Error("usage: history.mjs <directory of transcripts>");
    console.log(JSON.stringify(await listSessions(process.argv[2])));
  } catch (e) {
    console.log(JSON.stringify({ error: String(e?.message ?? e) }));
    process.exitCode = 1; // not process.exit: the line must not be cut on a pipe
  }
}
