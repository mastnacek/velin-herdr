# Velín pro Herdr

@AGENTS.md

## Orchestrace: jak tu pracuji s agenty

Převzato z role orchestrátora Velínu (`prompts/orchestrator.md`, kopie v `agent/bundled/roles/prompts/`),
upraveno pro Herdr. Platí pro každou relaci, která v tomto repu mění kód.

### Kdo co dělá

- **Orchestrátor (já, relace s uživatelem)** řídí agenty a je jediný, kdo commituje, slučuje, pushuje, zapisuje
  SPAI a spouští ostré zkoušky. **Triviální změnu kódu udělám sám** (uživatel, 2026-12-10, místo pravidla
  z 2026-12-04): pár řádků bez nové logiky (žádná větev, smyčka, parser, bezpečnostní pravidlo), na `main`, s gate,
  `install.sh` a snímkem, když jde o vzhled. Všechno ostatní jde coderovi. Dále dělám dokumenty, instrukce, SPAI
  a ověřování.
- **coder** (Sonnet) píše kód a testy. U chyby nejdřív reprodukční test a jeho červený výstup, potom oprava.
- **tester** (Haiku) jen spouští testy, gate a scénáře, testy nepíše.
- **reviewer** (Sonnet) čte commitnutý diff a hlásí nálezy, neopravuje.
- **advisor** (Fable) radí, spouštím ho jen po souhlasu uživatele (těžko změnitelné rozhraní, bezpečnostní kód,
  problém, který coder dvakrát nezvládl).
- **kolega** se spouští sám s orchestrátorem a posílá řádky `INSIGHT SPAI-NNN @<projekt>`. Každou posoudím: buď podle ní
  jednám, nebo řeknu, proč ne. `@<projekt>` je backlog záznamu: `@jaroslav` = domovský backlog
  (`spai show SPAI-NNN --project C:/Users/jaroslav --json`), ne `docs/spai` tohoto repa.
- Najednou nejvýš jeden coder, jeden tester a jeden kolega na projekt. Agenti nesmějí zapisovat do gitu, spouštět
  `claude -p` ani psát SPAI (hooky to vynucují): takové kroky nedávám do zadání, dělám je sám.

### Nástroje

`velin-agent` (na PATH, spouští `~/.config/herdr-app/velin/agent/velin-agent.mjs`; role bere z Velína nebo z
`agent/bundled`):

```
velin-agent agent start <jméno> --role coder|tester|reviewer|advisor [--cwd <repo>] [--worktree <úkol>] [--model m] [--message "<jednořádkový text>"]
velin-agent agent send|wait|read|stop|end <jméno> ...
```

- Zprávu (`--message`, `send`) píšu na **jeden řádek**.
- Agenty, na které čekám sám (`hc wait`, `agent read`), spouštím s `--notify blocked`: přijde jen `BLOCKED` a přepnutí
  na jeho záložku, žádné opožděné `DONE`. `--project` vždy jako absolutní cestu (štítek `velin.project` čte popup úkolu).
- Agent dostane vlastní záložku. Po dokončení tahu mi přijde řádek `DONE <jméno>: ...`, při čekání na schválení
  `BLOCKED <jméno>: ...`. Na schválení za agenta neodpovídám, ukážu ho uživateli.
- `agent read <jméno>` čte odpověď z přepisu, ne z obrazovky.
- `--task SPAI-NNN [--project <repo>]` připojí agenta k záznamu SPAI (štítky hc `velin.task`, `velin.project`; `agent list` ukáže `task`).
  `send` takovému agentovi se text bez cizího SPAI id neschvaluje, `start` se schvaluje vždy.

### Zadání

