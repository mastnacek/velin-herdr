# Velín pro Herdr

Layout a mody pro desktopovou aplikaci [Herdr](https://herdr.dev), které přenášejí okno
[Velínu](https://github.com/mastnacek/velin) (chat s orchestrátorem a řízení agentů Claude Code)
do Herdru. Agenti jsou interaktivní terminály Herdru; Velín k nim přidává svůj pohled:
projekty, seznam sezení, boční panel s robotem a dál kanban SPAI a komunikaci mezi sezeními.

![Velín](layouts/velin.svg)

## Co je hotové

| Část | Mod | Co dělá |
|---|---|---|
| Projekty (nahoře) | `velin-projects` | jeden projekt = jeden space Herdru; odznak `!` čeká na vás, tečka hotovo, spinner pracuje; `+` otevře složku jako projekt; přepínače levého a pravého panelu; motiv jako ve Velínu (klik = další v cyklu Den → Svítání → Soumrak → Noc → Klasický, ▾ = seznam včetně „Automaticky podle slunce“), A− / A+ |
| Sezení (vlevo) | `velin-sessions` | taby aktivního projektu se stavem a časem, pod nimi pomocníci spuštění přes `hc run`; `+` nové sezení Claude Code |
| Chat (uprostřed) | Herdr (`tab: active`) | terminál agenta s hlavičkou `pane` |
| Hlavička sezení | `velin-pane` | program, název, pilulka stavu, složka, větev; Zastavit, Ukončit relaci (s potvrzením `velin-confirm`) |
| Boční panel (vpravo) | `velin-side` | robot podle toho, co agent dělá (čte, píše, přemýšlí, čeká, hotovo, chyba, spí), kontext, limity 5h/7d, model, relace, cena, MCP servery (✓ připojen, ○ čeká na přihlášení, ✕ selhal) a skilly (počet, použité) |
| Motivy | `themes/velin-*.json` | day, dawn, dusk, night, classic z palet Velínu; layout bere day (světlý) a night (tmavý); v Nastavení > Vzhled volba Mezera mezi panely (vypnuto / 4 / 8 / 12) |

### Údaje v bočním panelu (Claude Code)

Boční panel nečte obrazovku. Bere data, která Claude Code sám předává:

- `claude/statusline.sh` → `~/.claude/statusline.sh` (v `~/.claude/settings.json` jako `statusLine`):
  kromě řádku `Opus 5.5 · ctx 27%` ukládá JSON statusline do `~/.cache/velin-herdr/status/<terminál>.json`
  (kontext, limity 5h/7d, model, relace, cena, effort).
- `claude/velin-herdr-tool.sh` → `~/.claude/hooks/` (hooky `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `Stop`
  s `matcher: "*"`): zapisuje poslední nástroj do `~/.cache/velin-herdr/tool/<terminál>.json`, takže robot čte
  (Read, Grep, …), píše (Edit, Write) nebo přemýšlí.

Oba skripty mimo Herdr nedělají nic (chybí `HC_TERMINAL_ID`).
- MCP servery a skilly čte `mods/velin-side/session.py` z transkriptu sezení (přílohy Claude Code `skill_listing`,
  `deferred_tools_delta`, `mcp_instructions_delta` a volání `Skill`); čte jen nové řádky, stav drží v
  `~/.cache/velin-herdr/session/<relace>.json`. Potřebuje `python3`.

### Motivy

Volba (auto nebo jeden motiv) je ve sdíleném stavu `velin.theme`. Mod ji ukáže tak, že obě poloviny tématu
layoutu (`{light, dark}`) nastaví přes `layout.set` na stejný motiv, takže platí bez ohledu na vzhled systému
(`app.theme` mění jen polovinu podle světlosti motivu). Auto počítá výšku slunce jako Velín (Praha, jinak
sdílené `velin.location` = `{ lat, lon }`) a kontroluje ji jednou za minutu.

Další na řadě: **SPAI Kanban** a **⇄ Komunikace** (tlačítka už jsou v seznamu sezení, zatím vypnutá).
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
- Motivy: `python3 tools/themes.py` (palety jsou opsané z `cz.velin.shared.core.Palette`).
- Robot: `tools/robot.sh [robot_sheet.png]` vyřízne dva snímky na stav ze sprite sheetu Velínu
  (potřebuje ImageMagick). Herdr neumí přehrávat GIF ani krokovat obrázky nativně, proto panel
  střídá dva snímky přes `loop("opacity")` a časovač nepoužívá (ten by překresloval celé okno).

API Herdru je popsané v `~/.config/herdr-app/AGENTS.md`, `herdr.d.ts` a `gpui-kit.d.ts`.
