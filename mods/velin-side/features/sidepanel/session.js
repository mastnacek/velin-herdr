// Slice sidepanel: the Claude Code session running in a Herdr terminal, read straight from Claude Code's files.
// No statusline, no helper program:
// - Herdr knows the terminal's foreground process (terminals()[i].foreground.pid: Claude Code);
// - ~/.claude/sessions/<pid>.json is Claude Code's record of that process (sessionId, cwd);
// - the transcript is ~/.claude/projects/<project>/<sessionId>.jsonl (model/transcript.js reads it).
// The transcript only grows: each read applies only what was appended since the last one.

import { home, readTextFile } from "herdr";
import * as fs from "fs/promises";
import { fresh, feed, view } from "./model/transcript.js";

const claudeHome = () => `${home()}/.claude`;

/** Claude Code's project folder name for a cwd: /home/jara/x -> -home-jara-x */
const projectOf = (cwd) => cwd.replace(/[^A-Za-z0-9]/g, "-");

export class SessionReader {
  constructor() {
    this.bySession = {}; // session id -> { st, offset, path, data }
    this.byTerminal = {}; // terminal -> session id
    this.busy = false;
  }

  /** the folder Claude Code keeps transcripts in (watch it for changes) */
  projectsDir() {
    return `${claudeHome()}/projects`;
  }

  /** {session_id, transcript_path, status, mcp, skills} of the terminal's session, or null */
  get(terminal) {
    const id = this.byTerminal[terminal];
    return id ? this.bySession[id]?.data ?? null : null;
  }

  /** the transcript path of the terminal's session, once known */
  pathOf(terminal) {
    return this.bySession[this.byTerminal[terminal]]?.path ?? null;
  }

  async locate(term, statusline) {
    if (statusline?.session_id && statusline?.transcript_path) {
      return { id: statusline.session_id, path: statusline.transcript_path };
    }
    const pid = term?.foreground?.pid;
    if (!pid) return null;
    let rec = null;
    try { rec = JSON.parse((await readTextFile(`${claudeHome()}/sessions/${pid}.json`)) ?? "null"); } catch {}
    const id = rec?.sessionId;
    if (!id) return null;
    const known = this.bySession[id]?.path;
    if (known) return { id, path: known };
    const direct = `${claudeHome()}/projects/${projectOf(rec.cwd ?? "")}/${id}.jsonl`;
    if (await fs.exists(direct)) return { id, path: direct };
    // a project folder named otherwise (a long path, another rule): look for the file
    try {
      for (const dir of await fs.readdir(this.projectsDir())) {
        const p = `${this.projectsDir()}/${dir}/${id}.jsonl`;
        if (await fs.exists(p)) return { id, path: p };
      }
    } catch {}
    return null;
  }

  /** reads what is new for the terminal's session; term: its terminals() entry; true when the view changed */
  async read(term, statusline) {
    if (!term || this.busy) return false;
    this.busy = true;
    try {
      const where = await this.locate(term, statusline);
      if (!where) {
        // Claude Code isn't in the foreground (it ended, or runs something else): keep what we know
        return false;
      }
      this.byTerminal[term.address] = where.id;
      const s = (this.bySession[where.id] ??= { st: fresh(), offset: 0, path: where.path, data: null });
      let text = null;
      try { text = await fs.readFile(where.path, "utf8"); } catch { return false; }
      if (text.length < s.offset) { s.st = fresh(); s.offset = 0; } // rewritten, start over
      if (text.length === s.offset && s.data) return false;
      s.offset += feed(s.st, text.slice(s.offset));
      const next = { session_id: where.id, transcript_path: where.path, ...view(s.st, where.id, where.path) };
      const changed = JSON.stringify(next) !== JSON.stringify(s.data);
      s.data = next;
      return changed;
    } catch (e) {
      console.warn(`velin-side: session read failed: ${e}`);
      return false;
    } finally {
      this.busy = false;
    }
  }
}