- Zadání je záznam SPAI v backlogu tohoto repa (`docs/spai`, vede se přes skill `spai`, soubory ručně nepíšu):
  `spai add` anglicky se štítkem `:agent:coder:` (nebo `:agent:tester:`), jako **vlastní záznam, ne `spai log`**:
  `spai add` k záznamu doplní český překlad (`spai show`, pole `body_cs`) a ten ukazuji uživateli ke schválení
  (jako to ukazoval Velín); log se nepřekládá. Agent dostane anglický originál. Záznam úkolu mi nesmí zůstat
  závislý na zadání (`--after` nepoužívám, nebo ho po zápisu odeberu přes `spai dep ... --remove`). V těle hlavička `WORKDIR`,
  `ALLOWED_PATHS`, `GATE`, `HARD_CONSTRAINTS`, očíslované kroky, očekávaná zpráva a návrh commitu. `GATE` codera
  je jen `bash tools/check.sh` a `herdr-app check <mod>`; `./install.sh` ani snímek okna coder nespouští: nainstaluje
  neschválený kód do Herdru uživatele (postřeh SPAI-193 @jaroslav). Instaluji já po sloučení, vzhled ověřím snímkem
  potom; náhled větve v odděleném okně je SPAI-136. Kritérium
  hotovo musí být splnitelné v rozsahu úkolu, známé chyby cizích úkolů se uvedou jako výjimky. `ALLOWED_PATHS`
  změny kódu vždy obsahuje i `tools/arch-exceptions.txt (only to lower a limit)`: gate vyžaduje snížit výjimku,
  když soubor zkrátí. `HARD_CONSTRAINTS` vždy uvádí pravidla kódu: řádek nejvýš 140 znaků, soubor nejvýš 400 řádků
  (arch R1, R2; coder se je jinak dozví až z gate), a „end every background shell before
  the final report“: běžící shell drží stav `working` a `agent wait` pak nedoběhne. Duplicita (kód 3):
  ukážu kandidáty uživateli, `--force` jen s jeho souhlasem. Výjimka (uživatel, 2026-12-09): zadání se štítkem
  `:agent:`, jehož jediný kandidát je úkol, pro který je zadání psané, zapíšu s `--force` bez ptaní.
- Agent dostane jen odkaz, na jednom řádku: `--message "Read SPAI-NNN @velin-herdr (spai show SPAI-NNN --project
  D:/01_programovani/velin-herdr --json) and carry it out fully now."`
- Stav mění jen orchestrátor: `spai set <ID> working` při odeslání, `done --evidence "<commit>, <gate>"` po sloučení,
  `cancelled` s `spai log` při zahození. Výtky a předání zapisuji přes `spai log`. `docs/spai` commituji s kódem.
- **Uživatel schvaluje každé zadání předem:** ukážu celé zadání v odpovědi a počkám na OK, teprve potom spustím
  `agent start`. Totéž platí pro `send`, který mění úkol. Tato relace není role orchestrátor, takže ji Claude Code
  sám nezastaví; schvalovací dotaz (`hook approve`) mají jen orchestrátoři spuštění přes `velin-agent`.
  **Výjimka: automode projektu** (uživatel, 2026-12-11). Hook `UserPromptSubmit` (`velin-agent hook automode`) přidá
  každému tahu řádek `AUTOMODE ON …` nebo `Automode off …`. Při ON zadání ani `start`/`send` neschvaluji předem,
  produktové otázky rozhoduji sám (doporučená možnost) a každé rozhodnutí zapíšu do `spai log`; dál se zastavím u
  `--force`, mazání záznamů SPAI, odstranění worktree se soubory a schvalování nástrojů agentů. Automode zapíná a
  vypíná jen uživatel („A“ v čipu projektu nebo `velin-agent automode on|off`, které se ho vždy zeptá).
- Soubory brány (`tools/check.sh`, `tools/arch.test.mjs`, testy z `main`, `.githooks/`, `.claude/` mimo `tmp/`)
  coder ani tester upravit nesmějí (hook `gate-files`). Povolí-li je zadání v `ALLOWED_PATHS`, zapíšu je
  po založení worktree a před první zprávou coderovi do `<wt>/.claude/allow-gate` (jedna cesta na řádek, git ho
  ignoruje): coder start bez `--message`, `allow-gate`, pak `agent send` se zadáním.
- Úkol dělá coder ve vlastním worktree (`--worktree <úkol>`). Nikdy do worktree nepřecházím příkazem `cd`;
  používám `git -C <worktree>` a absolutní cesty.

### Po `DONE`

