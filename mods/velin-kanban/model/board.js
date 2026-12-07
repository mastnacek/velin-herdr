// Pure rules of Velín's Kanban (features/kanban/model/Board.java): the entries of docs/spai/.index.json,
// the filter, the columns. No widget, no Herdr API here.

export const FLOW = ["inbox", "todo", "working", "waiting", "done", "cancelled"];
export const SIDE = ["idea", "note"];
export const OTHER = "other";

const TITLES = {
  inbox: "Inbox",
  todo: "K udělání",
  working: "Rozpracováno",
  waiting: "Čeká",
  done: "Hotovo",
  cancelled: "Zrušeno",
  idea: "Nápady",
  note: "Poznámky",
  other: "Ostatní",
};

export const columnTitle = (key) => TITLES[key] ?? TITLES.other;

/** the column of a status: itself when known, else "other" */
export const column = (status) => (FLOW.includes(status) || SIDE.includes(status) ? status : OTHER);

/** the entries of .index.json (empty when it is not one) */
export function parse(json) {
  let doc;
  try { doc = JSON.parse(json); } catch { return []; }
  const records = Array.isArray(doc?.records) ? doc.records : [];
  return records.filter((r) => r && typeof r.id === "string").map((r) => ({
    id: r.id,
    title: String(r.title ?? ""),
    status: String(r.status ?? ""),
    type: String(r.type ?? ""),
    tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
    project: String(r.project ?? ""),
    timestamp: String(r.timestamp ?? ""),
    file: String(r.file ?? ""),
  }));
}

/** the title the card shows: the Czech one when the file has it */
export const shownTitle = (item, cs) => (cs?.[item.file] || item.title);

export const isUser = (item) => item.tags.includes("user");

/** filter = { text, tag, userOnly }: every word of the text must be in id, title, status or tags */
export function matches(item, filter, cs) {
  if (filter.userOnly && !isUser(item)) return false;
  const tag = (filter.tag ?? "").trim().replaceAll(":", "").toLowerCase();
  if (tag && !item.tags.some((t) => t.toLowerCase().includes(tag))) return false;
  const words = (filter.text ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const all = [item.id, item.title, cs?.[item.file] ?? "", item.status, ...item.tags].join(" ").toLowerCase();
  return words.every((w) => all.includes(w));
}

/** [[key, items]] in the order of Velín: the flow, ideas and notes, then "other" only when it has a card */
export function columns(items, filter, cs) {
  const cols = new Map([...FLOW, ...SIDE].map((k) => [k, []]));
  const other = [];
  for (const i of items) {
    if (!matches(i, filter, cs)) continue;
    (cols.get(column(i.status)) ?? other).push(i);
  }
  if (other.length) cols.set(OTHER, other);
  return [...cols.entries()];
}

/** a column is collapsed by the person's override (true/false) when there is one, else exactly when it has no card */
export const isCollapsed = (key, count, overrides) => overrides?.[key] ?? count === 0;

/** cuts a title into at most `max` lines of about `width` characters; the last one ends with "…" */
export function wrap(text, width, max) {
  const lines = [];
  let line = "";
  const words = text.trim().split(/\s+/).filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    let w = words[i];
    while (w.length > width) { // a word longer than a line is cut
      if (line) { lines.push(line); line = ""; }
      lines.push(w.slice(0, width));
      w = w.slice(width);
    }
    if (!line) line = w;
    else if (line.length + 1 + w.length <= width) line += ` ${w}`;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  if (lines.length <= max) return lines;
  const cut = lines.slice(0, max);
  const last = cut[max - 1];
  cut[max - 1] = (last.length >= width ? last.slice(0, width - 1) : last) + "…";
  return cut;
}
