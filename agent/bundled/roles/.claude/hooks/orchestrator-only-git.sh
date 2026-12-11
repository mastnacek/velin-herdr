#!/usr/bin/env bash
# orchestrator-only-git.sh — PreToolUse hook (Bash, PowerShell): only the orchestrator writes to git.
# Agents started by Velín have CC_ROLE (coder, tester…); every git WRITE they run is denied with an explanation.
# A session without CC_ROLE (the orchestrator, the user) is not limited.
# The command is tokenized (quotes, `;` `&&` `||` `|` `&` brackets, new lines; redirects `>f` `2>&1` `<f` are dropped
# wherever they stand), the wrappers (VAR=…, env, exec, nohup, time, timeout N, xargs, find -exec, start, Start-Process,
# iex, sh/bash -c, eval, cmd /c, pwsh -c, shell keywords, a leading { or &) are peeled off and git is recognised by its
# file name (git, the Windows git program, a path ending in /git).
# Its global options (-C dir, --git-dir …) are skipped and the subcommand is
# judged: only read-only subcommands pass (status diff show log rev-parse merge-base ls-files blame grep reflog ls-remote …;
# branch/tag/remote/stash/worktree/config only in their list forms).
# Denied outright for agents: `git -c` (it can run programs), GIT_* variables before git, a command word that the shell
# builds (`$` * ? [ { or a backtick: git${IFS}commit, /usr/bin/g?t, $(which git)), a git without a subcommand after xargs,
# and a shell fed from stdin (`echo '…' | sh`). A mention as an argument (`rg "git commit" docs`) is allowed.
# Needs python3 (python); an error = deny (fail closed).
set -uo pipefail

role="${CC_ROLE:-}"
[[ -z "$role" || "$role" == "orchestrator" ]] && exit 0

IFS= read -r -d '' py <<'PY' || true
import json, re, sys

ROLE = sys.argv[1]
MSG = ("only the orchestrator writes to git (commit, push, merge, rebase, reset, checkout, branch, tag, stash, worktree, "
       "config, update-ref …). Read with status, diff, log, show; leave the changes in the working tree and propose "
       "a commit message and any clean-up in your final report.")
DYN_MSG = ("the command word is built by the shell ($ * ? [ { or a backtick): write the program name literally. " + MSG)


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
            else:  # a group: { git commit; } or &{git commit}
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
STDIN_MSG = "a shell without -c and without a script file reads commands from stdin and cannot be judged. " + MSG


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


def judge(w, depth):
    w = list(w)
    xargs = gitenv = False
    for _ in range(40):
        if not w:
            return
        a = w[0]
        if ASSIGN.match(a):
            gitenv = gitenv or a.startswith("GIT_")
            w.pop(0)
            continue
        if a in KEYWORDS:
            w.pop(0)
            continue
        if (a.glob or a.dyn) and not LAX:
            deny(DYN_MSG)
        name, rest = base(a), w[1:]
        if name == "command" and rest[:1] in (["-v"], ["-V"]):
            return
        if name in OPTVAL:
            xargs = xargs or name == "xargs"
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
        elif name == "git":
            if gitenv:
                deny("GIT_* variables can make git run programs. " + MSG)
            check_git(rest, xargs)
            return
        else:
            return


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


READ_SUBS = {"status", "diff", "show", "log", "rev-parse", "merge-base", "ls-files", "blame", "grep", "ls-tree", "cat-file",
             "rev-list", "describe", "shortlog", "show-ref", "for-each-ref", "name-rev", "diff-tree", "diff-index",
             "diff-files", "version", "check-ignore", "count-objects", "whatchanged", "var", "ls-remote"}


# options that write a file or run a program
BAD_LONG = ("--output", "--open-files-in-pager", "--upload-pack", "--exec")


def listing(rest, short_ok, long_ok, long_val):
    """Only the list form: known options, positionals (patterns) only with --list / -l."""
    lst = any(a == "--list" or (a[:1] == "-" and a[1:2] != "-" and "l" in a[1:]) for a in rest)
    i = 0
    while i < len(rest):
        a = rest[i]
        i += 1
        if a.startswith("--") and a != "--":
            name, eq, _ = a.partition("=")
            if name[2:] not in long_ok:
                deny()
            if name[2:] in long_val and not eq:
                i += 1
        elif a.startswith("-") and a != "-":
            if not all(ch in short_ok or ch.isdigit() for ch in a[1:]):
                deny()
        elif not lst:
            deny()


