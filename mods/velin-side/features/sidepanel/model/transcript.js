// Slice sidepanel, model: a Claude Code session as its transcript JSONL tells it. Pure.
// The transcript only grows, so the state is built line by line and kept; feed() takes only new lines.
// Sources (Claude Code's own records):
// - assistant: model and usage (context = input + cache read + cache write of the last main-thread
//   reply; cost = the sum over replies, one per message id, the last record of an id has the final usage);
// - api-request (main thread): effort (output_config.effort) and model;
// - attachment skill_listing: the skills offered (skillCount, names);
// - attachment deferred_tools_delta: tool names added/removed, MCP servers pending or failed;
// - attachment mcp_instructions_delta: MCP server display names;
// - tool_use: "Skill" calls (used skills) and mcp__<server>__* calls; every main-thread call is an action
//   (name, what it worked on, when), its tool_result says whether it failed;
// - user (a prompt, not a tool result): a new turn.

// $ per million tokens: input, output, cache read (else 0.1x input). Cache writes: 5 min 1.25x, 1 h 2x.
const PRICES = [
  ["fable-5-2", 8, 40, 0.2], ["mythos-5-2", 8, 40, 0.2],
  ["fable-5-1", 10, 50], ["mythos-5-1", 10, 50], ["fable-5", 10, 50],
  ["opus-5-5", 4, 20, 0.2], ["opus-5", 5, 25], ["opus-4", 5, 25],
  ["sonnet-5-5", 2, 10, 0.1], ["sonnet-5", 2, 10], ["sonnet-4", 3, 15],
  ["haiku-5-5", 0.1, 0.5], ["haiku-4", 1, 5],
];
// Every current model has a 1M context window; the 4.5 generation and older 200k.
const SMALL_WINDOW = ["haiku-4", "sonnet-4-5", "opus-4-5", "opus-4-1", "opus-4-0", "sonnet-4-0", "-3-"];
const AUTH_TOOLS = new Set(["authenticate", "complete_authentication"]);
const MAX_ACTIONS = 200;

const base = (path) => String(path ?? "").replace(/[\\/]+$/, "").split(/[\\/]/).pop();
const short = (text, n = 80) => { const x = String(text ?? "").replace(/\s+/g, " ").trim(); return x.length > n ? `${x.slice(0, n - 1)}…` : x; };

/** the command itself, shortly: the first segment that isn't a `cd` or an assignment, without env prefixes */
export function commandOf(command) {
  // lines are one command (a quoted script spans several): whitespace first, then the chain
  const parts = String(command ?? "").replace(/\s+/g, " ").split(/\s*(?:&&|\|\||;)\s*/).map((x) => x.trim()).filter(Boolean);
  // skip `cd` and bare assignments (D=/tmp/x; …): the program is what the command does
  const main = parts.find((x) => !/^cd(\s|$)/.test(x) && !/^[A-Za-z_][A-Za-z0-9_]*=\S*$/.test(x)) ?? parts[0] ?? "";
  return short(main.replace(/^(?:[A-Z_][A-Z0-9_]*=\S*\s+)+/, ""), 70);
}

/** what a tool call worked on, in a few words (a file name, a pattern, the command's description) */
export function targetOf(name, input = {}) {
  const i = input ?? {};
  if (i.file_path || i.notebook_path) return base(i.file_path ?? i.notebook_path);
  switch (name) {
    case "Grep": return short(i.pattern) + (i.path ? ` · ${base(i.path)}` : "");
    case "Glob": return short(i.pattern);
    case "Bash": case "PowerShell": return commandOf(i.command) || short(i.description);
    case "WebFetch": { try { return new URL(i.url).host; } catch { return short(i.url); } }
    case "WebSearch": case "ToolSearch": return short(i.query);
    case "Skill": return short(i.skill);
    case "Agent": case "Task": return short(i.description);
    case "TodoWrite": return "úkoly";
  }
  const m = /^mcp__(.+?)__(.+)$/.exec(name ?? "");
  if (m) return `${m[1].replace(/^claude_ai_/, "")} · ${m[2]}`;
  return short(i.description ?? i.path ?? i.url ?? "");
}

