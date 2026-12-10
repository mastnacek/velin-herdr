---
type: Todo
title: "Coder brief SPAI-092: a broken or unread settings.json is never overwritten with defaults"
timestamp: 2026-12-10 19:40:37
status: done
source: claude-code
tags: [agent, coder, settings]
facets:
  project: velin-herdr
  project_path: D:/01_programovani/velin-herdr
spai_symbol: 'x'
lang: en
title_cs: "Stručný popis pro SPAI-092: poškozený nebo nečitelný soubor settings.json není nikdy přepsán výchozím nastavením"
done_evidence: "ed533bb (382e7ab), bash tools/check.sh exit 0, arch from main ok, install ok, herdr status [], reviewer Approve"
---

# SPAI-158: Coder brief SPAI-092: a broken or unread settings.json is never overwritten with defaults

x Coder brief SPAI-092: a broken or unread settings.json is never overwritten with defaults @velin-herdr :agent:coder:settings:

WORKDIR: D:/01_programovani/velin-herdr/.claude/worktrees/spai-092
ALLOWED_PATHS: shared/settings.js, shared/settings-model.js (new, if needed), mods/velin-settings/main.js, tools/settings.test.mjs (new), tools/arch-exceptions.txt (only to lower a limit)
SCRATCH: WORKDIR/.claude/tmp
GATE: bash tools/check.sh, then ./install.sh --no-switch and herdr-app status | jq -c .errors must print []
HARD_CONSTRAINTS: a line at most 140 characters, a file at most 400 lines (arch R1, R2; mods/velin-settings/main.js has R2=3 and must not grow past it). Herdr pitfalls from AGENTS.md: no cx.spawn or timer created in render, never child(null), theme colours only with a fallback. Do not touch the user's real ~/.config/herdr-app/velin/settings.json: the test uses pure functions on strings. UI text in Czech. No new dependencies. End every background shell before the final report. No git writes, no spai, no claude -p.

Problem (SPAI-092): shared/settings.js save(patch) builds the new file from settings(), that is DEFAULTS plus what is in shared "velin.settings". load() swallows a JSON parse error and leaves shared empty, and only velin-projects calls load(). So after a typo in settings.json (the file comment invites hand edits), or when the Nastavení dialog saves before load() ran, the next save writes DEFAULTS plus the patch over the user's file: the place, lat/lon, spai path and other hand-set values are lost. Also: lat/lon save on every keystroke as parallel tasks (an older retry can finish last and win), and an empty lat or lon field becomes Number("") = 0 and is saved.

Rule:
- save() bases the new content on the file it has just read, not on shared: next = DEFAULTS, then the file's object, then the patch. A missing or empty file counts as {}.
- When the file has text that does not parse as a JSON object, save() writes nothing and reports the error; shared still shows the patch for this session.
- Saves from one mod run one after another (a promise chain in the module), so a later save never loses to an earlier one.
- The Nastavení dialog ignores a lat or lon field that is empty or only spaces, and shows a refused save as one line in the error colour: "settings.json nejde přečíst (<reason>): oprav soubor ručně, jinak se změna neuloží".

Steps:
1. Tests first in tools/settings.test.mjs for a pure function in shared/settings.js, e.g. nextSettings(fileText, patch) returning { next } or { error }: an empty or missing file, a valid file whose hand-set keys survive a patch of another key, a file with a typo (error, no next), a JSON array or number (error), and a patch overriding a file value. Import only the pure function (shared/settings.js imports herdr: split the pure part so the test can import it without herdr, e.g. into shared/settings-model.js if needed, which is then also in ALLOWED_PATHS). Run it red and keep the output.
2. Implement the rule in save() (and load(): keep its behaviour, but a parse error is remembered for the dialog message if that is the simplest way).
3. The dialog changes (empty lat/lon, refused-save line).
4. Run the test and the GATE.

Report: the red output of step 1, the diff summary, the green test and GATE output, and what you could not verify (the orchestrator checks the dialog live with a copy of the settings file, never by breaking the real one).
Commit proposal: 🐛 fix(settings): a broken or unread settings.json is never overwritten with defaults (SPAI-092)

## Log
- 2026-12-10 19:58 (spai) done: ed533bb (382e7ab), bash tools/check.sh exit 0, arch from main ok, install ok, herdr status [], reviewer Approve
