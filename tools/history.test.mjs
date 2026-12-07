// The pure part of agent/history.mjs (earlier sessions): node tools/history.test.mjs
import assert from "node:assert/strict";
import { mkdtemp, writeFile, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { userText, scan, scanEnds, listSessions } from "../agent/history.mjs";

const user = (content, extra = {}) => ({ type: "user", timestamp: "2026-01-01T10:00:00.000Z", message: { content }, ...extra });
const J = (...l) => l.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join("\n");

// userText
assert.equal(userText(user("  hello \n  world ")), "hello world");
assert.equal(userText(user([{ type: "text", text: "a" }, { type: "text", text: "b" }])), "a b");
assert.equal(userText(user([{ type: "tool_result", tool_use_id: "x", content: "out" }])), null);
assert.equal(userText(user("meta", { isMeta: true })), null);
assert.equal(userText(user("side", { isSidechain: true })), null);
assert.equal(userText(user("<system-reminder>only this</system-reminder>")), null);
assert.equal(userText(user("<system-reminder>x</system-reminder> real words")), "real words");
assert.equal(userText(user("<command-name>/clear</command-name>")), null);
assert.equal(userText({ type: "assistant", message: { content: "hi" } }), null);
assert.equal(userText(null), null);

// scan: 3 user lines with tool results between, a cut last line
const text = J(
  user("one", { timestamp: "2026-01-01T10:00:00.000Z" }),
  { type: "assistant", timestamp: "2026-01-01T10:01:00.000Z", message: { content: "a" } },
  user([{ type: "tool_result", content: "r" }], { timestamp: "2026-01-01T10:02:00.000Z" }),
  user("two", { timestamp: "2026-01-01T10:03:00.000Z" }),
  user("three", { timestamp: "2026-01-01T10:04:00.000Z" }),
  '{"type":"user","timestamp":"2026-01-01T11:',
);
const s = scan(text, 5);
assert.equal(s.first, "one");
assert.equal(s.last, "three");
assert.equal(s.time, Date.parse("2026-01-01T10:04:00.000Z"));
assert.equal(s.lines, 5);

// no user line: empty words, the time of the last entry, else the file's
const none = scan(J({ type: "mode", timestamp: "2026-02-01T00:00:00.000Z" }, { type: "mode" }), 7);
assert.deepEqual([none.first, none.last, none.time], ["", "", Date.parse("2026-02-01T00:00:00.000Z")]);
assert.equal(scan(J({ type: "mode" }), 7).time, 7);
assert.equal(scan("", 9).time, 9);

// the 140 characters cut
const long = scan(J(user("x".repeat(300))), 0);
assert.equal(long.first.length, 140);
assert.ok(long.first.endsWith("…"));
assert.equal(scan(J(user("y".repeat(140))), 0).first, "y".repeat(140));
// scanEnds: first from the head, last and time from the tail; the cut first line of the tail is dropped
const at = (m) => `2026-03-01T10:0${m}:00.000Z`;
const head = J(user("first words", { timestamp: at(0) }), user("second", { timestamp: at(1) }), '{"type":"user","mess');
const tail = `ssage":{"content":"cut one"}}\n${J(user("late", { timestamp: at(5) }))}\n`;
const e = scanEnds(head, tail, 3);
assert.equal(e.first, "first words");
assert.equal(e.last, "late");
assert.equal(e.time, Date.parse(at(5)));
// a cut line that is by chance valid JSON with a person's words must still be dropped
const tricky = `"}\n${J(user("late", { timestamp: at(5) }))}`;
assert.equal(scanEnds(head, `${J(user("cut", { timestamp: at(9) }))}\n${tricky}`, 3).time, Date.parse(at(5)));
// the file read once: head and tail are the same text and nothing is dropped
const whole = J(user("only", { timestamp: at(2) }));
const w = scanEnds(whole, whole, 3, true);
assert.deepEqual([w.first, w.last, w.time], ["only", "only", Date.parse(at(2))]);
// no person line in either end: empty words, the tail's time (else the file's)
const n = scanEnds(J({ type: "mode" }), `x\n${J({ type: "mode", timestamp: at(4) })}`, 3);
assert.deepEqual([n.first, n.last, n.time], ["", "", Date.parse(at(4))]);
assert.equal(scanEnds("", "", 3, true).time, 3);
// hc wrappers are stripped
assert.equal(userText(user('<hc from="t1p tp-orch">Odpověz OK</hc>')), "Odpověz OK");
assert.equal(userText(user("<hc>t18 tp-trust is blocked (permission). See: hc read t18</hc>")), "t18 tp-trust is blocked (permission). See: hc read t18");
assert.equal(userText(user("<hc></hc>")), null);
// the kind of a session follows its first message
const kindOfText = (c) => scan(J(user(c)), 0).kind;
assert.equal(kindOfText("plain words"), "person");
assert.equal(kindOfText('<hc from="t1">do it</hc>'), "agent");
assert.equal(kindOfText("DONE coder: ok"), "note");
assert.equal(kindOfText("<hc>BLOCKED coder: asks</hc>"), "note");
assert.equal(kindOfText("INSIGHT SPAI-1 x"), "note");
assert.equal(kindOfText("DONEness is a word"), "person");
assert.equal(scan("", 0).kind, "person");
assert.equal(scanEnds(J(user('<hc from="a">x</hc>')), "", 0).kind, "agent");
// F1: a tail without a person line keeps the last words of the head
const f1 = scanEnds(J(user("asked", { timestamp: at(0) })), `x\n${J({ type: "assistant", timestamp: at(7) })}`, 3);
assert.deepEqual([f1.first, f1.last, f1.time], ["asked", "asked", Date.parse(at(7))]);

// F3: a directory named x.jsonl does not fail the list
const tmp = await mkdtemp(join(tmpdir(), "history-test-"));
try {
  await writeFile(join(tmp, "good.jsonl"), J(user("hello", { timestamp: at(1) })));
  await mkdir(join(tmp, "x.jsonl"));
  const list = await listSessions(tmp);
  assert.deepEqual(list.map((s) => [s.id, s.first]), [["good", "hello"]]);
  assert.deepEqual(await listSessions(join(tmp, "missing")), []);
} finally { await rm(tmp, { recursive: true, force: true }); }
console.log("history model ok");