export function windowOf(model) {
  const m = model ?? "";
  if (m.includes("[1m]")) return 1_000_000;
  return SMALL_WINDOW.some((k) => m.includes(k)) ? 200_000 : 1_000_000;
}

/** claude-opus-5-5 -> Opus 5.5 */
export function displayName(model) {
  const m = (model ?? "").replace(/\[.*?\]/g, "").replace(/^claude-/, "").replace(/-\d{8}$/, "");
  const [family, ...version] = m.split("-");
  if (!family) return model ?? "";
  return family[0].toUpperCase() + family.slice(1) + (version.length ? ` ${version.join(".")}` : "");
}

function costOf(model, u, speed) {
  const p = PRICES.find(([k]) => (model ?? "").includes(k));
  if (!p || !u) return 0;
  const [, inp, out, read = inp * 0.1] = p;
  const cc = u.cache_creation ?? {};
  let w1h = cc.ephemeral_1h_input_tokens, w5m = cc.ephemeral_5m_input_tokens;
  if (w1h == null && w5m == null) { w5m = u.cache_creation_input_tokens ?? 0; w1h = 0; }
  const usd = ((u.input_tokens ?? 0) * inp + (u.output_tokens ?? 0) * out + (u.cache_read_input_tokens ?? 0) * read
    + (w5m ?? 0) * inp * 1.25 + (w1h ?? 0) * inp * 2) / 1e6;
  return speed === "fast" ? usd * 2 : usd;
}

const key = (name) => name.replace(/[^A-Za-z0-9]/g, "_");
const serverOf = (tool) => /^mcp__(.+?)__/.exec(tool ?? "")?.[1] ?? null;

export function fresh() {
  return {
    tools: new Set(), failed: [], pending: [], pretty: {}, skills: [], skillCount: 0, used: {}, called: new Set(),
    model: null, effort: null, usage: null, cost: 0, last: null, // last: {id, usage, model, speed} of the reply being counted
    actions: [], byId: {}, turn: 0, // actions: {id, name, target, at, turn, error}, the last MAX_ACTIONS
  };
}

function settle(st) {
  if (st.last?.usage) st.cost += costOf(st.last.model, st.last.usage, st.last.speed);
  st.last = null;
}

/** applies one transcript record */
export function apply(st, rec) {
  switch (rec?.type) {
    case "attachment": {
      const a = rec.attachment ?? {};
      if (a.type === "skill_listing") {
        const names = a.names ?? [];
        st.skills = a.isInitial || !st.skills.length ? names : [...new Set([...st.skills, ...names])].sort();
        st.skillCount = a.skillCount || st.skills.length;
      } else if (a.type === "deferred_tools_delta") {
        for (const n of [...(a.addedNames ?? []), ...(a.readdedNames ?? [])]) st.tools.add(n);
        for (const n of a.removedNames ?? []) st.tools.delete(n);
        // Claude Code writes plain names (old) or {name, errorCode} objects (new)
        const names = (list) => (list ?? []).map((s) => s?.name ?? s).filter((s) => typeof s === "string");
        st.failed = names(a.failedMcpServers);
        st.pending = names(a.pendingMcpServers);
      } else if (a.type === "mcp_instructions_delta") {
        for (const n of a.addedNames ?? []) st.pretty[key(n)] = n;
      }
      break;
    }
    case "api-request":
      if ((rec.querySource ?? "repl_main_thread") === "repl_main_thread") {
        st.effort = rec.params?.output_config?.effort ?? st.effort;
        st.model = rec.params?.model ?? st.model;
      }
      break;
    case "user": {
      if (rec.isSidechain) break;
      const content = rec.message?.content;
      const results = Array.isArray(content) ? content.filter((c) => c?.type === "tool_result") : [];
      for (const r of results) {
        const a = st.byId[r.tool_use_id];
        if (a) { a.done = true; a.error = Boolean(r.is_error); }
      }
      if (!results.length && !rec.isMeta && !rec.isCompactSummary) st.turn += 1;
      break;
    }
    case "assistant": {
      const msg = rec.message ?? {};
      const model = msg.model ?? "";
      const u = msg.usage;
      if (u && model && !model.startsWith("<")) {
        if (msg.id !== st.last?.id) settle(st);
        st.last = { id: msg.id, usage: u, model, speed: u.speed };
        if (!rec.isSidechain) {
          st.usage = {
            input: (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0),
            output: u.output_tokens ?? 0,
          };
          st.model = model;
        }
      }
      for (const c of msg.content ?? []) {
        if (c?.type !== "tool_use") continue;
        if (!rec.isSidechain && c.id && !st.byId[c.id]) {
          const detail = c.name === "Bash" || c.name === "PowerShell" ? short(c.input?.description, 120) : "";
          const a = { id: c.id, name: c.name, target: targetOf(c.name, c.input), detail, at: Date.parse(rec.timestamp) || 0, turn: st.turn, error: false, done: false };
          st.actions.push(a);
          st.byId[c.id] = a;
          if (st.actions.length > MAX_ACTIONS) delete st.byId[st.actions.shift().id];
        }
        if (c.name === "Skill") {
          const skill = c.input?.skill ?? "?";
          st.used[skill] = (st.used[skill] ?? 0) + 1;
        } else if (c.name?.startsWith("mcp__")) {
          const s = serverOf(c.name);
          if (s) st.called.add(s);
        }
      }
      break;
    }
  }
}

