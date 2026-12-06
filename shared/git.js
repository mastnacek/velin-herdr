// Shared by every mod: install.sh copies shared/*.js into each mods/velin-*/shared/ (Herdr does not
// let a mod import files outside its own folder). Edit it here, not in a mod.
// Shared: the git state of a folder, as Velín's GitStatus and GitChip
// (git --no-optional-locks status --porcelain=v1 -b, read the way Claude Code's status line does).

import { exec } from "herdr";

/** {branch, ahead, behind, staged, changed, untracked} from `git status --porcelain=v1 -b`; null when it is not that */
export function parse(out) {
  const lines = out.split(/\r?\n/);
  if (!lines[0]?.startsWith("## ")) return null;
  const head = lines[0].slice(3);
  let branch = head.split("...", 1)[0].replace(/^No commits yet on /, "");
  if (branch.startsWith("HEAD")) branch = "(detached)";
  const inBrackets = head.includes("[");
  const ahead = inBrackets ? Number(/ahead (\d+)/.exec(head)?.[1] ?? 0) : 0;
  const behind = inBrackets ? Number(/behind (\d+)/.exec(head)?.[1] ?? 0) : 0;
  let staged = 0, changed = 0, untracked = 0;
  for (const l of lines.slice(1)) {
    if (l.length < 2) continue;
    if (l.startsWith("??")) { untracked++; continue; }
    if (l[0] !== " ") staged++;
    if (l[1] !== " ") changed++;
  }
  return { branch, ahead, behind, staged, changed, untracked };
}

export const clean = (g) => g.staged + g.changed + g.untracked === 0;

/** "⎇ main ↑1 ↓2 ✔" or "⎇ main ✎ +1 ~2 ?3" */
export function text(g) {
  let b = `⎇ ${g.branch}${g.ahead > 0 ? ` ↑${g.ahead}` : ""}${g.behind > 0 ? ` ↓${g.behind}` : ""}`;
  if (clean(g)) return `${b} ✔`;
  return `${b} ✎${g.staged > 0 ? ` +${g.staged}` : ""}${g.changed > 0 ? ` ~${g.changed}` : ""}${g.untracked > 0 ? ` ?${g.untracked}` : ""}`;
}

export const HINT = "Git: větev, změny (+ ve frontě, ~ změněné, ? nové), ↑ před / ↓ za vzdálenou větví.";

// at most every few seconds, unless forced
const MIN_GAP_MS = 5000;

/** The git state per folder, read in the background; get() answers at once with what is known. */
export class GitReader {
  constructor() {
    this.state = {}; // folder -> state or null
    this.at = {};
    this.running = {};
  }

  get(folder) {
    return folder ? this.state[folder] ?? null : null;
  }

  /** reads the folder's state when due; resolves true when it changed */
  async read(folder, force = false) {
    if (!folder || this.running[folder]) return false;
    if (!force && Date.now() - (this.at[folder] ?? 0) < MIN_GAP_MS) return false;
    this.running[folder] = true;
    this.at[folder] = Date.now();
    try {
      const r = await exec("git", ["--no-optional-locks", "-C", folder, "status", "--porcelain=v1", "-b"], { timeout: 5000 });
      const next = r.code === 0 ? parse(r.stdout) : null;
      if (JSON.stringify(next) === JSON.stringify(this.state[folder] ?? null)) return false;
      this.state[folder] = next;
      return true;
    } catch {
      return false;
    } finally {
      this.running[folder] = false;
    }
  }
}

/** the chip: filled ok when clean, warn with changes, text on the fill (Velín: GitChip.show) */
export function chip(div, t, g, size = 11) {
  const fill = clean(g) ? t.velin_ok ?? t.done : t.velin_warn ?? t.blocked;
  return div().flex_none().px(6).rounded(5).bg(fill).text_color(t.accent_foreground).text_size(size).font_semibold()
    .tooltip(HINT).child(text(g));
}
