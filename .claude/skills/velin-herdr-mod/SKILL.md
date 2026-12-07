---
name: velin-herdr-mod
description: Change or add a part of the Velín layout for Herdr (velin-herdr): a mod (velin-projects, velin-sessions, velin-centre, velin-pane, velin-side, velin-confirm), the layout, its options or the themes. Use when asked to port something from Velín into Herdr, fix or restyle a panel, add a layout option, or change colours.
---

# Práce na modu Velínu pro Herdr

Předloha je Velín (<https://github.com/mastnacek/velin>, lokálně `~/100_projects/velin`). Pravidla a
záludnosti: `AGENTS.md` v kořeni repa. API Herdru: `docs/herdr/`.

## 1. Zjisti, jak to dělá Velín

1. Najdi slice: `~/100_projects/velin/docs/slices/<slice>.md` (oddíl 2 Behaviour) a kód
   `src/main/java/cz/velin/features/<slice>/` (čisté části v `model/`), sdílené v `shared/core`, `shared/ui`.
2. Opiš chování, texty (česky, jak je píše Velín) a barevné role (`Palette`, `RoleLook`, `ChatTheme`).
3. Co Herdr neumí nebo dělá jinak, vyřeš jeho prostředky a v kódu napiš proč.

## 2. Najdi to v API Herdru

- `docs/herdr/AGENTS.md`: hledej `grep -n` podle tématu (Layout options, Themes, Mods, Animate natively).
- `docs/herdr/herdr.d.ts`: data a akce (`agents()`, `panes()`, `run(cmd, args)`, `exec`, `readTextFile`).
- `docs/herdr/gpui-kit.d.ts`: builder prvků; je velký, hledej konkrétní metodu.
- Seznam příkazů: `herdr-app commands | jq -r '.[].name'`.

## 3. Napiš to podle struktury

- Kam: mod podle obrazovky (`mods/velin-*`); uvnitř `features/<slice>/` (+ `model/` pro čistá pravidla),
  `shared/` pro pomocníky modu, `main.js` jen skládá. Kód pro více modů do `shared/` v kořeni repa.
- Barvy jen přes `theme()` s náhradou: `t.velin_warn ?? t.blocked`. Nová barevná role = změna
  `tools/themes.mjs` (ne ručně v `themes/*.json`), pak `node tools/themes.mjs`.
- Barva jen tam, kde nese význam (stav, druh nástroje, role, akce). Plochy v barvách motivu.
- Volba pro uživatele = `options` v `layouts/velin.json` (switch / choice, popis česky), mod ji čte
  `layoutOptions().<klíč>`; vzhled uzlů mění `set`.
- Animace nativně; časovač jen v `init` a jen když je potřeba.

## 4. Ověř

```sh
./install.sh --no-switch            # check každého modu; chyba = mod se nenačetl
herdr-app status | jq -c .errors    # []
node tools/contrast.mjs             # po změně barev: 0 pairs below their minimum
herdr-app shot "$SCRATCH/a.png"; sleep 1; herdr-app shot "$SCRATCH/a.png"   # podívej se na výsledek
```

Na snímku zkontroluj, co se změnilo (výřez od okraje: `magick a.png -gravity northeast -crop 340x300+0+50 +repage b.png`).
Ladicí výpis do UI dávej jen do nainstalované kopie v `~/.config/herdr-app/mods/` a pak `./install.sh` znovu.

## 5. Dokonči

- `README.md`: tabulka „Co je hotové“ a oddíly, kterých se změna týká.
- `AGENTS.md`: nová záludnost Herdru, kterou jsi ověřil.
- Commit s gitmoji (`✨ feat(sessions): …`, `🐛 fix`, `🎨 style`, `♻️ refactor`), push na `main`.