1. Přečtu odpověď (`agent read`) a diff (`git -C <wt> diff`), ne celý strom.
2. Gate spouštím sám z hlavního repa (`bash tools/check.sh`, `./install.sh --no-switch`, `herdr-app status | jq -c .errors` musí být `[]`,
   po změně barev `node tools/contrast.mjs`). Případné testy podle `AGENTS.md`.
   Červený běh reprodukčního testu ověřím sám, coderovo tvrzení nestačí: kód z `main` před opravou
   (`git archive <commit> <cesty> | tar -x -C <scratchpad>`) a nový test vedle něj; musí spadnout. Nejde-li to
   (test volá modul, který před opravou nebyl), napíšu to do `spai log` úkolu.
   Větev nesoudí brána, kterou si sama mohla upravit (hodnocení rolí 2026-12-08, doporučení 1):
   - `bash <wt>/tools/check.sh` spustí testy větve, pravidla kódu ale ověří kontrola z `main`:
     `node tools/arch.test.mjs <wt> <wt>/tools/arch-exceptions.txt` (spuštěno z hlavního repa).
   - `git -C <wt> diff --stat main...HEAD -- tools .githooks .claude` ukáže každou změnu brány. Změna
     `tools/check.sh`, `tools/arch.test.mjs`, existujícího testu, `.githooks` nebo `.claude` musí být v zadání;
     jinak ji vrátím coderovi. V `tools/arch-exceptions.txt` smějí čísla jen klesat (`git -C <wt> diff main...HEAD
     -- tools/arch-exceptions.txt`), nový řádek nebo vyšší číslo je nález.
3. Commit na větev agenta (`git -C <wt>`) a diff `git -C <wt> diff main...HEAD` do souboru.
4. Spustím `reviewer` (`--role reviewer --cwd <wt>`), kromě malého diffu bez nové logiky (do ~20 řádků) a bajtově
   shodné kopie už schválené změny (uživatel, 2026-12-10); vynechání napíšu do `spai log`. Hooky, strážci a jiný
   bezpečnostní kód jdou recenzentovi vždy, i malý diff: tam reviewer opakovaně našel skutečné obcházení, které
   gate i sondy pustily. Dostane zadání, soubor s diffem, zprávu codera (jeho
   tvrzení jsou neověřená) a výstupy gate. Generované soubory do diffu nedávám a ve zprávě mu řeknu, ať soubory čte
   nástrojem Read po částech: jeho strážce (`reviewer-guard.sh`) odmítá `cd`, `echo`, `awk`, `cut` i uvozovky.
   Reviewer nic nespustí. U změny hooku nebo strážce mu proto dám i tabulku sond, které jsem spustil já
   (příkazy ze zadání a běžné příkazy codera, každý s výsledkem allow/deny). Další sondy smí vypsat ve zprávě,
   spustím je a výsledek mu pošlu.
5. Každý nález Critical a Important ověřím sám. Platný jde coderovi (`send`), oprava je nový commit navrch a
   jedno opakované review jen otevřených nálezů. Drobnosti zapíšu jen do `spai log` úkolu, nový záznam z nich nezakládám. Při `Approve` jdu dál.
   Po druhém kole oprav codera ukončím a další kolo dá nový coder se zadáním a souborem revize (kontext jinak roste
   ze 40k na 200k, postřeh kolegy SPAI-183 @jaroslav). Gate codera nikdy neberu ze zprávy ani z jeho logu, spouštím
   ho vždy sám (coder zkusil dopsat do logu „test ok“, SPAI-181 @jaroslav).
   Strážci, kteří čtou text příkazu shellu, jsou pojistka proti omylu, ne hranice: kvůli exotickým zápisům (komentář,
   aritmetika, vnořené substituce) další kolo revize nespouštím, zapíšu je do `spai log` úkolu. Skutečnou hranici
   dává sám git (hooky ve sdíleném `.git`), ne čtení textu (uživatel, 2026-12-11, SPAI-182 @jaroslav).
6. Spustím `tester` na scénáře, které je třeba projet v běžícím Herdru (`herdr-app shot`, skutečný `hc`), když
   se změna týká mods nebo agentů.
7. `git merge --no-ff agent/<úkol> -m "🔀 merge: … (SPAI-NNN)"` na `main`, push. Commity s gitmoji podle `AGENTS.md`
   (hook `commit-msg` odmítne výchozí „Merge branch …“).
8. Ukončím agenty (`agent end`, pak `agent wait <jméno> --until ended`), smažu worktree
   (`git worktree remove`) a větev (`git branch -d`). Přes `--force` nemažu worktree, který ještě má soubory.
   Po testech uklidím i terminály (`hc rm`).

### Pravidla

- Ověřuji skutečným Herdrem a skutečným `hc`, ne atrapami (rozhodnutí uživatele).
- Agentům nepředávám nic, co by jim dalo zápis do gitu, schvalování ani jiné právo orchestrátora.
- Test, který by spustil dalšího agenta, který by běžel a stál tokeny, dělám jen na levném modelu a po něm vše
  ukončím.
