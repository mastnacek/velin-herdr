// The pure part of shared/spai-text.js (the text of a SPAI entry): node tools/spai-text.test.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const src = readFileSync(new URL("../shared/spai-text.js", import.meta.url), "utf8").replace(/export /g, "");
const { split, linkify, LINK, parseHead, bodyOf, hardBreaks, highlightRanges } = new Function(`${src};return { split, linkify, LINK, parseHead, bodyOf, hardBreaks, highlightRanges }`)();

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
// highlightRanges
const hl = (md) => highlightRanges(md).map((r) => [r.kind, md.slice(r.start, r.end)]);
assert.deepEqual(highlightRanges(""), []);
assert.deepEqual(hl("GATE: node --check x.js"), [["key", "GATE:"], ["command", "node"], ["flag", "--check"], ["path", "x.js"]]);
assert.deepEqual(hl("1. edit mods/a/b.js and see SPAI-012"), [["step", "1."], ["path", "mods/a/b.js"], ["id", "SPAI-012"]]);
assert.deepEqual(hl("WORKDIR=D:/x/y"), [["key", "WORKDIR="], ["path", "D:/x/y"]]);
assert.deepEqual(hl("do not run `hc run` now, NOT VERIFIED"), [["deny", "do not"], ["command", "`hc run`"], ["warn", "NOT VERIFIED"]]);
assert.deepEqual(hl("a\n```\nGATE: node x.js\n```\nspai add --task"), [["command", "spai"], ["flag", "--task"]].map((x) => x), "nothing in a fence");
assert.deepEqual(hl("see [SPAI-002](spai-id:SPAI-002)").map((x) => x[0]), ["id", "id"]);
assert.deepEqual(hl("use hc. then git"), [["command", "hc"], ["command", "git"]], "trailing dot before space");
assert.deepEqual(hl("use hc."), [["command", "hc"]], "trailing dot at the end");
assert.deepEqual(hl("node.exe"), [], "dot inside a word is not a program word");
assert.deepEqual(hl("přidělení"), [], "no match inside a word");
const sample = "BRIEF\nSTEPS:\n1. `git diff` ./install.sh ~/x\nnikdy node\n```\nnode --x\n```\n--role";
const rs = highlightRanges(sample);
for (let i = 1; i < rs.length; i++) assert.ok(rs[i].start >= rs[i - 1].end, "no overlap, ascending");
assert.ok(rs.every((r) => r.end > r.start && !sample.slice(r.start, r.end).includes("--x")), "empty or fenced range");
console.log("spai-text ok");
