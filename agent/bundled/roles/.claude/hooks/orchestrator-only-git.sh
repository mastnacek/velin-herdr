#!/usr/bin/env bash
# orchestrator-only-git.sh — PreToolUse hook (Bash, PowerShell): only the orchestrator writes to git.
# Agents started by Velín have CC_ROLE (coder, tester…); every git WRITE they run is denied with an explanation.
# A session without CC_ROLE (the orchestrator, the user) is not limited.
# The command is tokenized (quotes, `;` `&&` `||` `|` `&` brackets, new lines), the wrappers (VAR=…, env, exec, nohup,
# time, timeout N, xargs, sh/bash -c, cmd /c, pwsh -c, shell keywords) are peeled off, git is recognised by its file name
# (git, git.exe, /usr/bin/git, "C:/Program Files/Git/bin/git.exe"), its global options (-C dir, --git-dir …) are skipped
# and the subcommand is judged: only read-only subcommands pass (status diff show log rev-parse merge-base ls-files
# blame grep …; branch/tag/remote/stash/worktree/config only in their list forms). `git -c` is denied (it can run programs).
# A mention as an argument (`rg "git commit" docs`) is allowed. Needs python3 (python); an error = deny (fail closed).
set -uo pipefail

role="${CC_ROLE:-}"
[[ -z "$role" || "$role" == "orchestrator" ]] && exit 0

IFS= read -r -d '' py <<'PY' || true
import json, re, sys

ROLE = sys.argv[1]
MSG = ("only the orchestrator writes to git (commit, push, merge, rebase, reset, checkout, branch, tag, stash, worktree, "
       "config, update-ref …). Read with status, diff, log, show; leave the changes in the working tree and propose "
       "a commit message and any clean-up in your final report.")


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


def judge(w, depth):
    w = list(w)
    for _ in range(40):
        if not w:
            return
        a = w[0]
        if ASSIGN.match(a) or a in KEYWORDS:
            w.pop(0)
            continue
        name = base(a)
        if name == "command" and len(w) > 1 and w[1] in ("-v", "-V"):
            return
        if name in OPTVAL:
            w = skip_opts(w, OPTVAL[name], depth)
        elif name == "timeout":
            w = skip_opts(w, {"-s", "--signal", "-k", "--kill-after"}, depth)[1:]
        elif name == "eval":
            run(" ".join(w[1:]), depth + 1)
            return
        elif name in SHELLS:
            shell(w[1:], depth)
            return
        elif name == "cmd":
            r = [x.lower() for x in w[1:]]
            for k, x in enumerate(r):
                if x in ("/c", "/k"):
                    run(" ".join(w[k + 2:]), depth + 1)
                    break
            return
        elif name in PWSH:
            pwsh(w[1:], depth)
            return
        elif name == "git":
            check_git(w[1:])
            return
        else:
            if "$" in a and any(x in WRITE_WORDS for x in w[1:]):
                deny()
            return


WRITE_WORDS = {"commit", "push", "merge", "rebase", "reset", "checkout", "switch", "restore", "update-ref", "commit-tree",
               "cherry-pick", "revert", "am", "pull", "fetch", "clean", "rm", "mv", "add", "stash", "tag", "branch"}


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
            deny("an encoded PowerShell command cannot be judged")
        if len(o) > 1 and "-command".startswith(o):
            run(" ".join(args[i:]), depth + 1)
            return
        if o in PWSH_VAL:
            i += 1


READ_SUBS = {"status", "diff", "show", "log", "rev-parse", "merge-base", "ls-files", "blame", "grep", "ls-tree", "cat-file",
             "rev-list", "describe", "shortlog", "show-ref", "for-each-ref", "name-rev", "diff-tree", "diff-index",
             "diff-files", "version", "check-ignore", "count-objects", "whatchanged", "var"}


def listing(sub, rest, short_ok, long_ok, long_val):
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


def check_git(args):
    i = 0
    while i < len(args) and args[i].startswith("-"):
        o = args[i]
        i += 1
        if (o.startswith("-c") and not o.startswith("--")) or o.startswith("--config-env") or o.startswith("--exec-path="):
            deny("git -c / --config-env can run programs; only the orchestrator uses them. " + MSG)
        if o in ("-C", "--git-dir", "--work-tree", "--namespace", "--super-prefix"):
            i += 1
    if i >= len(args):
        return
    sub, rest = args[i], args[i + 1:]
    if sub in READ_SUBS:
        for a in rest:
            if re.match(r"--(output|open-files-in-pager)", a) or (sub == "grep" and a.startswith("-O")):
                deny()
        return
    if sub == "branch":
        listing(sub, rest, "avrlq", "list all remotes verbose show-current contains no-contains merged no-merged points-at "
                "sort format abbrev no-abbrev color no-color column no-column ignore-case omit-empty".split(),
                "contains no-contains merged no-merged points-at sort format abbrev".split())
    elif sub == "tag":
        listing(sub, rest, "ln", "list contains no-contains merged no-merged points-at sort format column no-column "
                "ignore-case color no-color".split(), "contains no-contains merged no-merged points-at sort format".split())
    elif sub == "remote":
        if not (all(a in ("-v", "--verbose") for a in rest) or (rest and rest[0] == "get-url")):
            deny()
    elif sub == "stash":
        if not rest or rest[0] not in ("list", "show"):
            deny()
    elif sub == "worktree":
        if not rest or rest[0] != "list":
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
  "") printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"orchestrator-only-git could not run (fail closed): it needs python3"}}' ;;
  *) printf '%s\n' "$out" ;;
esac
exit 0
