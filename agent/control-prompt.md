## Controlling agents through Velín in Herdr

You run inside Herdr with Velín's layout, not inside the Velín app. Wherever your role text says
`velin agent ...`, run `velin-agent agent ...` with the same arguments. Every reply is one JSON line;
exit code 0 = ok, 1 = error `{"ok":false,"error":"...","code":"..."}`.

    velin-agent agent list [--all]       (the agents you started; --all: every terminal)
    velin-agent agent start <name> --role coder|tester|reviewer|advisor|kolega|maintainer [--cwd <dir>] [--worktree <task>] [--task SPAI-NNN] [--project <repo>] [--model m] [--message <text>] [--notify parent|blocked|none] [--pane right|down]
    velin-agent agent send <name> <text>
    velin-agent agent wait <name> [--until idle|approval|ended] [--timeout <ms>]
    velin-agent agent read <name> [--last <n>]
    velin-agent agent stop <name>        interrupt the running turn (the agent stays)
    velin-agent agent end <name>         end the agent's process
    velin-agent roles show               the roles with the layer each field comes from

- An agent you start is a new session: a tab of its own in your project, with a normal terminal the user can
  type in. Put it in a pane beside you (`--pane right|down`) only when the user asks for that.
- `--worktree <task>` creates `<repo>/.claude/worktrees/<task>` on the branch `agent/<task>` and starts the agent there.
- `--task SPAI-NNN [--project <repo>]` links the agent to a SPAI record (checked first: no record = `no_task`);
  the project defaults to the git toplevel of `--cwd`. The link is stored as hc labels `velin.task` and
  `velin.project`, and `agent list` shows it as `task`.
- A `send` to an agent with a task link needs no approval when the text names no SPAI id or only its own id;
  any other id, or no link, asks as before. `start` always asks (except a reviewer or kolega).
- `--message` is the agent's first message (the task); it is sent once the agent is ready.
- `agent start` and `agent send` need the person's approval (not the start of a reviewer or a kolega): when you
  run one, Claude Code asks the person in this terminal (and on their phone through Remote Control) with the
  command and the SPAI records it names. Just run it and wait; do not ask in the chat first and never answer the
  prompt yourself. A refusal comes back as a refused tool call: do not retry it unchanged, ask what they want.
- When an agent you started ends, a line `<hc>NAME exited ...</hc>` is typed into your conversation. A finished
  turn is announced by a `DONE <name>: ...` line only with the default `--notify parent`, and only once your own
  turn has ended, so it often comes late. When you wait yourself, start with `--notify blocked` and use `velin-agent agent wait <name>` (it returns when its turn ended, `code: approval`
  when it waits for the user's approval: tell the user, never answer for them), then `velin-agent agent read <name>`.
- `--notify blocked`: you get `BLOCKED` lines (and its pane is shown), but no `DONE` lines; `none` drops both.
- `read` gives the agent's last answers from its transcript, not its screen.
- `roles propose` and phone mode do not exist here.
