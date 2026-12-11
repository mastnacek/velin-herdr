#!/usr/bin/env bash
# agent-no-spawn.sh — PreToolUse hook (Bash, PowerShell): agents do not start other agents and do not write SPAI.
# Agents, sub-agents and testers are started by the orchestrator only. An agent started by Velín has
# CC_ROLE (coder, tester, …); its command that would START claude, agy, pi, codex … or drive
# `velin agent start|send|stop|end` is denied, and so is every `spai` subcommand that writes (add, set, done, log,
# delete, dep, edit, reindex, check --fix …); only reads pass (show, list, ready, search, similar, status, where, projects,
# check without --fix): SPAI records are kept by the orchestrator.
# Only the start is denied: the command is tokenized (quotes, `;` `&&` `||` `|` `&` brackets, new lines), the wrappers
# (VAR=…, env, exec, nohup, time, timeout N, xargs, sudo, shell keywords then/do/else/elif/{/!, sh/bash -c, eval,
# cmd /c, pwsh/powershell -c, npx/bunx/pnpm dlx) are peeled off from each segment and the rest is judged again;
# an encoded PowerShell command is denied outright. A mention as an argument (`cat notes.md`, `rg claude`, `wc -l`, `ls`)
# is allowed. A session without CC_ROLE (the user) and the orchestrator are not limited.
# Velín wires it in with --settings for every agent role.
# The Agent tool (sub-agents) is forbidden by Velín with --disallowedTools.
# Switch: NO_AGENT_GUARD=1 in the environment of the hook process turns it off (set by the orchestrator when it
# starts an agent that repairs the guard itself). It is read from the environment, never from the text of the
# command, so an agent cannot switch it on or off. Default: not set. Needs python3 (python); an error = deny.
set -uo pipefail

[[ "${NO_AGENT_GUARD:-}" == "1" ]] && exit 0

role="${CC_ROLE:-}"
[[ -z "$role" || "$role" == "orchestrator" ]] && exit 0

IFS= read -r -d '' py <<'PY' || true
import json, re, sys

ROLE = sys.argv[1]
MSG = ("agents, sub-agents and testers are started by the orchestrator only. Leave a live test with an agent as "
       "NOT VERIFIED and describe it in your report; the orchestrator runs it.")
SPAI_MSG = ("SPAI records are kept by the orchestrator only. Reading is fine (spai show|list|ready|search|similar|status|"
            "where|projects|check); put findings and follow-ups in your report.")


class Deny(Exception):
    pass


def deny(why=MSG):
    raise Deny(why)


def tokenize(s, esc):
    """Split into segments of words. esc: a backslash escapes the next char (bash), else it is literal (a Windows path)."""
    segs, words, extra = [], [], []
    cur, i, n = None, 0, len(s)
    while i < n:
        c = s[i]
        if c == "'":
            j = s.find("'", i + 1)
            j = n if j < 0 else j
            cur = (cur or "") + s[i + 1:j]
            i = j + 1
            continue
        if c == '"':
            j, buf = i + 1, ""
            while j < n and s[j] != '"':
                if s[j] == "\\" and esc and j + 1 < n:
                    buf += s[j + 1]
                    j += 2
                    continue
                buf += s[j]
                j += 1
            m = re.search(r"\$\(|`", buf)
            if m:  # a command substitution inside double quotes runs
                extra.append(buf[m.end():])
            cur = (cur or "") + buf
            i = j + 1
            continue
        if c == "\\" and esc and i + 1 < n:
            if s[i + 1] != "\n":
                cur = (cur or "") + s[i + 1]
            i += 2
            continue
        if c in " \t\r\n;&|()`":
            if cur is not None:
                words.append(cur)
                cur = None
            if c in "\n;&|()`" and words:
                segs.append(words)
                words = []
            i += 1
            continue
        cur = (cur or "") + c
        i += 1
    if cur is not None:
        words.append(cur)
    if words:
        segs.append(words)
    return segs, extra


def base(a):
    b = a.replace("\\", "/").rsplit("/", 1)[-1].lower()
    return re.sub(r"\.(exe|cmd|bat|ps1)$", "", b)


