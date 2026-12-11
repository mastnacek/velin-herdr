#!/usr/bin/env bash
# agent-no-spawn.sh — PreToolUse hook (Bash, PowerShell): agents do not start other agents and do not write SPAI.
# Agents, sub-agents and testers are started by the orchestrator only. An agent started by Velín has
# CC_ROLE (coder, tester, …); its command that would START claude, agy, pi, codex, aider … or drive
# `velin agent start|send|stop|end` / `velin-agent launch` is denied, and so is every `spai` subcommand that writes
# (add, set, done, log, delete, dep, edit, reindex, check --fix …); only reads pass (show, list, ready, search, similar,
# status, where, projects, check without --fix): SPAI records are kept by the orchestrator.
# Only the start is denied: the command is tokenized (quotes, `;` `&&` `||` `|` `&` brackets, new lines; redirects
# `>f` `2>&1` `<f` are dropped wherever they stand), the wrappers (VAR=…, env, exec, nohup, time, timeout N, xargs,
# find -exec, start, Start-Process, iex, hc run, sudo, shell keywords then/do/else/elif/{/!, a leading { or &, sh/bash -c,
# eval, cmd /c, pwsh/powershell -c, npx/bunx/pnpx/pnpm dlx) are peeled off from each segment and the rest is judged again.
# `velin-agent automode on|off` is denied too (the user's approvals switch); `automode status` passes.
# Denied outright: an encoded PowerShell command, a shell fed from stdin (`echo '…' | sh`), a command word that the shell
# builds (`$` * ? [ { or a backtick: cla*de, $(which claude)), an interpreter -c/-e whose code names an agent program.
# A mention as an argument (`cat notes.md`, `rg claude`, `wc -l`, `ls`) is allowed.
# Also denied: a command that clears or changes CC_ROLE (env -u/-i, unset, CC_ROLE=…, export, Remove-Item Env:CC_ROLE,
# $env:CC_ROLE =, SetEnvironmentVariable): the git hooks of SPAI-168 read it, this is their cheap second layer.
# A session without CC_ROLE (the user) and the orchestrator are not limited.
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
DYN_MSG = "the command word is built by the shell ($ * ? [ { or a backtick): write the program name literally. " + MSG
SPAI_MSG = ("SPAI records are kept by the orchestrator only. Reading is fine (spai show|list|ready|search|similar|status|"
            "where|projects|check); put findings and follow-ups in your report.")
STDIN_MSG = "a shell without -c and without a script file reads commands from stdin and cannot be judged. " + MSG


class Deny(Exception):
    pass


def deny(why=MSG):
    raise Deny(why)


class W(str):
    """A word. glob: an unquoted * ? [ ]; dyn: a $ expansion, a command substitution, a backtick or a brace list."""
    glob = False
    dyn = False


def close_paren(s, j):
    """The index after the parenthesis that closes a group opened just before s[j]."""
    depth = 1
    while j < len(s) and depth:
        depth += (s[j] == "(") - (s[j] == ")")
        j += 1
    return j


def subs(t):
    """The commands inside the $( ) and backtick substitutions of a text (what the shell runs while expanding it)."""
    out, i = [], 0
    while i < len(t):
        if t[i] == "$" and t[i + 1:i + 2] == "(":
            j = close_paren(t, i + 2)
            out.append(t[i + 2:j - 1 if t[j - 1:j] == ")" else j])
            i = j
        elif t[i] == "`":
            j = t.find("`", i + 1)
            j = len(t) if j < 0 else j
            out.append(t[i + 1:j])
            i = j + 1
        else:
            i += 1
    return out


def unsingle(t):
    """The text without its single-quoted segments (nothing is expanded inside them)."""
    out, i = "", 0
    while i < len(t):
        if t[i] == "'":
            j = t.find("'", i + 1)
            i = len(t) if j < 0 else j + 1
        else:
            out += t[i]
            i += 1
    return out


