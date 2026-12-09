// The Kolega's eye follows its workflow: node tools/kolega-avatar.test.mjs
// Pure functions only (no Herdr), plus the tool hook run as a child process (needs bash and jq).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { choose, chooseKolega } from "../mods/velin-sessions/features/avatar/model/sequence.js";
import { conversation, kolegaMoment } from "../shared/agent.js";

const NOW = 1_000_000;
const agent = (status, since = NOW) => ({ status, since, address: "a" });
const hook = (event, o = {}) => ({ event, tool: null, kind: null, wrote: false, ts: NOW - 100, ...o });
// what the Kolega's eye shows: conversation -> moment -> choice
function eye(status, { h = null, nudge = null, ago = 5000, term = null } = {}) {
  const conv = conversation(agent(status, NOW - ago), term, h, {}, NOW);
  return chooseKolega(conv, kolegaMoment(conv, h, nudge, NOW));
}
const name = (c) => c.name;

// no turn running: sleep at once, no long idle first
assert.deepEqual(eye("idle", { h: hook("Stop") }), { name: "sleep", ttlMs: 0, then: "sleep" });
assert.equal(eye("working", { h: hook("PostToolUse", { tool: "Read" }) }).name, "read");
assert.equal(chooseKolega({ state: "ended" }, {}).name, "sleep");

// a turn without writing ends: sleep directly; a turn that wrote: done about 3 s, then sleep
assert.equal(name(eye("idle", { h: hook("Stop") })), "sleep");
assert.equal(name(eye("done", { h: hook("Stop") })), "sleep");
const done = eye("done", { h: hook("Stop", { wrote: true }) });
assert.deepEqual(done, { name: "done", ttlMs: 3000, then: "sleep" });
// an error: error for a few seconds, then sleep
const err = eye("idle", { h: hook("Stop"), term: { status: { state: "error" } } });
assert.equal(err.name, "error");
assert.equal(err.then, "sleep");
assert.ok(err.ttlMs >= 3000 && err.ttlMs <= 8000);

// a turn: reading, searching, writing
const tool = (kind, t = "Bash") => ({ h: hook("PreToolUse", { tool: t, kind }) });
assert.equal(name(eye("working", tool("read"))), "read");
assert.equal(name(eye("working", tool(null, "Read"))), "read");
assert.equal(name(eye("working", tool(null, "Grep"))), "read");
assert.equal(name(eye("working", tool("search"))), "think");
assert.equal(name(eye("working", tool("write"))), "talk");
assert.equal(name(eye("working", { h: hook("UserPromptSubmit") })), "think"); // nothing run yet
// a tool of the previous turn does not count
assert.equal(name(eye("working", { h: hook("PreToolUse", { tool: "Bash", kind: "write", ts: NOW - 60000 }), ago: 2000 })), "think");
assert.equal(name(eye("working", { h: hook("Stop", { kind: "write", ts: NOW - 60000 }), ago: 1000 })), "think");

// the nudge came because an agent waits for approval: blocked for a few seconds, then the state of the turn
const nudge = { reasons: ["BLOCKED", "TURN"], ts: NOW - 6000 };
assert.equal(name(eye("working", { h: hook("UserPromptSubmit", { ts: NOW - 5500 }), nudge, ago: 1000 })), "blocked");
assert.equal(name(eye("working", { h: hook("PreToolUse", { tool: "Bash", kind: "read" }), nudge, ago: 5000 })), "read");
// an ordinary nudge (a finished turn) shows no blocked; an old nudge file of another turn neither
assert.equal(name(eye("working", { h: hook("UserPromptSubmit"), nudge: { reasons: ["TURN"], ts: NOW - 5000 }, ago: 1000 })), "think");
assert.equal(name(eye("working", { h: hook("UserPromptSubmit"), nudge: { reasons: ["BLOCKED"], ts: NOW - 900000 }, ago: 1000 })), "think");
// the Kolega itself waiting for approval
assert.equal(name(eye("blocked")), "blocked");

// every other role: the generic choice is as before (the Kolega's function is not used for it)
assert.deepEqual(choose("working", 500, false, null), { name: "event", ttlMs: 2000 });
assert.deepEqual(choose("working", 5000, true, null), { name: "read", ttlMs: 0 });
assert.deepEqual(choose("working", 5000, false, null), { name: "think", ttlMs: 0 });
assert.deepEqual(choose("ready", 0, false, "turn_end"), { name: "done", ttlMs: 6000 });
assert.deepEqual(choose("ready", 0, false, "error"), { name: "error", ttlMs: 8000 });
assert.deepEqual(choose("ready", 0, false, null), { name: "idle", ttlMs: 0 });
assert.deepEqual(choose("ended", 0, false, null), { name: "sleep", ttlMs: 0 });

// the tool hook: kind and wrote
const jq = spawnSync("jq", ["--version"]);
if (jq.status === 0) {
  const cache = new URL("../.claude/tmp/kolega-avatar", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
  rmSync(cache, { recursive: true, force: true });
  mkdirSync(cache, { recursive: true });
  const script = new URL("../claude/velin-herdr-tool.sh", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
  const env = { ...process.env, HC_TERMINAL_ID: "t1", XDG_CACHE_HOME: cache };
  const fire = (o) => {
    const r = spawnSync("bash", [script], { input: JSON.stringify(o), encoding: "utf8", env });
    assert.equal(r.status, 0);
    assert.equal(r.stdout, "");
    return JSON.parse(readFileSync(`${cache}/velin-herdr/tool/t1.json`, "utf8"));
  };
  const bash = (command) => fire({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command } });
  assert.equal(fire({ hook_event_name: "UserPromptSubmit" }).kind, null);
  assert.equal(bash("python ~/x/kolega-read.py a.jsonl 1 40").kind, "read");
  assert.equal(bash("spai similar 'x' --project ~").kind, "search");
  assert.equal(bash("rg foo docs").kind, "search");
  assert.equal(bash("sed -n 1,20p f").kind, "search");
  assert.equal(bash("ls").kind, null);
  assert.equal(fire({ hook_event_name: "PreToolUse", tool_name: "Read", tool_input: {} }).kind, null);
  assert.equal(bash("ls").wrote, false);
  assert.equal(bash("spai add 'grep in text' --project ~").kind, "write");
  assert.equal(bash("ls").wrote, true); // carried through the turn
  assert.equal(fire({ hook_event_name: "Stop" }).wrote, true);
  assert.equal(bash("spai log SPAI-1 'x'").kind, "write");
  assert.equal(fire({ hook_event_name: "UserPromptSubmit" }).wrote, false); // the next turn starts clean
  assert.equal(bash("spai log SPAI-1 'x'").wrote, true);
  // a previous file that is not JSON does not stick the hook
  writeFileSync(`${cache}/velin-herdr/tool/t1.json`, "{broken");
  assert.equal(bash("spai log SPAI-1 'x'").wrote, true);
  writeFileSync(`${cache}/velin-herdr/tool/t1.json`, "");
  assert.equal(bash("ls").wrote, false);
  rmSync(cache, { recursive: true, force: true });
}
console.log("kolega-avatar ok");