ASSIGN = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*=")
KEYWORDS = {"if", "then", "else", "elif", "fi", "do", "done", "while", "until", "{", "}", "!", "coproc", "function"}
OPTVAL = {
    "env": {"-u", "-C", "--unset", "--chdir"}, "exec": {"-a"}, "command": set(), "nohup": set(), "builtin": set(),
    "nice": {"-n", "--adjustment"}, "sudo": {"-u", "-g", "-h", "-p", "-C", "-D", "-R", "-T", "-U"}, "doas": {"-u"},
    "stdbuf": {"-i", "-o", "-e"}, "ionice": {"-c", "-n", "-p"}, "time": {"-f", "-o"}, "setsid": set(),
    "xargs": {"-I", "-L", "-n", "-P", "-s", "-d", "-E", "-a", "-J", "-R", "-S", "--arg-file", "--delimiter",
              "--max-args", "--max-lines", "--max-procs", "--max-chars", "--eof", "--replace"},
}
SHELLS = {"sh", "bash", "zsh", "dash", "ksh", "ash"}
PWSH = {"pwsh", "powershell", "pwsh-preview"}
PWSH_VAL = {"-executionpolicy", "-ep", "-workingdirectory", "-wd", "-configurationname", "-inputformat", "-if",
            "-outputformat", "-of", "-windowstyle", "-w", "-version", "-v", "-settingsfile", "-psconsolefile"}
# a package name (without scope and version) or a program name that is an agent
AGENTS = {"claude", "claude-code", "agy", "codex", "opencode", "opencode-ai", "copilot", "gemini", "gemini-cli", "hermes",
          "omp", "pi-coding-agent", "oh-my-pi", "pi"}
CLAUDE_OK = {"plugin", "--help", "-h", "--version", "-v"}
PI_OPTS = re.compile(r"^(-p|--print|--model|--exclude-tools|--mode)([=]|$)")
SPAI_READ = {"show", "list", "ready", "search", "similar", "status", "where", "projects", "check"}
SPAI_VAL = {"--project", "--source", "--lang", "--tag", "--status", "--limit", "--after", "--type", "--priority"}
RUNNER_VAL = {"-p", "--package", "-c", "--call", "--registry", "--cache", "--prefix", "-w", "--workspace", "--node-options"}


def skip_opts(w, vals, depth):
    w = w[1:]
    while w and w[0].startswith("-") and w[0] != "-":
        o = w.pop(0)
        if o == "--":
            break
        if o in ("-S", "--split-string") and w:
            run(w.pop(0), depth + 1)
        elif o in vals and w:
            w.pop(0)
    return w


def run(s, depth=0):
    if depth > 6:
        deny("command nesting is too deep to judge")
    for esc in (True, False):
        segs, extra = tokenize(s, esc)
        for w in segs:
            judge(w, depth)
        for e in extra:
            run(e, depth + 1)


def pkg_is_agent(p):
    p = re.sub(r"(?<=.)@[^/@]*$", "", p)  # drop a version
    return p.rsplit("/", 1)[-1].lower() in AGENTS


def runner(w, depth):
    """npx / bunx / pnpm dlx|exec / npm exec / yarn dlx / bun x: judge the packages and the program they run."""
    w = list(w)
    pkgs = []
    while w and w[0].startswith("-") and w[0] != "-":
        o = w.pop(0)
        name, eq, val = o.partition("=")
        if o == "--":
            break
        if name in ("-c", "--call") and (eq or w):
            run(val if eq else w.pop(0), depth + 1)
        elif name in ("-p", "--package"):
            pkgs.append(val if eq else (w.pop(0) if w else ""))
        elif name in RUNNER_VAL and not eq and w:
            w.pop(0)
    if w:
        pkgs.append(w[0])
    if any(pkg_is_agent(p) for p in pkgs):
        deny()
    if w:
        judge(w, depth + 1)


