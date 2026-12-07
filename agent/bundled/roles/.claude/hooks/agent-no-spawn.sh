#!/usr/bin/env bash
# agent-no-spawn.sh — PreToolUse hook (Bash, PowerShell): agents do not start other agents.
# Agents, sub-agents and testers are started by the orchestrator only. An agent started by Velín has
# CC_ROLE (coder, tester, …); its command that would START claude, agy, pi, codex … or drive
# `velin agent start|send|stop|end` is denied.
# Only the start is denied: the command is split into segments (`;` `&&` `||` `|` `&` brackets, new lines),
# the wrappers (VAR=…, env, exec, nohup, time, timeout N, a path to bash/sh) are peeled off from each,
# and the program with its first arguments is judged. A mention as an argument (`cat notes.md`,
# `rg claude`, `wc -l`, `ls`) is allowed.
# A session without CC_ROLE (the user) and the orchestrator are not limited.
# Velín wires it in with --settings for every agent role.
# The Agent tool (sub-agents) is forbidden by Velín with --disallowedTools.
# Switch: NO_AGENT_GUARD=1 in the environment of the hook process turns it off (set by the orchestrator when it
# starts an agent that repairs the guard itself). It is read from the environment, never from the text of the
# command, so an agent cannot switch it on or off. Default: not set.
set -euo pipefail

[[ "${NO_AGENT_GUARD:-}" == "1" ]] && exit 0

role="${CC_ROLE:-}"
[[ -z "$role" || "$role" == "orchestrator" ]] && exit 0

# Without jq: the command is pulled out of the JSON input with a regular expression.
input="$(cat)"

deny() {
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"You are %s: %s"}}\n' "$role" "$1"
  exit 0
}

msg="agents, sub-agents and testers are started by the orchestrator only. Leave a live test with an agent as NOT VERIFIED and describe it in your report; the orchestrator runs it."

command_re='"command"[[:space:]]*:[[:space:]]*"(([^"\\]|\\.)*)"'
[[ "$input" =~ $command_re ]] || exit 0
command="${BASH_REMATCH[1]}"

# JSON → text: \\ \" \n \r \t.
command="${command//\\\\/$'\x01'}"
command="${command//\\n/$'\n'}"
command="${command//\\r/}"
command="${command//\\t/ }"
command="${command//\\\"/\"}"
command="${command//$'\x01'/\\}"

# Segments: every separator is a new line.
segments="$(printf '%s' "$command" | sed -E 's/&&|\|\||[;|&()`]/\n/g')"

ltrim() { local s="$1"; printf '%s' "${s#"${s%%[![:space:]]*}"}"; }

dq_re='^"([^"]*)"[[:space:]]*(.*)$'
sq_re="^'([^']*)'[[:space:]]*(.*)\$"
word_re='^([^[:space:]]+)[[:space:]]*(.*)$'
assign_re="^[A-Za-z_][A-Za-z0-9_]*=(\"[^\"]*\"|'[^']*'|[^[:space:]]*)[[:space:]]*(.*)\$"
claude_ok_re='^(plugin|--help|-h|--version|-v)([[:space:]]|$)'
pi_re='^(-p|--print|--model|--exclude-tools|--mode)([[:space:]=]|$)'
velin_re='^agent[[:space:]]+(start|send|stop|end)([[:space:]]|$)'

# The program and the rest of a segment: tok = the first word without quotes, base = its name without path and extension.
tok="" rest="" base=""
split_program() {
  local seg="$1"
  tok="" rest=""
  if [[ "$seg" =~ $dq_re || "$seg" =~ $sq_re || "$seg" =~ $word_re ]]; then
    tok="${BASH_REMATCH[1]}"
    rest="${BASH_REMATCH[2]}"
  fi
  tok="${tok%[\"\']}"
  tok="${tok#[\"\']}"
  base="${tok##*[/\\]}"
  base="${base,,}"
  base="${base%.[eE][xX][eE]}"
  base="${base%.cmd}"
  return 0
}

check_segment() {
  local seg="$1" depth="${2:-0}" n opt args
  (( depth > 3 )) && return 0
  for (( n = 0; n < 16; n++ )); do
    seg="$(ltrim "$seg")"
    [[ -z "$seg" ]] && return 0
    if [[ "$seg" =~ $assign_re ]]; then
      seg="${BASH_REMATCH[2]}"
      continue
    fi
    split_program "$seg"
    case "$base" in
      env|exec|command|nohup|time|nice|sudo)
        seg="$rest"
        while [[ "$seg" == -* ]]; do
          [[ "$seg" == *[[:space:]]* ]] || { seg=""; break; }
          seg="$(ltrim "${seg#*[[:space:]]}")"
        done
        ;;
      timeout)
        seg="$rest"
        while [[ "$seg" == -* ]]; do
          [[ "$seg" == *[[:space:]]* ]] || { seg=""; break; }
          seg="$(ltrim "${seg#*[[:space:]]}")"
        done
        # the duration
        [[ "$seg" == *[[:space:]]* ]] && seg="$(ltrim "${seg#*[[:space:]]}")" || seg=""
        ;;
      bash|sh|zsh|dash|ksh)
        args="$rest"
        while [[ "$args" == -* || "$args" == +o* ]]; do
          opt="${args%%[[:space:]]*}"
          if [[ "$args" == *[[:space:]]* ]]; then args="$(ltrim "${args#*[[:space:]]}")"; else args=""; fi
          case "$opt" in
            --*) ;;
            -o|+o) if [[ "$args" == *[[:space:]]* ]]; then args="$(ltrim "${args#*[[:space:]]}")"; else args=""; fi ;;
            -*c*)
              args="${args#[\"\']}"
              check_segment "$args" $(( depth + 1 ))
              return 0
              ;;
            -*n*) return 0 ;; # a syntax check only, nothing runs
          esac
        done
        return 0
        ;;
      claude)
        # `claude plugin …` and the help do not start an agent.
        [[ "$rest" =~ $claude_ok_re ]] && return 0
        deny "$msg"
        ;;
      agy|codex|opencode|copilot|hermes|omp)
        deny "$msg"
        ;;
      pi)
        [[ "$rest" =~ $pi_re ]] && deny "$msg"
        return 0
        ;;
      velin)
        # reading the state through list/read/wait is allowed
        [[ "${rest,,}" =~ $velin_re ]] && deny "$msg"
        return 0
        ;;
      *)
        return 0
        ;;
    esac
  done
  return 0
}

while IFS= read -r segment; do
  check_segment "$segment" 0
done <<<"$segments"
exit 0
