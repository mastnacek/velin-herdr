// The text of one SPAI entry (docs/spai/<file>): frontmatter, body, log; and id links.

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