def judge(w, depth):
    w = list(w)
    for _ in range(40):
        if not w:
            return
        a = w[0]
        if ASSIGN.match(a) or a in KEYWORDS:
            w.pop(0)
            continue
        name, rest = base(a), w[1:]
        if name == "command" and rest[:1] in (["-v"], ["-V"]):
            return
        if name in OPTVAL:
            w = skip_opts(w, OPTVAL[name], depth)
        elif name == "timeout":
            w = skip_opts(w, {"-s", "--signal", "-k", "--kill-after"}, depth)[1:]
        elif name == "eval":
            run(" ".join(rest), depth + 1)
            return
        elif name in SHELLS:
            shell(rest, depth)
            return
        elif name == "cmd":
            for k, x in enumerate(rest):
                if x.lower() in ("/c", "/k"):
                    run(" ".join(rest[k + 1:]), depth + 1)
                    break
            return
        elif name in PWSH:
            pwsh(rest, depth)
            return
        elif name in ("npx", "bunx"):
            runner(rest, depth)
            return
        elif name in ("pnpm", "npm", "yarn", "bun") and rest[:1] in (["dlx"], ["exec"], ["x"]):
            runner(rest[1:], depth)
            return
        elif name == "claude":
            if not (rest and rest[0] in CLAUDE_OK):  # `claude plugin …` and the help do not start an agent
                deny()
            return
        elif name in AGENTS - {"claude", "pi"}:
            deny()
        elif name == "pi":
            if rest and PI_OPTS.match(rest[0]):
                deny()
            return
        elif name == "velin":
            if len(rest) > 1 and rest[0].lower() == "agent" and rest[1].lower() in ("start", "send", "stop", "end"):
                deny()
            return
        elif name in ("node", "bun", "deno", "tsx", "python", "python3"):
            if any("claude-code" in x or "@anthropic-ai" in x for x in rest):
                deny()
            return
        elif name == "spai":
            check_spai(rest)
            return
        else:
            return


def check_spai(args):
    i = 0
    while i < len(args):
        a = args[i]
        i += 1
        if a.startswith("-"):
            if a in SPAI_VAL:
                i += 1
            continue
        if a not in SPAI_READ:
            deny(SPAI_MSG)
        if a == "check" and any(x == "--fix" or x.startswith("--fix=") for x in args[i:]):
            deny(SPAI_MSG)
        return


def shell(args, depth):
    i = 0
    while i < len(args) and args[i][:1] in "-+" and args[i] not in ("-", "+"):
        o = args[i]
        i += 1
        if o in ("-o", "+o"):
            i += 1
        elif not o.startswith("--") and "c" in o[1:]:
            if i < len(args):
                run(args[i], depth + 1)
            return


def pwsh(args, depth):
    i = 0
    while i < len(args):
        o = args[i].lower()
        if not o.startswith("-"):
            run(" ".join(args[i:]), depth + 1)
            return
        i += 1
        if o == "-ec" or (len(o) > 1 and "-encodedcommand".startswith(o) and o[:2] == "-e"):
            deny("an encoded PowerShell command cannot be judged. " + MSG)
        if len(o) > 1 and "-command".startswith(o):
            run(" ".join(args[i:]), depth + 1)
            return
        if o in PWSH_VAL:
            i += 1


try:
    ti = (json.loads(sys.stdin.read()).get("tool_input") or {})
    run(ti.get("command") or "")
    print("ALLOW")
except Deny as e:
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
                      "permissionDecisionReason": "You are %s: %s" % (ROLE, e)}}))
except Exception as e:
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
                      "permissionDecisionReason": "agent-no-spawn error (fail closed): %r" % (e,)}}))
PY

input="$(cat)"
pybin=python3
command -v python3 >/dev/null 2>&1 || pybin=python
out="$(printf '%s' "$input" | MSYS_NO_PATHCONV=1 MSYS2_ARG_CONV_EXCL='*' PYTHONUTF8=1 "$pybin" -I -c "$py" "$role" 2>/dev/null)" || out=""
case "$out" in
  ALLOW) exit 0 ;;
  "") printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"agent-no-spawn could not run (fail closed): it needs python3"}}' ;;
  *) printf '%s\n' "$out" ;;
esac
exit 0
