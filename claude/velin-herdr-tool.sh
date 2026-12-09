#!/usr/bin/env bash
# Velín for Herdr (velin-herdr): tells the side panel's robot what the agent is doing.
# Claude Code runs it on UserPromptSubmit, PreToolUse, PostToolUse and Stop; inside Herdr it
# writes {"event","tool","agent","kind","wrote","ts"} to ~/.cache/velin-herdr/tool/<terminal>.json. Outside Herdr it does nothing.
# It never blocks or changes anything: it always exits 0 and prints nothing.
[ -n "${HC_TERMINAL_ID:-}" ] || { cat >/dev/null; exit 0; }
input=$(cat)
dir="${XDG_CACHE_HOME:-$HOME/.cache}/velin-herdr/tool"
mkdir -p "$dir" 2>/dev/null || exit 0
# kind (Bash/PowerShell only): the Kolega's work (write wins, its note may quote the others); wrote: carried from our own
# previous file from the first write until the next UserPromptSubmit
prev=$(jq -c . "$dir/$HC_TERMINAL_ID.json" 2>/dev/null || echo null) # a corrupt file counts as none
jq -c --argjson ts "$(date +%s%3N)" --argjson prev "${prev:-null}" '
  (if .tool_name == "Bash" or .tool_name == "PowerShell" then (.tool_input.command // "")
    | if test("\\bspai\\s+(add|log)\\b") then "write" elif test("kolega-read") then "read"
      elif test("\\bspai\\s+(similar|search)\\b|\\b(rg|grep)\\b|\\bsed\\s+-n\\b") then "search" else null end
   else null end) as $kind
  | {event: .hook_event_name, tool: (.tool_name // null), agent: (.agent_id // null), kind: $kind,
     wrote: (if .hook_event_name == "UserPromptSubmit" then false elif $kind == "write" then true else ($prev.wrote // false) end),
     ts: $ts}' \
  <<<"$input" >"$dir/.$HC_TERMINAL_ID.$$" 2>/dev/null \
  && mv -f "$dir/.$HC_TERMINAL_ID.$$" "$dir/$HC_TERMINAL_ID.json" 2>/dev/null
exit 0
