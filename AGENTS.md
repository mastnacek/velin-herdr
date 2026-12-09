# Velín pro Herdr: instrukce pro agenty

Layout a mody pro desktopovou aplikaci [Herdr](https://herdr.dev), které přenášejí okno Velínu do Herdru.
Předloha je **Velín**: <https://github.com/mastnacek/velin> (Java 25 + SWT, lokálně `~/100_projects/velin`).
Velín je zdroj pravdy pro chování, texty a barvy: než něco uděláš, podívej se, jak to dělá on
(`docs/slices/<slice>.md`, `src/main/java/cz/velin/features/<slice>/`) a přenes to věrně.
Co je hotové a jak se instaluje: `README.md`.

## Dokumentace Herdru

API Herdru je v `docs/herdr/` (kopie z nainstalované aplikace, `tools/herdr-docs.sh` ji obnoví):

- `docs/herdr/AGENTS.md`: layouty, volby layoutu, motivy, mody, příkazy, nastavení;
- `docs/herdr/herdr.d.ts`: modul `herdr` (agents, spaces, panes, run, exec, readTextFile, watchFolder, ...);
- `docs/herdr/gpui-kit.d.ts`: UI (`div()`, `svg()`, `image()`, styly, události, animace).

Platí to, co píše nainstalovaná verze v `~/.config/herdr-app/`. Liší-li se, obnov kopii skriptem.
Postup pro práci na modu: skill `.claude/skills/velin-herdr-mod/SKILL.md`.

## Struktura (VSA jako Velín)

```
layouts/velin.json      layout: projekty nahoře, sezení vlevo, terminál uprostřed, boční panel vpravo;
                        volba layoutu jen mezera; ostatní je v dialogu Nastavení Velínu
mods/velin-projects/    horní lišta: projekty (spaces), panely, paleta, ⚙; uplatní motiv (shared/theme.js, auto podle slunce)
mods/velin-centre/      záložky nad středem: Chat, SPAI Kanban, Agenti (přepínají stack center)
mods/velin-settings/    dialog Nastavení Velínu (motiv, vzhled, robot, programy); ukládá shared/settings.js
mods/velin-sessions/    seznam sezení (Velín SessionList) s kontextem v čipech; nahoře robot (features/avatar)
mods/velin-task/        okno se záznamem SPAI úkolu sezení (hover nad řádkem agenta spuštěného s --task; shared/tasks.js)
mods/velin-weather/     okno s předpovědí počasí (čip v velin-centre/features/weather; data api.met.no přes shared/weather.js)
mods/velin-pane/        hlavička sezení: stav, složka, git čip, Zastavit, Ukončit relaci
mods/velin-side/        boční panel: features/sidepanel (akce agenta, limity, info, MCP, skilly)
mods/velin-kanban/     SPAI Kanban jen ke čtení (model/ třídění a filtr, features/board, features/detail)
mods/velin-agents/      stránka Agenti (Velín features/agents): role, identita, spuštění, prompt
mods/velin-history/     dřívější sezení složky a jejich obnovení (agent/history.mjs čte přepisy)
mods/velin-confirm/     potvrzovací dialog
agent/                  bundled/ = kopie souborů rolí Velínu (roles.json, prompty, hooky); velinRepo v settings.json je přebije
                        velin-agent.mjs (Node): vrstvy rolí Velínu, `launch <role>`, `agent start|send|wait|read|stop|end`,
                        `roles`, `prompt`, šablony hc; control-prompt.md pro orchestrátora
shared/                 kód a ikony pro všechny mody (settings.js, theme.js, git.js, roles.js, layout.js, weather.js, icons/); install.sh je kopíruje
                        do shared/ každého modu
themes/velin-*.json     motivy, generuje tools/themes.mjs z palet Velínu (needitovat ručně)
tools/                  themes.mjs, contrast.mjs, robot.mjs, palette.mjs (Node), herdr-docs.sh
claude/                 statusline a hook pro Claude Code (zdroj dat bočního panelu)
```

- Mod s více částmi má `features/<slice>/`; slice nesahá do jiného slicu, čistá pravidla jsou v `model/`,
  `main.js` jen skládá (wiring). Komentáře v kódu anglicky, texty v UI česky (slova Velínu).
- Využij volnost layoutu: ovládání patří tam, kde se věc mění (záložky nad středem, ne tlačítka v seznamu),
  a co Herdr umí sám (přiblížení, paleta příkazů, Nastavení Herdru), se neduplikuje.
- Kód pro více modů patří do `shared/` v kořeni repa, ne do jednoho modu: Herdr nedovolí importovat
  mimo složku modu.

## Pravidla

- **Nečti obrazovku.** Data jsou strukturovaná: statusline JSON (`~/.cache/velin-herdr/status/<terminál>.json`),
  hook nástrojů (`~/.cache/velin-herdr/tool/<terminál>.json`), transkript sezení (`velin-side/features/sidepanel/session.js`: `foreground.pid` → `~/.claude/sessions/<pid>.json`
  → `~/.claude/projects/*/<sessionId>.jsonl`), Herdr API. Mody jsou JavaScript; pomocné programy ne, když stačí
  `readTextFile`, `fs/promises` (`readFile`, `readdir`, `exists`) a `watchFolder`.
- **Barvy jen z motivu.** Používej jména z `theme()`: Herdr (`accent`, `surface`, `chrome`, `selected`,
  `muted`, `dim`, ...) a role Velínu (`velin_ok`, `velin_warn`, `velin_err`, `velin_<druh>` a `_bg`
  pro edit/read/search/run/other, `velin_role_<role>`, `velin_spark` jako druhý akcent). Nikdy hex v modu.
  Vždy s náhradou pro cizí motiv: `t.velin_warn ?? t.blocked`.
- **Přehledné a barevné, ne pouťová atrakce.** Barva jen tam, kde něco znamená (stav, druh, role, akce);
  plochy v barvách motivu. Po změně motivů `node tools/themes.mjs && node tools/contrast.mjs` musí
  skončit „0 pairs below their minimum“.
- **Ovládání a členění musí být vidět na první pohled** (rozhodnutí uživatele, 2026-12-08). Nadpis oddílu,
  rozbalovací řádek, tlačítko nebo stav se nesmí slévat s textem: vlastní plocha (`surface`, `chrome`,
  `selected`) nebo oddělovač, tučné písmo, barva podle významu (stav jako barevný čip, jako `statusColor`
  Kanbanu). `dim` jen na vedlejší údaje (datum, štítky), nikdy na text, který se má číst; ztlumená položka
  zůstává čitelná (`muted`). Ověř to snímkem okna, ne jen kontrolou.
- **Animuj nativně** (`.frames`, `.spin`, `.loop`, `.transition`). Časovač, který překresluje, jen když je
  potřeba a okno je vidět (robot: volba „Plynulý robot“, `window()?.visible`, skrytý panel).
- **Commity** s gitmoji (`✨ feat(scope): …`), push na `main`.

## Záludnosti Herdru (ověřené)

- `cx.spawn` založený v `render` se nespustí (čtení souboru visí): zakládej v `init`, v události nebo v `cx.timer.every`
  z `init` (kanban sleduje projekt časovačem 1 s). `readTextFile(path, undefined)` také nevrátí: druhý argument jen když je.
- `space.folder` je jen místo, kde začínají nové terminály (často `~`), projekt je `cwd` panelů (`panes()`).
- Stack přepíná `run("layout.select", {stack, child})`, zobrazené dítě je `activeChild(layout(), id)` (shared/layout.js);
  reinstalace layoutu vrátí stack na `active` ze souboru.
- `TextView`, `Input`, `InputState` jsou z `"gpui-base"`.
- `child(null)` spadne: `.children([...].filter(Boolean))` nebo `.when(cond, el => ...)`.
- `h_flex` a `v_flex` jsou z `"gpui-base"`, ne z `"gpui-kit"`.
- Import mimo složku modu se odmítne (`resolves outside the application directory`).
- `cx.timer.every` spouštěj v `init`; časovač založený v `render` se nespustil.
- `layout.set` chce celý layout (`jq -c '.theme=…' layouts/velin.json`); neúplný odmítne bez chyby ve status.
- Motiv layoutu má dvě poloviny `{light, dark}`; `app.theme` mění jen polovinu podle světlosti motivu.
  Volba motivu proto nastavuje obě (viz `mods/velin-projects/theme.js`).
- Vlastní klíče v `colors` motivu (`velin_*`) se do `theme()` modů dostanou.
- Běžící mod nečte změny `shared.json` z disku; volby layoutu jsou v `settings.json` pod `layouts.velin`.
- `window()?.visible` je na Waylandu vždy `true`.
- Obrázky se načítají líně: první `herdr-app shot` může být bez nich, vyfoť dvakrát. Velikost snímku se
  mění s oknem, výřezy počítej od okrajů (`-gravity northeast`).
- Volba layoutu (`set`) patchuje uzly podle id: kořen (`terminal_opacity`) i rámeček terminálu
  (`"chat": {"content": {"pane": {"background": null}}}`). Tapeta podle motivu se dává `layout.set`
  v `theme.js` (pozadí kořene), protože `set` volby nezná motiv.
- Vlastní nastavení: `shared/settings.js` (`settings()`, `save(patch)`); soubor
  `~/.config/herdr-app/velin/settings.json` (`writeTextFile` z modu), živě přes `setShared("velin.settings")`.
  Volby layoutu jen na to, co mění uzly a nemá vlastní UI (mezera).
- Mod jako dialog: `openOverlay({mod, kind: "dialog", width, height})`, z CLI `herdr-app do mod.open --name <mod>`.
  `InputState.new()` jen v `init`, pole kreslí `Input.new(state)` (`gpui-base`).
- Agenti: role jsou soubory Velínu (`<velinRepo>/src/main/resources/roles.json`, `~/.velin/roles.json`, `~/.velin/roles/prompts`);
  zapisuje je jen `velin-agent` (mod volá `exec("node", [cli, ...])`). Pomocník z `hc run` dostane vlastní záložku
  `terminal.keep {terminal, place: "tab"}` (zůstane mu `parent`, rodiči přijde `<hc>… exited`); panel jen `place: right|down`.
  `hc get` vrací `status` jako objekt `{app, state, msg}`.
- Herdr má editor kódu s Markdownem: `EditorState.new({language: "markdown"})`, `Editor.new(state)` (`gpui-base`).
- Sprite sheet: `image()` uvnitř `div().overflow_hidden()` posunutý na buňku (robot v `features/avatar`).

## Ověření změny

```sh
bash tools/check.sh                           # syntaxe, všechny tools/*.test.mjs a pravidla kódu (tools/arch.test.mjs:
                                              # VSA, 400 řádků, 140 znaků, žádný hex v modech, gpui-base);
                                              # výjimky s počtem v tools/arch-exceptions.txt, smějí jen klesat;
                                              # pre-commit hook: git config core.hooksPath .githooks
                                              # pre-commit: po změně themes/, themes.mjs, palette.mjs i node tools/contrast.mjs
                                              # commit-msg: první řádek `<gitmoji> typ(scope): text`
                                              # .claude/hooks/repo-guard.mjs (PreToolUse, .claude/settings.json): zpráva agentovi
                                              # na jeden řádek, orchestrátor needituje kód ani cd do worktree, nikdo ručně
                                              # docs/spai a themes/velin-*.json
./install.sh --no-switch                      # zkopíruje a spustí herdr-app check na každý mod
herdr-app status | jq -c .errors              # musí být []
herdr-app shot "$TEMP/claude/…/okno.png"      # snímek okna (dvakrát, viz výše); jen ze složky %TEMP%\claude\
                                              # ho strážce obrázků (cc-data-anonymizer) pustí agentovi ke čtení
node tools/contrast.mjs                       # po změně barev
```
