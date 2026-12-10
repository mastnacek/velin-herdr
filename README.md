# Velín pro Herdr

Layout a mody pro desktopovou aplikaci [Herdr](https://herdr.dev), které přenášejí okno
[Velínu](https://github.com/mastnacek/velin) (chat s orchestrátorem a řízení agentů Claude Code)
do Herdru. Agenti jsou interaktivní terminály Herdru; Velín k nim přidává svůj pohled:
projekty, seznam sezení s robotem, boční panel s akcemi agenta a kanban SPAI.

![Velín](layouts/velin.svg)

## Co je hotové

| Část | Mod | Co dělá |
|---|---|---|
| Projekty (nahoře) | `velin-projects` | jeden projekt = jeden space Herdru; na nezobrazeném projektu `!` na barvě varování (čeká na schválení), tečka v akcentu (tah skončil neviděn), spinner pracuje; `×` zavře projekt po potvrzení (jen když je otevřených víc); `+` otevře složku jako projekt; přepínače levého a pravého panelu, paleta příkazů, ⚙ Nastavení Velínu. Motiv se volí v Nastavení (lišta ho jen uplatní a v režimu Auto hlídá slunce); velikost písma je přiblížení Herdru (Ctrl+= / Ctrl+- / Ctrl+0) |
| Sezení (vlevo) | `velin-sessions` | nahoře robot zobrazeného sezení jako ve Velínu (celé animace, brýle při čtení, projížďka, usínání, klik, roboti podle rolí) se stavem, časem a běžícím nástrojem; pod ním seznam jako `SessionList` Velínu: proužek a kulatý odznak v barvě a s ikonou role (Lucide), jméno, role · model · effort, stav `● PRACUJE 2:18` (m:ss), tečka nepřečteného, `!` čeká na schválení, čip úkolu SPAI s názvem pod stavem (jen do dokončení úkolu); vybraný řádek má barvu výběru motivu; pod sezením pomocníci z `hc run`; čip sezení se zleva vyplňuje podle kontextu (podíl z okna zhuštění jako `/context`, barva role, od 60 % jantarová, od 80 % červená, hrana pulzuje, když agent pracuje; bublina: tokeny a okno); `+` nové sezení Claude Code. Roli bere z názvu tabu nebo panelu (coder, tester, reviewer…), první sezení projektu je orchestrátor |
| Záložky (nad středem) | `velin-centre` | Chat · SPAI Kanban · Agenti: přepínají střed (stack `center`); Esc v kanbanu a agentech nebo klik na sezení vrátí chat. Vpravo tlačítka Soubory a Změny a „Celá obrazovka“ (skryje seznam sezení, boční panel i Soubory/Změny a po „Zpět“ vrátí jen ty, které byly vidět). Ve Velínu to byla tlačítka pod seznamem sezení |
| Chat (uprostřed) | Herdr (`tab: active`) | terminál agenta s hlavičkou `pane` |
| Hlavička sezení | `velin-pane` | program, název, pilulka stavu, čip úkolu SPAI agenta s názvem (klik otevře záznam; do dokončení úkolu), složka, git čip jako ve Velínu (`⎇ main ↑1 ↓2 ✔` zeleně, `⎇ main ✎ +1 ~2 ?3` žlutě); Zastavit, Ukončit relaci (s potvrzením `velin-confirm`) |
| Schválení `agent start` / `send` | `velin-agent` (hook `hook approve`) | orchestrátor má hook PreToolUse: příkaz `velin-agent agent start|send` (kromě startu reviewera a kolegy) vyvolá potvrzovací dotaz Claude Code přímo v terminálu orchestrátora s příkazem a názvy záznamů SPAI, které text jmenuje (jen Ano / Ne, bez „vždy povolit“). Je to vidět i na telefonu přes Remote Control; dialog Herdru by tam nebyl. Ostatní příkazy (`list`, `wait`, `read`, `stop`, `end`) se neptají |
| Úkol sezení | `velin-task` (+ řádek úkolu v `velin-sessions`) | agent spuštěný s `--task SPAI-NNN` má pod názvem v řádku sezení čip `SPAI-012` (okraj a text v barvě stavu úkolu) a za ním název (do dokončení úkolu, název se načte do 15 s, do té doby jen čip); stejný čip s názvem je i v hlavičce sezení vedle pilulky stavu a odznak `⚙ sezení` na kartě v kanbanu; klikem na řádek úkolu (nebo v paletě „Záznam úkolu sezení“) okno se záznamem: id, chip stavu, název, projekt, čipy priority, tagů a termínu z řádku SPAI, text jako Markdown se zvýrazněnou strukturou (klíče, kroky, cesty, příkazy, id, zákazy barvami motivu; id jiných záznamů jsou odkazy, klik je načte do téhož okna) a poslední tři zápisy logu, obnovuje se po 2 s; zavře ho Esc |
| Dřívější sezení | `velin-history` (+ položka „Dřívější sezení…“ v menu „+“ v `velin-sessions`) | okno (nebo paleta „Dřívější sezení“) s přepisy sezení složky od nejnovějších, nejvýš 80, seskupenými podle dne („Dnes“, „Včera“, datum): pruh a slovo podle toho, kdo sezení začal (člověk, agent v `<hc from=…>`, oznámení `DONE`/`BLOCKED`/`INSIGHT`), čas, první a poslední zpráva (bez obalu `<hc>`), velikost barvou podle délky (do 300 kB tlumená, od 300 kB ok, od 1 MB varování, od 5 MB chyba) a id; v záhlaví počet sezení; běžící sezení má zelený nádech a štítek „běží“ a nejde zvolit, klik na jiné ho obnoví v nové záložce (`claude --resume`, tedy bez role Velínu). Přepisy z `~/.claude/projects/<složka>/<id>.jsonl` čte skript `agent/history.mjs` (mod nemá `stat` ani `open`), z každého jen první a poslední 128 KB |
| Postřehy kolegy | `velin-insights` (+ odznak `★ n` na řádku kolegy v `velin-sessions`) | po 400 ms nad řádkem kolegy (nebo v paletě „Postřehy kolegy“) okno s poznámkami SPAI s tagem `insight`, které patří k projektu: `★ SPAI-NNN název :tagy: datum`, klik rozbalí text a označí poznámku jako otevřenou (`~/.cache/velin-herdr/kolega-seen.json`). Poznámky leží v domovském backlogu, kanban projektu je neukazuje, proto se text čte tady. Okno se zavře Esc nebo klikem mimo (Velín: odjetím myši) |
| Počasí | `velin-weather` (+ čip v `velin-centre`) | za záložkou Agenti čip s aktuálním počasím (`⛅ 4°`); po 400 ms nad ním, klikem, v paletě („Předpověď počasí“) nebo zkratkou (`ctrl-shift-y` = `mod.open velin-weather`) okno s předpovědí na 10 dní: den, datum, min … max, srážky od 0,2 mm, symbol; dole vítr a vlhkost. Data jsou z api.met.no (MET Norway, yr.no), míst je 9 jako v sidebaru (Otovice, Špindlerův Mlýn, Hradec Králové, Praha, Plzeň, České Budějovice, Brno, Zlín, Ostrava), klávesa `w` v okně přepne na další a čip ho následuje, cache `velin/weather-cache.json` platí 30 minut (při chybě sítě se ukáže stará jako zastaralá). Zavře ho Esc nebo odjetí myši |
| Boční panel (vpravo) | `velin-side` | akce agenta (tah rozdělený podle druhů, nejnovější akce jako karta, časová osa v barvách druhů Velínu: úprava, čtení, hledání, příkaz), limity 5h/7d, model, relace, cena, MCP servery (✓ připojen, ○ čeká na přihlášení, ✕ selhal) a skilly (počet, použité); složka a git jsou v hlavičce sezení |
| SPAI Kanban (uprostřed) | `velin-kanban` | jen ke čtení: sloupce inbox, K udělání, Rozpracováno, Čeká, Hotovo, Zrušeno, Nápady, Poznámky (+ Ostatní, jen když má kartu); sloupce sdílejí šířku záložky, prázdný se sbalí do proužku (klik ho rozbalí, ▾ v záhlaví sbalí; volba se pamatuje) z `<projekt>/docs/spai/.index.json`; karta: id, titulek (`title_cs`, max 3 řádky), tagy, `:user:`, pod tagy odznak `⚙ sezení` za každé sezení agenta spuštěného s `--task` této karty (klik ukáže sezení; ne u hotové a zrušené karty); filtr textem (každé slovo v id/titulku/stavu/tazích), tagem a `:user:`; klik = detail vpravo (text a log, zvýrazněné klíče, kroky, cesty, příkazy, id a zákazy barvami motivu, id jiné karty je odkaz), Esc nebo ✕ zavře; obnova při změně `docs/spai`. Zobrazí ho záložka SPAI Kanban nad středem, Esc v kanbanu nebo klik na sezení vrátí chat. Bez zápisu: stavy a „poslat sezení“ zatím ne |
| Motivy | `themes/velin-*.json` | day, dawn, dusk, night, classic z palet Velínu se všemi rolemi (viz Motivy); v Nastavení Herdru > Vzhled volba Mezera mezi panely |
| Agenti | `mods/velin-agents`, `agent/` | stránka Agenti (záložka nad středem): role Velínu (zapnout, přidat, duplikovat, smazat, výchozí), identita, spuštění, prompt s rozdílem; `velin-agent` pro orchestrátora (agenti jako nová sezení) |
| Nastavení Velínu | `mods/velin-settings` | dialog (⚙): vzhled, robot, programy; `shared/settings.js` |

### Údaje v bočním panelu (Claude Code)

Boční panel nečte obrazovku. Bere data, která Claude Code sám ukládá, a nic dalšího nepotřebuje:

- `mods/velin-side/features/sidepanel/session.js` najde sezení terminálu sám: Herdr zná proces v popředí
  terminálu (`terminals()[i].foreground.pid`), Claude Code o něm vede záznam `~/.claude/sessions/<pid>.json`
  (`sessionId`, `cwd`) a transkript je `~/.claude/projects/<projekt>/<sessionId>.jsonl`.
  Z transkriptu (`model/transcript.js`) bere model, kontext (tokeny poslední odpovědi hlavního vlákna, okno 1M,
  starší modely 200k), effort, odhad ceny podle ceníku (`≈`), MCP servery a skilly (přílohy `skill_listing`,
  `deferred_tools_delta`, `mcp_instructions_delta` a volání `Skill`). Čte jen připsané řádky; změny hlídá
  `watchFolder(~/.claude/projects)`.

Volitelně, pro limity plánu a přesnou cenu:

- `claude/statusline.sh` → `~/.claude/statusline.sh` (v `~/.claude/settings.json` jako `statusLine`):
  kromě řádku `Opus 5.5 · ctx 27%` ukládá JSON statusline do `~/.cache/velin-herdr/status/<terminál>.json`
  (limity 5h/7d, přesná cena); panel je přidá k údajům z transkriptu.
- `claude/velin-herdr-tool.sh` → `~/.claude/hooks/` (hooky `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `Stop`
  s `matcher: "*"`): zapisuje poslední nástroj do `~/.cache/velin-herdr/tool/<terminál>.json`, takže robot čte
  (Read, Grep, …), píše (Edit, Write) nebo přemýšlí.

Oba skripty mimo Herdr nedělají nic (chybí `HC_TERMINAL_ID`).

### Motivy

Volba (auto nebo jeden motiv) je ve sdíleném stavu `velin.theme`. Mod ji ukáže tak, že obě poloviny tématu
layoutu (`{light, dark}`) nastaví přes `layout.set` na stejný motiv, takže platí bez ohledu na vzhled systému
(`app.theme` mění jen polovinu podle světlosti motivu). Auto počítá výšku slunce jako Velín (Praha, jinak
sdílené `velin.location` = `{ lat, lon }`) a kontroluje ji jednou za minutu.

Barvy (`tools/themes.mjs`) drží role Velínu (`Palette`) celé:

- ANSI terminálu: červená = chyba, zelená = ok, žlutá = varování, modrá = čtení, purpurová = příkaz,
  azurová = akcent (nebo hledání). Noc (Osaka Jade) má světlé varianty z obrázku motivu
  (`backgrounds/osaka-jade-bg-2.jpg`, rozbor `tools/palette.mjs`): malinové azalky a zlatá lampa.
- Herdr: pracuje = akcent, čeká na vás = varování (jako Velín), hotovo = ok, neznámý = other.
- Čitelnost: barvy stavů, druhů nástrojů, akcent a role se posunou k černé nebo bílé (jako Velín
  `shiftUntil`), dokud nemají 4,5:1 na oknu, panelu, liště, vybraném řádku i svém podkladu; tlumený text 3:1.
  `node tools/contrast.mjs` zkontroluje všechny dvojice, které mody kreslí přes sebe.
- Druhý akcent `velin_spark` (Noc: malinová z azalek, ostatní růžová nebo purpurová ze své palety): spinnery
  pracujících sezení, plné tlačítko Zastavit, `+` nového sezení a projektu.
- Výběr v terminálu: akcent namíchaný do pozadí, co nejsytější, aby text na něm měl 4,5:1 a výběr byl
  od pozadí vidět (aspoň 1,6:1).
- **Obnovit v roli.** Po restartu vrátí herdr-core agenta jako holý shell; jeho řádek v seznamu sezení má tlačítko „Obnovit v roli“,
  které ho znovu spustí přes `velin-agent launch <role> --resume <sezení>` (role, ochrany i konverzace se vrátí).
- **Agenti a orchestrátor.** „+“ v seznamu sezení spustí sezení role Velínu (orchestrátor, coder, tester, …)
  nebo Claude Code bez role. Role a jejich prompty jsou soubory Velínu (`~/.velin/roles.json`,
  `~/.velin/roles/prompts/`), takže úprava na stránce Agenti platí i ve Velínu. Vrstva projektu
  `~/.velin/projects/<klíč>/roles.json` (hlavní checkout složky) má přednost před `~/.velin/roles.json`. Orchestrátor spouští pomocníky
  `velin-agent agent start <jméno> --role coder --worktree <úkol> --message "…"` (stejné jako `velin agent` ve Velínu):
  každý je nové sezení (záložka s normálním terminálem), panel vedle jen s `--pane right|down`. `wait`, `read`
  (z transkriptu), `send`, `stop`, `end`; konec pomocníka se orchestrátorovi napíše sám (`<hc>… exited`).
- **Nastavení Velínu** (⚙ v horní liště, nebo paleta příkazů): motiv, tapeta, krytí terminálu, místo pro
  slunce, plynulý robot a kdy usne, programy, které Velín potřebuje (jako Nastavení ve Velínu), s výběrem
  souboru `spai`. Ukládá se do `~/.config/herdr-app/velin/settings.json`. Mezera, písmo a klávesy zůstávají
  v Nastavení Herdru (tlačítko v dialogu).
- Tapeta (Nastavení Velínu > Tapeta podle motivu): pod oknem obrázek motivu, stejná ulice v různou
  denní dobu: Den, Svítání (odpoledne), Soumrak (večer), Noc (Osaka Jade); Klasický je bez tapety.
  Mění se s motivem (i v režimu Auto podle slunce). Lišty a panely ji propouštějí (barva motivu s alfou),
  terminál taky (`terminal_opacity` 0,78, rámeček bez plochy), text zůstává čitelný.
  Obrázky jsou v `backgrounds/<motiv>.jpg` (zmenšené a ztlumené k barvě motivu, původ v `backgrounds/README.md`),
  `install.sh` je kopíruje do `~/.config/herdr-app/backgrounds/velin/`.
- Pro mody `velin_edit`, `velin_read`, `velin_search`, `velin_run`, `velin_other`, `velin_ok`, `velin_err`,
  `velin_warn`, `velin_accent` a podklady `velin_<druh>_bg`: štítek nástroje pod robotem (ÚPRAVA, ČTENÍ,
  HLEDÁNÍ, PŘÍKAZ, NÁSTROJ) je barevný jako řádek nástroje ve Velínu.
- Claude Code kreslí vlastními barvami; aby terminál bral barvy motivu, zvolte v něm `/theme` →
  „Dark mode (ANSI colors only)“ (světlý motiv: „Light mode (ANSI colors only)“).

### SPAI Kanban

Projekt kanbanu je složka, ve které je `docs/spai/.index.json`: hledá se od `cwd` terminálů zobrazeného tabu
nahoru, pak od složky space (ta bývá jen místo, kde začínají nové terminály, třeba `~`). Chybí-li, kanban to řekne.
Nepoužívá `spai`, jen čte soubory a hlídá složku `docs/spai` (`watchFolder`). Další na řadě: stavy karty
a „poslat sezení“ (až bude `spai`).
Plán celého přenosu: `docs/herdr-port.md` v repu Velínu.

## Instalace

Potřebuje Herdr (vyvíjeno na 0.1.20) a `bash`.

```sh
git clone https://github.com/mastnacek/velin-herdr
cd velin-herdr
./install.sh              # zkopíruje layout, mody a motivy do ~/.config/herdr-app a přepne na Velín
./install.sh --no-switch  # jen zkopíruje
./install.sh uninstall    # odebere je (nejdřív přepněte na jiný layout)
```

Skript zapisuje jen soubory `velin-*` (`HERDR_APP_HOME` vybere jinou složku Herdru).
`ctrl-shift-l` přepíná layouty.

## Vývoj

- Upravte soubory tady a spusťte `./install.sh --no-switch`; Herdr mody načte znovu za běhu.
- `herdr-app check ~/.config/herdr-app/mods/<mod>` musí projít, `herdr-app status` nesmí hlásit chyby.
- `herdr-app shot obrazek.png` uloží snímek okna.
- Motivy: `node tools/themes.mjs` (palety jsou opsané z `cz.velin.shared.core.Palette`).
- Robot: `node tools/robot.mjs [složka icons Velínu]` zkopíruje sprite sheety Velínu (výchozí i podle rolí)
  v malé velikosti (60×54 px, celé pixely, jeden pixel listu na pixel obrazovky i při přiblížení) a vygeneruje `features/avatar/sheets/sheets.js` (potřebuje ImageMagick).
  Robot je přepis Velínu (`RobotSequence`, `RobotAvatar`): probuzení, brýle při čtení, projížďka,
  usínání, krátké stavy, klik. Snímky krokuje časovač 10× za sekundu jen při zapnutém „Plynulý robot“
  (Nastavení Velínu > Robot), viditelném okně a zobrazeném seznamu sezení; vypnuto = dva snímky střídané nativně.
  Robot podle role: hc label `velin.role`, jinak název tabu nebo panelu obsahuje coder, tester, reviewer, advisor nebo kolega.

### Struktura (VSA jako Velín)

Každý mod je obrazovka; mod s více částmi má `features/<slice>/` (slice nesahá do jiného slicu,
čistá pravidla v `model/`), sdílené čisté pomocníky v `shared/` a `main.js` jen skládá (wiring).

```
mods/velin-sessions/
  main.js                      robot zobrazeného sezení nahoře, seznam sezení s kontextem v čipech
  features/avatar/             robot (Velín features/avatar)
    model/sequence.js          RobotSequence: stav → sekvence, usínání, projížďka
    robot.js                   RobotAvatar: přehrávač, brýle, klik; Avatar: časovač snímků
    sheets/                    sprite sheety + sheets.js (tools/robot.mjs)
mods/velin-side/
  main.js                      wiring: zobrazený agent, data, složení slicu
  features/sidepanel/          akce, limity, info, MCP, skilly (Velín features/sidepanel)
    sidepanel.js, session.js   panel; sezení terminálu (najde a čte jen nové řádky)
    model/transcript.js        čistá pravidla: záznamy transkriptu → akce, model, kontext, effort, cena, MCP, skilly
shared/agent.js                agent jako Conversation Velínu (stav, čtení, konec tahu, zobrazený agent)
shared/format.js               časy a velikosti
shared/git.js                  stav gitu (Velín GitStatus, GitChip) pro všechny mody
shared/roles.js, shared/icons/  role, jejich barvy a Lucide ikony (Velín RoleLook)
```

Kód sdílený více mody je v `shared/` v kořeni repa; `install.sh` ho kopíruje do `shared/` každého modu
(Herdr nedovolí modu importovat mimo jeho složku). Upravujte ho tam, ne v modu.

API Herdru je v `docs/herdr/` (kopie z nainstalované aplikace, obnoví ji `tools/herdr-docs.sh`;
Herdr app je pod licencí Apache-2.0). Instrukce pro agenty: `AGENTS.md`, postup práce na modu:
skill `.claude/skills/velin-herdr-mod/`.
