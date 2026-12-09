// Shared: an agent as Velín's Conversation sees it, from Herdr's agent status and the hook file
// (~/.cache/velin-herdr/tool/<terminal>.json, written by ~/.claude/hooks/velin-herdr-tool.sh). Pure.

// Velín's read tools: the robot reads (in glasses) while the last tool is one of them.
export const READ_TOOLS = new Set(["Read", "Grep", "Glob", "LS", "WebFetch", "WebSearch", "NotebookRead", "ToolSearch"]);
// A tool still "running" after this long without a Post event no longer counts.
const TOOL_STALE = 10 * 60 * 1000;

/**
 * {state, workingMs, lastToolReads, last, tool}: state "starting" | "working" | "approval" | "ready" | "ended",
 * last "error" | "turn_end" | null (the last entry), tool = the tool running now, if any.
 * agent: Herdr's agent (or null), term: its terminal, hook: the parsed hook file, status: the parsed
 * statusline file. An agent that has sent neither yet is starting (Velín: before the first message).
 */
export function conversation(agent, term, hook, status, now = Date.now()) {
  if (!agent) return { state: "ended", workingMs: 0, lastToolReads: false, last: null, tool: null };
  if (!hook && !status && agent.status === "idle") return { state: "starting", workingMs: 0, lastToolReads: false, last: null, tool: null };
  const fresh = hook && now - (hook.ts ?? 0) < TOOL_STALE;
  const toolEvent = fresh && (hook.event === "PreToolUse" || hook.event === "PostToolUse");
  const lastToolReads = Boolean(toolEvent && READ_TOOLS.has(hook.tool));
  const tool = fresh && hook.event === "PreToolUse" ? hook.tool : null;
  const error = term?.status?.state === "error";
  switch (agent.status) {
    case "working": // the turn began when Herdr saw the agent start working
      return { state: "working", workingMs: now - (agent.since ?? now), lastToolReads, last: null, tool };
    case "blocked":
      return { state: "approval", workingMs: 0, lastToolReads, last: null, tool };
    case "done":
    case "idle":
      return { state: "ready", workingMs: 0, lastToolReads, last: error ? "error" : hook?.event === "Stop" || agent.status === "done" ? "turn_end" : null, tool: null };
    default:
      return { state: "starting", workingMs: 0, lastToolReads, last: null, tool: null };
  }
}

/**
 * What the Kolega's turn has done so far: {kind, wrote, blocked}. kind = "read" | "search" | "write" | null, of the last tool
 * of THIS turn (the hook's own "kind" for Bash, else a read tool); wrote = the turn added or logged an insight (hook "wrote");
 * blocked = the nudge that began this turn named an agent waiting for approval (nudge: kolega-nudge.json {reasons, ts}).
 */
export function kolegaMoment(conv, hook, nudge, now = Date.now()) {
  const start = now - conv.workingMs;
  const mine = Boolean(hook) && hook.ts >= start - 2000 && (hook.event === "PreToolUse" || hook.event === "PostToolUse");
  const kind = mine ? hook.kind ?? (READ_TOOLS.has(hook.tool) ? "read" : null) : null;
  const blocked = Boolean(nudge?.reasons?.includes("BLOCKED")) && Math.abs(nudge.ts - start) < 15000;
  return { kind, wrote: Boolean(hook?.wrote), blocked };
}

/** Velín's ToolRules.toolKind: "edit", "read", "search", "run" or "other" */
export function toolKind(name) {
  switch (name) {
    case "Edit": case "Write": case "MultiEdit": case "NotebookEdit": return "edit";
    case "Read": case "NotebookRead": case "LS": return "read";
    case "Grep": case "Glob": case "ToolSearch": case "WebSearch": case "WebFetch": return "search";
    case "Bash": case "PowerShell": case "BashOutput": case "KillShell": return "run";
    default: return "other";
  }
}

/** Velín's ToolRules.kindLabel */
export const KIND_LABEL = { edit: "ÚPRAVA", read: "ČTENÍ", search: "HLEDÁNÍ", run: "PŘÍKAZ", other: "NÁSTROJ" };

/** The agent the window shows: the focused pane's, else the shown tab's (its focused one, else its first). */
export function shownAgent(all, focusedNow, spaceList) {
  const byAddress = focusedNow?.agent ? all.find((a) => a.address === focusedNow.agent) : null;
  if (byAddress && byAddress.tab === focusedNow?.tab) return byAddress;
  const tab = spaceList.find((s) => s.active)?.tabs.find((t) => t.active);
  return all.find((a) => a.tab === tab?.id && a.focused) ?? all.find((a) => a.tab === tab?.id) ?? null;
}