def tokenize(s, mode):
    """Words by segments, plus the texts of command substitutions. mode: bash (a backslash escapes), lit (a backslash is
    a path char), ps (a backtick escapes; backtick + new line continues the line)."""
    esc, ps = mode == "bash", mode == "ps"
    segs, words, extra, hd, bodies = [], [], [], [], []
    cur, glob, dyn, i, n = None, False, False, 0, len(s)

    def put(t):
        nonlocal cur
        cur = (cur or "") + t

    def end_word():
        nonlocal cur, glob, dyn
        if cur is not None:
            w = W(cur)
            w.glob, w.dyn = glob and cur not in ("[", "[[", "]", "]]"), dyn  # the test words are not globs
            words.append(w)
        cur, glob, dyn = None, False, False

    def end_seg():
        nonlocal words
        end_word()
        if words:
            segs.append(words)
        words = []

    while i < n:
        c = s[i]
        if c == "'":
            j = s.find("'", i + 1)
            j = n if j < 0 else j
            put(s[i + 1:j])
            i = j + 1
            continue
        if c == '"':
            j, buf = i + 1, ""
            while j < n and s[j] != '"':
                if (esc and s[j] == "\\" or ps and s[j] == "`") and j + 1 < n:
                    buf += s[j + 1]
                    j += 2
                    continue
                buf += s[j]
                j += 1
            if "$" in buf or "`" in buf:
                dyn = True
                extra.extend(subs(buf))
            put(buf)
            i = j + 1
            continue
        if c == "\\" and esc and i + 1 < n:
            if s[i + 1] != "\n":
                put(s[i + 1])
            i += 2
            continue
        if c == "`" and ps and i + 1 < n:
            if s[i + 1] in "\r\n":
                end_word()
                i += 3 if s[i + 1:i + 3] == "\r\n" else 2
            else:
                put(s[i + 1])
                i += 2
            continue
        if c == "`":
            j = s.find("`", i + 1)
            j = n if j < 0 else j
            extra.append(s[i + 1:j])
            dyn = True
            put("")
            i = j + 1
            continue
        if c == "$" and s[i + 1:i + 2] == "(":
            j = close_paren(s, i + 2)
            extra.append(s[i + 2:j - 1 if s[j - 1:j] == ")" else j])
            dyn = True
            put("")
            i = j
            continue
        if c == "#" and cur is None:  # a comment runs to the end of the line
            while i < n and s[i] != "\n":
                i += 1
            continue
        if c == "(" and s[i + 1:i + 2] == "(" and cur is None:  # ((arithmetic)): no commands, << is a shift
            end_seg()
            j = close_paren(s, i + 1)
            extra.extend(subs(s[i + 2:j]))
            i = j
            continue
        if c in "<>":  # a redirect (and its target) is not a word: >f 2>&1 <<< 'x' &>f
            if cur is not None and cur.isdigit():
                cur = None
            end_word()
            j = i
            while j < n and s[j] in "<>&|":
                j += 1
            op, i = s[i:j], j
            dash = op == "<<" and s[i:i + 1] == "-"
            i += dash
            while i < n and s[i] in " \t":
                i += 1
            start = i
            while i < n and s[i] not in " \t\r\n;&|()<>":
                if s[i] in "'\"`":
                    j = s.find(s[i], i + 1)
                    i = n if j < 0 else j + 1
                elif s[i] == "$" and s[i + 1:i + 2] == "(":
                    i = close_paren(s, i + 2)
                else:
                    i += 1
            target = s[start:i]
            if op == "<<":  # a here-document: the body up to the delimiter line is read at the next new line
                hd.append((re.sub(r"['\"\\]", "", target), dash))
            else:  # the target is expanded unless single-quoted: >"$(cmd)" >`cmd` >'a'"$(cmd)"
                extra.extend(subs(unsingle(target)))
            continue
        if c == "\n":
            end_seg()
            i += 1
            for delim, dash in hd:
                body = []
                while i < n:
                    j = s.find("\n", i)
                    j = n if j < 0 else j
                    line = s[i:j].rstrip("\r")
                    i = j + 1
                    if (line.lstrip("\t") if dash else line) == delim:
                        break
                    body.append(line)
                bodies.append("\n".join(body))  # judged as commands (an over-deny), but see LAX
            hd.clear()
            continue
        if c in " \t\r":
            end_word()
        elif c in ";&|()":
            end_seg()
        elif c == "{" and cur is None:
            j = i
            while j < n and s[j] not in " \t\r\n;&|()":
                j += 1
            if "," in s[i:j] or ".." in s[i:j]:  # a brace list
                dyn = True
                put("{")
            else:  # a group: { claude -p; } or &{claude -p}
                words.append(W("{"))
        elif c == "}" and cur is not None and s[i + 1:i + 2] in ("", " ", "\t", "\r", "\n", ";", "&", "|", ")"):
            end_word()
        else:
            if c in "*?[]":
                glob = True
            if c == "$":
                dyn = True
            put(c)
        i += 1
    end_seg()
    return segs, extra, bodies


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
PS_SP_VAL = {"-workingdirectory", "-wd", "-verb", "-redirectstandardinput", "-redirectstandardoutput",
             "-redirectstandarderror", "-windowstyle", "-credential"}
# a package name (without scope and version) or a program name that is an agent
AGENTS = {"claude", "claude-code", "agy", "codex", "opencode", "opencode-ai", "copilot", "gemini", "gemini-cli", "hermes",
          "omp", "pi-coding-agent", "oh-my-pi", "pi", "cursor-agent", "aider", "goose", "qwen", "qwen-code", "amp"}
