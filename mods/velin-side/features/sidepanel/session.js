// Slice sidepanel: MCP servers and skills of a session, read by session.py from its transcript
// (incrementally; the state is kept in ~/.cache/velin-herdr/session/<session>.json).

import { exec } from "herdr";

// re-read at most this often
const PERIOD = 5000;

export class SessionReader {
  constructor(script, cacheDir) {
    this.script = script;
    this.cacheDir = cacheDir;
    this.data = {}; // session id -> { mcp, skills }
    this.at = {}; // session id -> when last read
    this.busy = false;
  }

  get(id) {
    return id ? this.data[id] ?? null : null;
  }

  /** reads the session's MCP and skills when due; true when they changed */
  async read(status) {
    const id = status?.session_id, transcript = status?.transcript_path;
    if (!id || !transcript || this.busy) return false;
    if (this.data[id] && Date.now() - (this.at[id] ?? 0) < PERIOD) return false;
    this.busy = true;
    try {
      const r = await exec("python3", [this.script, transcript, `${this.cacheDir}/${id}.json`], { timeout: 60000 });
      this.at[id] = Date.now();
      if (r.code !== 0) { console.warn(`velin-side: session.py ${r.code}: ${r.stderr.trim()}`); return false; }
      const next = JSON.parse(r.stdout);
      if (next.error || JSON.stringify(next) === JSON.stringify(this.data[id])) return false;
      this.data[id] = next;
      return true;
    } catch (e) {
      console.warn(`velin-side: session.py failed: ${e}`);
      return false;
    } finally {
      this.busy = false;
    }
  }
}
