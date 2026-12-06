#!/usr/bin/env bash
# Claude Code statusline: "<model> · ctx <N>%".
# The Herdr Middle-earth "fellowship" mod reads both off the screen.
# Inside Herdr it also keeps the JSON Claude Code sends here in
# ~/.cache/velin-herdr/status/<terminal>.json for the Velín side panel (velin-herdr).
input=$(cat)
if [ -n "${HC_TERMINAL_ID:-}" ]; then
  dir="${XDG_CACHE_HOME:-$HOME/.cache}/velin-herdr/status"
  mkdir -p "$dir" 2>/dev/null && {
    tmp="$dir/.$HC_TERMINAL_ID.$$"
    printf '%s' "$input" >"$tmp" && mv -f "$tmp" "$dir/$HC_TERMINAL_ID.json"
  } 2>/dev/null
fi
model=$(jq -r '.model.display_name // empty' <<<"$input")
pct=$(jq -r '.context_window.used_percentage // empty | floor' <<<"$input" 2>/dev/null)
out="${model:-Claude}"
[ -n "$pct" ] && out="$out · ctx ${pct}%"
printf '%s' "$out"
