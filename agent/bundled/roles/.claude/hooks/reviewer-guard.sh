#!/usr/bin/env bash
# reviewer-guard.sh — PreToolUse hook (matcher .*): the reviewer reads and never changes anything.
# Active only with CC_ROLE=reviewer (set by Velín); other sessions are not limited.
#   Read / Grep / Glob   allowed (read only)
#   Bash                 only pipelines of: git status|rev-parse|merge-base and git diff|show|log (no --output, no -O;
#                        both --no-ext-diff and --no-textconv required, because a diff driver or textconv of the reviewed
#                        branch would run code the coder controls; the hook denies and tells the reviewer to add them,
#                        it does not rewrite the command), rg grep cat head tail wc ls, sed -n '<N[,M]>p';
#                        no test runs (./mvnw is the coder's file), no unquoted glob * ? [ ] (a planted file named like
#                        an option), no redirection, expansion, background or other command
#   knowledge base, LSP  exactly mcp__knowledge-base__kb_search, kb_read_source, kb_list_collections and LSP (exact names)
#   everything else      Write, Edit, NotebookEdit, Agent, PowerShell, WebFetch, WebSearch, other mcp__* ... denied
# A hook error or unreadable input = deny (fail closed). Needs python3 (python).
# Switch off: NO_REVIEWER_GUARD=1 in the environment of the hook process, never from the text of a command.
set -uo pipefail

[[ "${NO_REVIEWER_GUARD:-}" == "1" ]] && exit 0
[[ "${CC_ROLE:-}" == "reviewer" ]] || exit 0

IFS= read -r -d '' py <<'PY' || true
import json, re, sys

KB_TOOLS = ("mcp__knowledge-base__kb_search", "mcp__knowledge-base__kb_read_source",
            "mcp__knowledge-base__kb_list_collections", "LSP")  # exact match only, no prefix or pattern

ALLOWED = ("Read/Grep/Glob, knowledge base search/read/list and LSP; "
           "Bash only pipelines of git status|rev-parse|merge-base and git diff|show|log with "
           "--no-ext-diff --no-textconv, rg grep cat head tail wc ls, sed -n 'N,Mp'; files named without * ? [ ]; "
           "no writes, no redirection, no network, no test runs")


class Deny(Exception):
    pass


def deny(why):
    raise Deny(why)


class W(str):
    """A word; glob is True when it has an unquoted * ? [ ] (the shell would expand it into file names)."""
    glob = False


def tokenize(s):
    segs, words, cur = [], [], None
    i, n, glob = 0, len(s), False

    def end_word():
        nonlocal cur, glob
        if cur is not None:
            w = W(cur)
            w.glob = glob
            words.append(w)
            cur = None
        glob = False

    def end_seg(strict):
        nonlocal words
        end_word()
        if words:
            segs.append(words)
        elif strict:
            deny("empty command around operator")
        words = []

    while i < n:
        c = s[i]
        if c == "'":
            j = s.find("'", i + 1)
            if j < 0:
                deny("unterminated quote")
            cur = (cur or "") + s[i + 1:j]
            i = j + 1
            continue
        if c == '"':
            i += 1
            buf = ""
            while True:
                if i >= n:
                    deny("unterminated quote")
                d = s[i]
                if d == '"':
                    i += 1
                    break
                if d in "$`\\":
                    deny("expansion or backslash inside double quotes; use single quotes")
                buf += d
                i += 1
            cur = (cur or "") + buf
            continue
        if c in " \t\r":
            end_word()
            i += 1
            continue
        if c in "\n;":
            end_seg(False)
            i += 1
            continue
        if c == "|":
            i += 2 if s[i + 1:i + 2] == "|" else 1
            end_seg(True)
            continue
        if c == "&":
            if s[i + 1:i + 2] != "&":
                deny("background '&'")
            i += 2
            end_seg(True)
            continue
        if c in "<>(){}`$\\!@#":
            deny("forbidden character outside single quotes: " + c)
        if c in "*?[]":
            glob = True
        cur = (cur or "") + c
        i += 1
    end_seg(False)
    return segs


# short_no / short_arg: option letters without / with a value; long_no / long_arg: --options
SPECS = {
    "rg": dict(short_no="inlcvwFosSUaqHNIu", short_arg="egtTABCmdrMjf", digits=False,
               long_no="hidden files count files-with-matches files-without-match ignore-case line-number "
                       "no-line-number no-heading heading with-filename no-filename word-regexp fixed-strings "
                       "only-matching smart-case case-sensitive multiline text invert-match json no-ignore "
                       "no-messages stats count-matches trim vimgrep no-config null".split(),
               long_arg="glob type type-not max-count max-depth context after-context before-context regexp "
                        "replace color sort sortr threads max-columns file".split()),
    "grep": dict(short_no="inrRlcvwFEoHhsaIqLP", short_arg="eAmBCdf", digits=False,
                 long_no="ignore-case line-number recursive dereference-recursive files-with-matches count "
                         "invert-match word-regexp fixed-strings extended-regexp only-matching with-filename "
                         "no-filename no-messages text perl-regexp".split(),
                 long_arg="regexp after-context before-context context max-count include exclude exclude-dir "
                          "binary-files color file".split()),
    "head": dict(short_no="qv", short_arg="nc", digits=True, long_no="quiet silent verbose".split(),
                 long_arg="lines bytes".split()),
    "tail": dict(short_no="qv", short_arg="nc", digits=True, long_no="quiet silent verbose".split(),
                 long_arg="lines bytes".split()),
    "wc": dict(short_no="lwcmL", short_arg="", digits=False, long_no="lines words bytes chars".split(), long_arg=[]),
    "ls": dict(short_no="lahArRtSd1FiL", short_arg="", digits=False, long_no="all human-readable recursive".split(),
               long_arg=[]),
    "cat": dict(short_no="nbsAvET", short_arg="", digits=False, long_no=["number"], long_arg=[]),
}


