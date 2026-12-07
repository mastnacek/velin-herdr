# Role options (generated from RoleHelp, do not edit)

Each heading is the roles.json field (hook:* describes one hook and id.* a look: neither is a field). A propose may not set hooks or pluginDirs.

## model
--model: sonnet, opus, haiku, fable, or a full model id (alias forms such as opus[1m] or opusplan work too).
Empty: the default of claude. A mistyped id is not rejected by claude: the first request fails.

## fallbackModels
--fallback-model: models tried in this order when the main one is overloaded or unavailable (comma separated, at most 3).
Auth, billing and rate-limit errors do not switch. Empty: no fallback.

## effort
--effort: low, medium, high, xhigh, max (this session only). A level the model does not support falls back to the highest one below it.
Empty: the default of the model.

## autocompact
--autocompact: the token count at which the conversation is compacted (not a percentage), e.g. 200000 or 500k; at least 100K, at most the context window. 'auto' = claude decides.
The variable CLAUDE_CODE_AUTO_COMPACT_WINDOW overrides it. Empty: not passed.

## promptMode
How the role's prompt reaches claude.
append: --append-system-prompt-file, added to the default system prompt.
replace: --system-prompt-file, replaces it whole (tool guidance and CLAUDE.md handling are then the prompt's job).

## staticPrompt
--exclude-dynamic-system-prompt-sections: moves per-user context (e.g. the location of the auto-memory) from the system prompt to the first message, so the prompt can be cached.
Ignored with the replace prompt mode.

## permissionMode
--permission-mode (empty = default).
default: asks before most edits, commands and network. acceptEdits: file edits and mkdir/touch/mv/cp/rm/sed in the working folders go through. plan: read only until a plan is approved.
auto: a classifier decides. dontAsk: whatever would ask is denied. bypassPermissions is never offered.

## permissionPrompts
--permission-prompts.
host (empty): Velín answers the permission questions.
none: nobody answers, whatever would ask is denied.

## tools
--tools: the built-in tools the agent has at all, e.g. Read, Grep, Glob, Bash; they are also allowed without asking. MCP tools are not affected.
Empty: all tools.

## allowedTools
--allowedTools: rules that run without asking, e.g. Edit or Bash(git status:*) (the :* prefix only at the end; in a compound command every part must match). Does not change which tools exist.
Empty: nothing extra.

## disallowedTools
--disallowedTools: a bare name (Agent) removes the tool; a rule such as Bash(rm *) keeps the tool and denies only matching calls. Deny beats allow.
Empty: nothing forbidden.

## hooks
PreToolUse hooks of Velín, put in with --settings: each runs before a tool call and can block it.
The text in brackets is the matcher: the tools the hook watches (| = list of names, .* = every tool).

## hook:agent-no-spawn
Matcher Bash|PowerShell. Blocks starting other agents (claude, agy, pi, codex... or velin agent start|send|stop|end) by a role that is not the user or the orchestrator. Mentions as an argument are fine.

## hook:orchestrator-only-git
Matcher Bash|PowerShell. Blocks git commit and git push in every role except the orchestrator (and the user's own session).

## hook:kolega-guard
Matcher .* (every tool). The colleague role only reads the session logs of ~/.claude/projects and ~/.pi/agent/sessions; anything else (Write, Edit, WebFetch, mcp__*...) is blocked. An error blocks too.

## hook:reviewer-guard
Matcher .* (every tool). The reviewer only reads: Read/Grep/Glob, read-only git and text commands and at most one focused test; Write, Edit, Agent, WebFetch, mcp__*... are blocked. An error blocks too.

## hook:?
A hook of this name is not in the catalog of Velín: the role keeps the name but the launch fails until the hook exists.

## isolation
Velín preset, not a claude setting by itself.
Normal: nothing added. Safe: --safe-mode (no CLAUDE.md, skills, plugins, hooks, MCP). Restricted: --restricted (no Bash, PowerShell, WebFetch).

## plugins (name: true|false)
Plugins installed for the user, switched on or off for this role in the merged --settings (enabledPlugins). A tick equal to the user's own settings is not saved.

## pluginDirs
--plugin-dir, once per folder: a plugin loaded from a folder for this session (comma separated, ~ is the home).
Empty: none.

## noMcp
--strict-mcp-config with an empty --mcp-config: the agent starts with no MCP servers at all.

## mcpServers
The MCP servers of your own config that this role gets: --strict-mcp-config with --mcp-config made of the ticked ones.
None ticked: claude loads its usual servers.

## settingSources
--setting-sources: which settings files claude reads: user, project, local (comma separated).
None ticked: all three.

## noSlashCommands
--disable-slash-commands: turns off slash commands and skills for the session.

## maxBudgetUsd
--max-budget-usd: the most the session may spend, in US dollars (e.g. 2.5).
Empty: no limit.

## worktree
Velín option: every task of this role gets its own git worktree in .claude/worktrees/<task> on the branch agent/<task>.

## scratch
Velín option: the folder of AGENT_SCRATCH is added to the agent with --add-dir, a place for probes and logs.

## noPersistence
--no-session-persistence: the session is not saved, so it cannot be resumed.

## id.label
The name of the role shown in the lists and the chat.

## id.color
The colour of the role's badge: a swatch or #rrggbb.

## id.icon
The icon of the role's badge. (default): the icon Velín picks for the role.

## id.robot
The robot avatar of the role. (by the role): Velín picks it from the role.