# agent names that are safe to look for inside the code of an interpreter (pi, amp, omp are ordinary words there)
AGENT_RE = re.compile(r"(?<![\w-])(claude|codex|agy|opencode|copilot|gemini|hermes|cursor-agent|aider|goose|qwen|"
                      r"velin-agent)(?![\w-]|\.\w)", re.I)
INTERP = {"node", "bun", "deno", "tsx", "python", "python2", "python3", "py", "perl", "ruby", "php"}
EVAL_OPTS = {"-c", "-e", "-E", "-p", "-pe", "-ne", "-r"}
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


LAX = False  # True while judging the body of a here-document: text, so a built command word ($ * ? [ {) is not denied


def run(s, depth=0, lax=False):
    global LAX
    if depth > 6:
        deny("command nesting is too deep to judge")
    old, LAX = LAX, LAX or lax
    for mode in ("bash", "lit", "ps"):
        segs, extra, bodies = tokenize(s, mode)
        for w in segs:
            judge(w, depth)
        for e in extra:
            run(e, depth + 1)
        for b in bodies:
            run(b, depth + 1, True)
    LAX = old


def pkg_is_agent(p):
    p = re.sub(r"(?<=.)@[^/@]*$", "", p)  # drop a version
    return p.rsplit("/", 1)[-1].lower() in AGENTS


def runner(w, depth):
    """npx / bunx / pnpx / pnpm dlx|exec / npm exec / yarn dlx / bun x: judge the packages and the program they run."""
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


PS_ENV_CMDS = {"remove-item", "ri", "rm", "del", "erase", "set-item", "si", "clear-item", "ci", "new-item", "ni"}
ROLE_MSG = ("CC_ROLE marks you as an agent (git hooks and guards read it): do not clear or change it. "
            "Git refuses agents changes to main, tags and pushes; leave that to the orchestrator.")


def role_guard(w):
    """Second layer next to the git hooks: deny a command that clears or changes CC_ROLE."""
    a, rest, name = w[0], w[1:], base(w[0])
    if a.startswith("CC_ROLE=") or re.match(r"(?i)^\$\{?env:cc_role", a):
        deny(ROLE_MSG)
    if name in ("unset", "unsetenv") and "CC_ROLE" in rest:
        deny(ROLE_MSG)
    if name in ("export", "declare", "typeset", "readonly", "local") and any(x.startswith("CC_ROLE=") for x in rest):
        deny(ROLE_MSG)
    if name in PS_ENV_CMDS and any(re.match(r"(?i)^env:cc_role$", x) for x in rest):
        deny(ROLE_MSG)
    if name == "env":
        for k, o in enumerate(rest):
            if not o.startswith("-"):
                break
            if o in ("-", "-i", "--ignore-environment") or o == "-u" and rest[k + 1:k + 2] == ["CC_ROLE"] or \
                    o in ("-uCC_ROLE", "--unset=CC_ROLE") or o == "--unset" and rest[k + 1:k + 2] == ["CC_ROLE"]:
                deny(ROLE_MSG)


def judge(w, depth):
    w = list(w)
    for _ in range(40):
        if not w:
            return
        a = w[0]
        role_guard(w)
        if ASSIGN.match(a) or a in KEYWORDS:
            w.pop(0)
            continue
        if (a.glob or a.dyn) and not LAX:
            deny(DYN_MSG)
        name, rest = base(a), w[1:]
        if name == "command" and rest[:1] in (["-v"], ["-V"]):
            return
        if name in OPTVAL:
            w = skip_opts(w, OPTVAL[name], depth)
        elif name == "timeout":
            w = skip_opts(w, {"-s", "--signal", "-k", "--kill-after"}, depth)[1:]
        elif name in ("eval", "iex", "invoke-expression"):
            run(" ".join(rest), depth + 1)
            return
        elif name in SHELLS:
            shell(rest, depth)
            return
        elif name == "cmd":
            for k, x in enumerate(rest):
                if x.lower() in ("/c", "/k"):
                    run(" ".join(rest[k + 1:]), depth + 1)
                    return
            deny(STDIN_MSG)
        elif name in PWSH:
            pwsh(rest, depth)
            return
        elif name == "find":
            find(rest, depth)
            return
        elif name == "start":
            r = list(rest)
            while r and r[0].startswith("/"):
                r.pop(0)
            judge(r, depth + 1)
            judge(r[1:], depth + 1)  # the first word may be the window title
            return
        elif name in ("start-process", "saps"):
            start_process(rest, depth)
            return
        elif name in ("npx", "bunx", "pnpx"):
            runner(rest, depth)
            return
        elif name in ("pnpm", "npm", "yarn", "bun") and rest[:1] in (["dlx"], ["exec"], ["x"]):
            runner(rest[1:], depth)
            return
        elif name == "hc" and rest[:1] == ["run"]:
            r, cands = list(rest[1:]), []
            while r and r[0].startswith("-"):
                r.pop(0)
                cands.append(list(r[1:]))  # the option may have taken a value
            for c in cands + [r]:
                judge(c, depth + 1)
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
        elif name == "velin" or name.startswith("velin-agent"):
            if name == "velin" and rest[:1] != ["agent"]:
                return
            r = rest[1:] if rest[:1] == ["agent"] else rest
            if r[:1] and r[0].lower() in ("start", "send", "stop", "end", "launch"):
                deny()
            if r[:1] and r[0].lower() == "automode" and any(x.lower() in ("on", "off") for x in r[1:]):
                deny("automode is the user's switch (approvals): agents may read it (automode status), not change it.")
            return
        elif name in INTERP:
            interpreter(rest, depth)
            return
        elif name == "spai":
            check_spai(rest)
            return
        else:
            return