def chk_generic(cmd, args):
    sp = SPECS[cmd]
    i, rest = 0, False
    while i < len(args):
        a = args[i]
        i += 1
        if rest or a == "-" or not a.startswith("-"):
            continue
        if a == "--":
            rest = True
            continue
        if a.startswith("--"):
            name, eq, _ = a.partition("=")
            if name[2:] in sp["long_no"] and not eq:
                continue
            if name[2:] in sp["long_arg"]:
                if not eq:
                    if i >= len(args):
                        deny(cmd + ": missing value for " + name)
                    i += 1
                continue
            deny(cmd + ": option not allowed: " + name)
        if sp["digits"] and re.fullmatch(r"-\d+", a):
            continue
        j = 1
        while j < len(a):
            ch = a[j]
            if ch in sp["short_no"]:
                j += 1
                continue
            if ch in sp["short_arg"]:
                if not a[j + 1:]:
                    if i >= len(args):
                        deny(cmd + ": missing value for -" + ch)
                    i += 1
                break
            deny(cmd + ": option not allowed: -" + ch)


def chk_sed(args):
    if len(args) < 2 or args[0] != "-n" or not re.fullmatch(r"(\d+|\$)(,(\d+|\$))?p", args[1]):
        deny("sed: only 'sed -n <N[,M]p> [files]' allowed")
    for a in args[2:]:
        if a.startswith("-"):
            deny("sed: no options after the script: " + a)


GIT_SUBS = {"diff", "show", "log", "status", "rev-parse", "merge-base"}


def chk_git(args):
    if args[:1] == ["-C"]:  # a planted nested repo in <dir> could run its core.fsmonitor
        deny("git -C is not allowed: run git in your working directory without -C")
    if not args or args[0] not in GIT_SUBS:
        deny("git: only diff, show, log, status, rev-parse, merge-base (no global options; run git in your cwd)")
    for a in args[1:]:
        # --output writes a file, -O / --open-files-in-pager and --ext-diff / --textconv run programs;
        # git accepts unique abbreviations of long options (--out), so a prefix of those names is denied too
        name = a.partition("=")[0]
        if (a.startswith("--") and len(name) > 3 and any(f.startswith(name) for f in (
                "--output", "--open-files-in-pager", "--ext-diff", "--textconv"))) or re.match(r"-O", a):
            deny("git: option not allowed: " + a)
    # A diff driver or textconv (.gitattributes, git config of the coder's worktree) runs a program the coder chose.
    # The hook does not rewrite commands: the reviewer must pass both flags itself.
    if args[0] in ("diff", "show", "log") and not {"--no-ext-diff", "--no-textconv"} <= set(args[1:]):
        deny("git " + args[0] + " needs both --no-ext-diff and --no-textconv (a diff driver would run code of the "
             "reviewed branch); add them, e.g. git " + args[0] + " --no-ext-diff --no-textconv ...")


def chk_shell(cmdline):
    segs = tokenize(cmdline)
    if not segs:
        deny("empty command")
    for w in segs:
        if any(x.glob for x in w):
            deny("unquoted * ? [ ] would expand into file names (a planted file can be named like an option); name the files")
        name, args = w[0], w[1:]
        low = re.sub(r"\.ex[e]$", "", name.lower())
        if "/" in name or "\\" in name or "=" in name:
            deny("command must be a bare allowlisted name: " + name)
        if low == "git":
            chk_git(args)
        elif low in SPECS:
            chk_generic(low, args)
        elif low == "sed":
            chk_sed(args)
        else:
            deny("command not allowed: " + name)


def decide(data):
    tool = data.get("tool_name") or ""
    if tool in ("Read", "Grep", "Glob") or tool in KB_TOOLS:
        return
    if tool == "Bash":
        chk_shell((data.get("tool_input") or {}).get("command") or "")
        return
    deny("tool not allowed: " + tool)


try:
    decide(json.loads(sys.stdin.read()))
    print("ALLOW")
except Deny as e:
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
                      "permissionDecisionReason": "reviewer is read-only: %s. Allowed: %s." % (e, ALLOWED)}}))
except Exception as e:
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny",
                      "permissionDecisionReason": "reviewer-guard error (fail closed): %r" % (e,)}}))
PY

input="$(cat)"
pybin=python3
command -v python3 >/dev/null 2>&1 || pybin=python
out="$(printf '%s' "$input" | MSYS_NO_PATHCONV=1 MSYS2_ARG_CONV_EXCL='*' PYTHONUTF8=1 "$pybin" -I -c "$py" 2>/dev/null)" || out=""
case "$out" in
  ALLOW) exit 0 ;;
  "") printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny",'\
'"permissionDecisionReason":"reviewer-guard could not run (fail closed): it needs python3 (see the Setup panel of Velín)"}}' ;;
  *) printf '%s\n' "$out" ;;
esac
exit 0
