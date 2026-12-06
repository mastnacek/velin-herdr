#!/usr/bin/env bash
# Velín for Herdr (velin-herdr): tells the side panel's robot what the agent is doing.
# Claude Code runs it on UserPromptSubmit, PreToolUse, PostToolUse and Stop; inside Herdr it
# writes {"event","tool","ts"} to ~/.cache/velin-herdr/tool/<terminal>.json. Outside Herdr it does nothing.
# It never blocks or changes anything: it always exits 0 and prints nothing.
[ -n "${HC_TERMINAL_ID:-}" ] || { cat >/dev/null; exit 0; }
input=$(cat)
dir="${XDG_CACHE_HOME:-$HOME/.cache}/velin-herdr/tool"
mkdir -p "$dir" 2>/dev/null || exit 0
jq -c --argjson ts "$(date +%s%3N)" \
  '{event: .hook_event_name, tool: (.tool_name // null), agent: (.agent_id // null), ts: $ts}' \
  <<<"$input" >"$dir/.$HC_TERMINAL_ID.$$" 2>/dev/null \
  && mv -f "$dir/.$HC_TERMINAL_ID.$$" "$dir/$HC_TERMINAL_ID.json" 2>/dev/null
exit 0
