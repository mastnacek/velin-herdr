// failed/pending MCP servers in the transcript, string and object format: node tools/transcript.test.mjs
import assert from "node:assert/strict";
import { fresh, feed, view } from "../mods/velin-side/features/sidepanel/model/transcript.js";

const line = (a) => JSON.stringify({ type: "attachment", attachment: { type: "deferred_tools_delta", ...a } }) + "\n";
const mcpOf = (a) => {
  const st = fresh();
  feed(st, line(a));
  return view(st, "s", "p").mcp;
};

// new format: objects {name, errorCode}
assert.deepEqual(
  mcpOf({
    failedMcpServers: [{ name: "cc-agent-watchdog", errorCode: "TOOLS_LIST_FAILED" }],
    pendingMcpServers: [{ name: "slow", errorCode: "X" }],
  }),
  [{ name: "cc_agent_watchdog", state: "failed" }, { name: "slow", state: "pending" }],
  "objects",
);

// old format: plain names
assert.deepEqual(
  mcpOf({ failedMcpServers: ["serena"], pendingMcpServers: ["slow"] }),
  [{ name: "serena", state: "failed" }, { name: "slow", state: "pending" }],
  "strings",
);

console.log("transcript: ok");