def interpreter(rest, depth):
    for k, x in enumerate(rest):
        if base(x).startswith("velin-agent"):  # node agent/velin-agent.mjs launch …
            judge(rest[k:], depth + 1)
            break
    if any("claude-code" in x or "@anthropic-ai" in x for x in rest):
        deny()
    if any(x in EVAL_OPTS or x.startswith("--eval") for x in rest) and \
            any(AGENT_RE.search(x) for x in rest if not x.startswith("-")):
        deny("the code names an agent program. " + MSG)


def find(args, depth):
    k = 0
    while k < len(args):
        if args[k] in ("-exec", "-execdir", "-ok", "-okdir"):
            e = k + 1
            while e < len(args) and args[e] not in (";", "+"):
                e += 1
            judge(args[k + 1:e], depth + 1)
            k = e
        k += 1


def start_process(args, depth):
    prog, argl, k = None, [], 0
    while k < len(args):
        o = args[k].lower()
        k += 1
        if o in ("-filepath", "-fp") and k < len(args):
            prog = args[k]
            k += 1
        elif o in ("-argumentlist", "-args") and k < len(args):
            argl.append(args[k])
            k += 1
        elif o in PS_SP_VAL:
            k += 1
        elif o.startswith("-"):
            continue
        elif prog is None:
            prog = args[k - 1]
        else:
            argl.append(args[k - 1])
    if prog:
        run(prog + " " + " ".join(argl).replace(",", " "), depth + 1)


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
    i, stdin = 0, False
    while i < len(args):
        o = args[i]
        if o in ("--version", "--help"):
            return
        if o == "--":
            i += 1
            continue
        if o == "-":  # read the commands from stdin
            stdin = True
            i += 1
            continue
        if o == "" or o[0] not in "-+" or o == "+":
            if stdin:
                break
            return  # a script file
        i += 1
        if o in ("-o", "+o", "-O", "+O", "--rcfile", "--init-file"):
            i += 1
        elif not o.startswith("--"):
            if "c" in o[1:]:
                if i < len(args):
                    run(args[i], depth + 1)
                return
            stdin = stdin or "s" in o[1:]
    deny(STDIN_MSG)


def pwsh(args, depth):
    i = 0
    while i < len(args):
        o = args[i].lower()
        if not o.startswith("-"):
            run(" ".join(args[i:]), depth + 1)
            return
        i += 1
        if o in ("--version", "--help", "-help", "-h", "-?") or (o in ("-v", "-version") and i >= len(args)):
            return
        if o == "-ec" or (len(o) > 1 and "-encodedcommand".startswith(o) and o[:2] == "-e"):
            deny("an encoded PowerShell command cannot be judged. " + MSG)
        if len(o) > 1 and "-command".startswith(o):
            if " ".join(args[i:]).strip() in ("", "-"):
                deny(STDIN_MSG)
            run(" ".join(args[i:]), depth + 1)
            return
        if o in ("-file", "-f"):
            return
        if o in PWSH_VAL:
            i += 1
    deny(STDIN_MSG)


try:
    ti = (json.loads(sys.stdin.read()).get("tool_input") or {})
    if re.search(r"(?i)SetEnvironmentVariable\W+CC_ROLE", ti.get("command") or ""):
        deny(ROLE_MSG)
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
  "") printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny",'\
'"permissionDecisionReason":"agent-no-spawn could not run (fail closed): it needs python3"}}' ;;
  *) printf '%s\n' "$out" ;;
esac
exit 0
