// The pure part of shared/spai-text.js (the text of a SPAI entry): node tools/spai-text.test.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const src = readFileSync(new URL("../shared/spai-text.js", import.meta.url), "utf8").replace(/export /g, "");
const { split, linkify, LINK, parseHead, bodyOf, hardBreaks } = new Function(`${src};return { split, linkify, LINK, parseHead, bodyOf, hardBreaks }`)();

// split: a frontmatter, quoted values; no frontmatter = the whole text
const file = `---\nid: SPAI-001\ntitle_cs: "Čeština \\"ok\\""\nproject: 'it''s'\n---\n/ Title\n\nbody SPAI-002\n`;
const s = split(file);
assert.deepEqual(s.meta, { id: "SPAI-001", title_cs: 'Čeština "ok"', project: "it's" });
assert.equal(s.body, "/ Title\n\nbody SPAI-002\n");
assert.deepEqual(split("plain"), { meta: {}, body: "plain" });

// linkify: known ids become links; code spans and fences are left alone
const known = new Set(["SPAI-002", "SPAI-003"]);
assert.equal(LINK, "spai-id:");
assert.equal(linkify("see SPAI-002 and SPAI-009", known), "see [SPAI-002](spai-id:SPAI-002) and SPAI-009");
assert.equal(linkify("`SPAI-002` x", known), "`SPAI-002` x");
assert.equal(linkify("a\n```\nSPAI-003\n```\nSPAI-003", known), "a\n```\nSPAI-003\n```\n[SPAI-003](spai-id:SPAI-003)");

// parseHead
assert.deepEqual(parseHead("/ Show the task !medium @velin-herdr :migration:ui:"),
  { symbol: "/", title: "Show the task", priority: "medium", deadline: null, project: "velin-herdr", tags: ["migration", "ui"] });
assert.deepEqual(parseHead(". x @2026-12-31 !high :a:"),
  { symbol: ".", title: "x", priority: "high", deadline: "2026-12-31", project: null, tags: ["a"] });
assert.deepEqual(parseHead("- a note"), { symbol: "-", title: "a note", priority: null, deadline: null, project: null, tags: [] });
assert.equal(parseHead("x done title").symbol, "x");
assert.equal(parseHead("x done title").title, "done title");
assert.equal(parseHead("/. waiting !").symbol, "/.");
assert.equal(parseHead("/. waiting !").priority, "high");
assert.equal(parseHead("!low only low"), null, "no prefix");
assert.equal(parseHead("Brief of the coder"), null, "no prefix");
assert.equal(parseHead(""), null);
assert.equal(parseHead(undefined), null);

// bodyOf
assert.equal(bodyOf("/ T :a:\n\nText\nmore"), "Text\nmore", "blank line after the first line");
assert.equal(bodyOf("/ T :a:\nText"), "Text", "no blank line");
assert.equal(bodyOf("/ T\r\n\r\nText"), "Text", "CRLF");
assert.equal(bodyOf("/ T"), "", "only the SPAI line");
assert.equal(bodyOf("Just text\n\nmore"), "Just text\n\nmore", "not a SPAI line: whole");
assert.equal(bodyOf(undefined), "");
// hardBreaks
assert.equal(hardBreaks("a\nb\nc"), "a  \nb  \nc", "breaks on lines 1 and 2 only");
assert.equal(hardBreaks("a\nb\n\nc\nd"), "a  \nb\n\nc  \nd", "a blank line separates paragraphs");
assert.equal(hardBreaks("x\n```\na\nb\n```\ny\nz"), "x  \n```\na\nb\n```\ny  \nz", "a fenced block keeps its lines");
assert.equal(hardBreaks("~~~\na\nb\n~~~"), "~~~\na\nb\n~~~", "tilde fence");
assert.equal(hardBreaks("one line"), "one line", "no newline");
assert.equal(hardBreaks("a  \nb"), "a  \nb", "already broken");
assert.equal(hardBreaks(""), "");
console.log("spai-text ok");