/** applies the whole lines of a chunk; returns how many characters were used (a half-written last line waits) */
export function feed(st, chunk) {
  const end = chunk.lastIndexOf("\n") + 1;
  for (const line of chunk.slice(0, end).split("\n")) {
    if (!line.trim()) continue;
    try { apply(st, JSON.parse(line)); } catch {}
  }
  return end;
}

function prettyName(st, server) {
  if (st.pretty[key(server)]) return st.pretty[key(server)];
  if (server.startsWith("claude_ai_")) return `claude.ai ${server.slice(10).replace(/_/g, " ")}`;
  const m = /^plugin_([^_]+)_(.+)$/.exec(server);
  return m ? `${m[2]} (${m[1]})` : server;
}

/** {status (shaped like the statusline JSON), mcp, skills} */
export function view(st, sessionId, path) {
  const status = { session_id: sessionId, transcript_path: path, source: "transcript" };
  if (st.model) status.model = { id: st.model, display_name: displayName(st.model) };
  if (st.usage) {
    const size = windowOf(st.model);
    // The auto-compact window isn't in the transcript: no used_percentage here (it would mean something else
    // than Claude Code's); the panel shows the share of the full window and says so.
    status.context_window = { total_input_tokens: st.usage.input, context_window_size: size, source: "transcript" };
  }
  if (st.effort) status.effort = { level: st.effort };
  const cost = st.cost + (st.last?.usage ? costOf(st.last.model, st.last.usage, st.last.speed) : 0);
  if (cost) status.cost = { total_cost_usd: cost, estimated: true };

  const byServer = {};
  for (const tool of st.tools) {
    const s = serverOf(tool);
    if (s) (byServer[s] ??= new Set()).add(tool.split("__").slice(2).join("__"));
  }
  const servers = {};
  // A server offering only its sign-in tools isn't connected yet: it waits for a login.
  for (const [s, names] of Object.entries(byServer)) servers[s] = [...names].every((n) => AUTH_TOOLS.has(n)) ? "auth" : "ok";
  for (const s of st.called) servers[s] ??= "ok";
  for (const s of st.pending) servers[key(s)] = "pending";
  for (const s of st.failed) servers[key(s)] = "failed";
  const order = { failed: 0, pending: 1, ok: 1, auth: 2 };
  const mcp = Object.entries(servers)
    .sort((a, b) => order[a[1]] - order[b[1]] || a[0].toLowerCase().localeCompare(b[0].toLowerCase()))
    .map(([s, state]) => ({ name: prettyName(st, s), state }));
  const turn = st.actions.filter((a) => a.turn === st.turn);
  const actions = { recent: st.actions.slice(-7).reverse(), turn: turn.map((a) => a.name), current: st.turn };
  return { status, mcp, skills: { count: st.skillCount || st.skills.length, names: st.skills, used: st.used }, actions };
}