def check_config(rest):
    flags = {"-l", "-z", "--list", "--get", "--get-all", "--get-regexp", "--get-urlmatch", "--show-origin", "--show-scope",
             "--name-only", "--local", "--global", "--system", "--worktree", "--null", "--includes", "--no-includes",
             "--bool", "--int", "--path", "--default", "--type"}
    reading, i = False, 0
    while i < len(rest):
        a = rest[i]
        i += 1
        if a.startswith("-"):
            name, eq, _ = a.partition("=")
            if name not in flags:
                deny()
            if name in ("--default", "--type") and not eq:
                i += 1
            reading = reading or name in ("-l", "--list", "--get", "--get-all", "--get-regexp", "--get-urlmatch")
        elif not reading:
            deny()
    if not reading:
        deny()


def check_git(args, xargs=False):
    i = 0
    while i < len(args) and args[i].startswith("-"):
        o = args[i]
        i += 1
        if (o.startswith("-c") and not o.startswith("--")) or o.startswith("--config-env") or o.startswith("--exec-path="):
            deny("git -c / --config-env can run programs; only the orchestrator uses them. " + MSG)
        if o in ("-C", "--git-dir", "--work-tree", "--namespace", "--super-prefix"):
            i += 1
    if i >= len(args):
        if xargs:  # xargs adds the subcommand from its input
            deny("git without a subcommand after xargs. " + MSG)
        return
    sub, rest = args[i], args[i + 1:]
    if sub in READ_SUBS:
        for a in rest:
            name = a.partition("=")[0]
            # git accepts unique abbreviations of long options (--out, --upl)
            if (a.startswith("--") and len(name) > 3 and any(f.startswith(name) for f in BAD_LONG)) or \
                    (sub == "grep" and a.startswith("-O")) or (sub == "ls-remote" and a.startswith("-u")):
                deny()
        return
    if xargs:
        deny("git after xargs: the subcommand comes from the input. " + MSG)
    if sub == "branch":
        listing(rest, "avrlq", "list all remotes verbose show-current contains no-contains merged no-merged points-at "
                "sort format abbrev no-abbrev color no-color column no-column ignore-case omit-empty".split(),
                "contains no-contains merged no-merged points-at sort format abbrev".split())
    elif sub == "tag":
        listing(rest, "ln", "list contains no-contains merged no-merged points-at sort format column no-column "
                "ignore-case color no-color".split(), "contains no-contains merged no-merged points-at sort format".split())
    elif sub == "remote":
        if not (all(a in ("-v", "--verbose") for a in rest) or (rest and rest[0] in ("get-url", "show"))):
            deny()
    elif sub == "stash":
        if not rest or rest[0] not in ("list", "show"):
            deny()
    elif sub == "worktree":
        if not rest or rest[0] != "list":
            deny()
    elif sub == "reflog":
        if rest and rest[0] in ("expire", "delete"):
            deny()
    elif sub == "hash-object":
        if any(a == "--write" or (a[:1] == "-" and a[1:2] != "-" and "w" in a[1:]) for a in rest):
            deny()
    elif sub == "symbolic-ref":
        if len([a for a in rest if not a.startswith("-")]) > 1 or any(
                a not in ("-q", "--quiet", "--short", "--no-recurse", "--recurse") and a.startswith("-") for a in rest):
            deny()
    elif sub == "config":
        check_config(rest)
    elif sub == "apply":
        if not any(a in ("--check", "--stat", "--numstat", "--summary") for a in rest) or \
                any(a in ("--index", "--cached", "--3way", "-3", "--apply") for a in rest):
            deny()
    else:
        deny()


try:
    ti = (json.loads(sys.stdin.read()).get("tool_input") or {})
    run(ti.get("command") or "")
    print("ALLOW")
except Deny as e:
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
                      "permissionDecisionReason": "You are %s: %s" % (ROLE, e)}}))
except Exception as e:
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
                      "permissionDecisionReason": "orchestrator-only-git error (fail closed): %r" % (e,)}}))
PY

input="$(cat)"
pybin=python3
command -v python3 >/dev/null 2>&1 || pybin=python
out="$(printf '%s' "$input" | MSYS_NO_PATHCONV=1 MSYS2_ARG_CONV_EXCL='*' PYTHONUTF8=1 "$pybin" -I -c "$py" "$role" 2>/dev/null)" || out=""
case "$out" in
  ALLOW) exit 0 ;;
  "") printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny",'\
'"permissionDecisionReason":"orchestrator-only-git could not run (fail closed): it needs python3"}}' ;;
  *) printf '%s\n' "$out" ;;
esac
exit 0
