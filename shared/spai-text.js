// The text of one SPAI entry (docs/spai/<file>): frontmatter, the SPAI line, body, id links. Pure; shared by the
// Kanban (detail) and the task popup.

/** { meta: {key: value}, body } of a file with a frontmatter block */
export function split(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text ?? "");
  if (!m) return { meta: {}, body: text ?? "" };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_]+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^".*"$/.test(v)) { try { v = JSON.parse(v); } catch { v = v.slice(1, -1); } }
    else if (/^'.*'$/.test(v)) v = v.slice(1, -1).replaceAll("''", "'");
    meta[kv[1]] = v;
  }
  return { meta, body: m[2] };
}

const ID = /\b[A-Z][A-Z0-9]*-\d+\b/g;
export const LINK = "spai-id:";

/** Markdown with every known id turned into a link (code spans and fences are left alone) */
export function linkify(markdown, known) {
  return markdown.split(/(```[\s\S]*?```|`[^`\n]*`)/).map((part, n) => (n % 2
    ? part
    : part.replace(ID, (id) => (known.has(id) ? `[${id}](${LINK}${id})` : id)))).join("");
}

const HEAD = /^(\/\.|[./xz?#-])[ \t]+(.*)$/;

/**
 * The SPAI line `<symbol> title !priority @deadline|@project :tag1:tag2:` as
 * { symbol, title, priority (high|medium|low|null), deadline, project, tags }, or null when the line is not one.
 * A bare `!` is high.
 */
export function parseHead(line) {
  const m = HEAD.exec(String(line ?? "").trim());
  if (!m) return null;
  const head = { symbol: m[1], title: "", priority: null, deadline: null, project: null, tags: [] };
  const words = [];
  for (const w of m[2].split(/\s+/).filter(Boolean)) {
    let x;
    if ((x = /^!(high|medium|low)?$/.exec(w))) head.priority = x[1] ?? "high";
    else if ((x = /^@(\d{4}-\d{2}-\d{2})$/.exec(w))) head.deadline = x[1];
    else if ((x = /^@(\S+)$/.exec(w))) head.project = x[1];
    else if (/^:[^\s:]+(?::[^\s:]+)*:$/.test(w)) head.tags.push(...w.slice(1, -1).split(":"));
    else words.push(w);
  }
  head.title = words.join(" ");
  return head;
}

/**
 * Markdown folds a single newline into a space; SPAI records use them as line breaks. Appends two spaces to every
 * non-empty line followed by a non-empty line, except inside a fenced code block and on its fence lines.
 */
export function hardBreaks(md) {
  const lines = String(md ?? "").split(/\r?\n/);
  let fence = false;
  return lines.map((line, i) => {
    const isFence = /^\s*(```|~~~)/.test(line);
    if (isFence) { fence = !fence; return line; }
    if (fence || !line.trim() || !lines[i + 1]?.trim() || line.endsWith("  ")) return line;
    return `${line}  `;
  }).join("\n");
}

/** The record text without its first SPAI line and the blank line after it; any other text whole. */
export function bodyOf(text) {
  const s = String(text ?? "");
  const nl = s.search(/\r?\n/);
  const first = nl < 0 ? s : s.slice(0, nl);
  if (!parseHead(first)) return s;
  return nl < 0 ? "" : s.slice(nl).replace(/^\r?\n(\r?\n)?/, "");
}
