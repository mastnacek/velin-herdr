#!/usr/bin/env python3
"""MCP servers and skills of one Claude Code session, read from its transcript JSONL.

Usage: session.py <transcript.jsonl> <cache.json>
Prints one JSON object: {"mcp": [{"name", "state"}], "skills": {"count", "names", "used"}}.

The transcript only grows, so the cache keeps the byte offset read so far and the state built
from it; later runs read only the new lines. Sources (Claude Code's own attachments):
- skill_listing: the skills offered to the model (skillCount, names);
- deferred_tools_delta: tool names added/removed, MCP servers pending or failed;
- mcp_instructions_delta: MCP server display names;
- assistant tool_use: "Skill" calls (used skills) and mcp__<server>__* calls.
"""
import json
import os
import re
import sys

VERSION = 1


def fresh():
    return {"v": VERSION, "offset": 0, "size": 0, "tools": [], "failed": [], "pending": [],
            "pretty": {}, "skills": [], "skillCount": 0, "used": {}, "called": []}


def load(cache):
    try:
        with open(cache, encoding="utf-8") as f:
            st = json.load(f)
        return st if st.get("v") == VERSION else fresh()
    except Exception:
        return fresh()


def server_of(tool):
    m = re.match(r"mcp__(.+?)__", tool or "")
    return m.group(1) if m else None


AUTH_TOOLS = {"authenticate", "complete_authentication"}


def pretty(st, server):
    """The server's display name: from its instructions, else readable from the tool prefix."""
    if key(server) in st["pretty"]:
        return st["pretty"][key(server)]
    if server.startswith("claude_ai_"):
        return "claude.ai " + server[len("claude_ai_"):].replace("_", " ")
    m = re.match(r"plugin_([^_]+)_(.+)", server)
    if m:
        return f"{m.group(2)} ({m.group(1)})"
    return server


def key(name):
    return re.sub(r"[^A-Za-z0-9]", "_", name)


def apply(st, rec, tools):
    t = rec.get("type")
    if t == "attachment":
        a = rec.get("attachment") or {}
        k = a.get("type")
        if k == "skill_listing":
            names = a.get("names") or []
            if a.get("isInitial") or not st["skills"]:
                st["skills"] = names
            else:
                st["skills"] = sorted(set(st["skills"]) | set(names))
            st["skillCount"] = a.get("skillCount") or len(st["skills"])
        elif k == "deferred_tools_delta":
            tools.update(a.get("addedNames") or [])
            tools.update(a.get("readdedNames") or [])
            tools.difference_update(a.get("removedNames") or [])
            st["failed"] = a.get("failedMcpServers") or []
            st["pending"] = a.get("pendingMcpServers") or []
        elif k == "mcp_instructions_delta":
            for n in a.get("addedNames") or []:
                st["pretty"][key(n)] = n
    elif t == "assistant":
        for c in (rec.get("message") or {}).get("content") or []:
            if not isinstance(c, dict) or c.get("type") != "tool_use":
                continue
            name = c.get("name") or ""
            if name == "Skill":
                skill = (c.get("input") or {}).get("skill") or "?"
                st["used"][skill] = st["used"].get(skill, 0) + 1
            elif name.startswith("mcp__"):
                s = server_of(name)
                if s and s not in st["called"]:
                    st["called"].append(s)


def main():
    path, cache = sys.argv[1], sys.argv[2]
    st = load(cache)
    try:
        size = os.path.getsize(path)
    except OSError:
        print(json.dumps({"error": "no transcript"}))
        return
    if size < st["size"]:  # rewritten, start over
        st = fresh()
    tools = set(st["tools"])
    with open(path, "rb") as f:
        f.seek(st["offset"])
        data = f.read()
    end = data.rfind(b"\n") + 1  # only whole lines; a half-written last line waits for the next run
    for line in data[:end].splitlines():
        if not line.strip():
            continue
        try:
            apply(st, json.loads(line), tools)
        except Exception:
            continue
    st["offset"] += end
    st["size"] = size
    st["tools"] = sorted(tools)
    os.makedirs(os.path.dirname(cache), exist_ok=True)
    tmp = cache + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(st, f)
    os.replace(tmp, cache)

    by_server = {}
    for tool in st["tools"]:
        s = server_of(tool)
        if s:
            by_server.setdefault(s, set()).add(tool.split("__", 2)[2] if tool.count("__") >= 2 else tool)
    servers = {}
    for s, names in by_server.items():
        # A server offering only its sign-in tools isn't connected yet: it waits for a login.
        servers[s] = "auth" if names <= AUTH_TOOLS else "ok"
    for s in st["called"]:
        servers.setdefault(s, "ok")
    for s in st["pending"]:
        servers[key(s)] = "pending"
    for s in st["failed"]:
        servers[key(s)] = "failed"
    order = {"failed": 0, "auth": 2, "pending": 1, "ok": 1}
    mcp = [{"name": pretty(st, s), "state": state}
           for s, state in sorted(servers.items(), key=lambda x: (order[x[1]], x[0].lower()))]
    print(json.dumps({
        "mcp": mcp,
        "skills": {"count": st["skillCount"] or len(st["skills"]), "names": st["skills"], "used": st["used"]},
    }))


if __name__ == "__main__":
    main()
