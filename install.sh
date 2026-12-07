#!/usr/bin/env bash
# Installs the Velín layout into a Herdr desktop home (default ~/.config/herdr-app) and switches to it.
# It writes only velin-* files: layouts/velin.{json,svg}, mods/velin-*, themes/velin-*.json,
# backgrounds/velin/ (the wallpapers of the themes).
# ./install.sh            copy and switch
# ./install.sh --no-switch
# ./install.sh uninstall  remove those files (switch to another layout first)
set -euo pipefail
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOME_DIR="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
[ -d "$HOME_DIR" ] || { echo "install.sh: no Herdr home at $HOME_DIR (open Herdr once, or set HERDR_APP_HOME)" >&2; exit 1; }
MODS=$(cd "$REPO/mods" && ls -d velin-*)

if [ "${1:-}" = uninstall ]; then
  for m in $MODS; do rm -rf "$HOME_DIR/mods/$m"; done
  rm -f "$HOME_DIR/layouts/velin.json" "$HOME_DIR/layouts/velin.svg" "$HOME_DIR"/themes/velin-*.json
  rm -rf "$HOME_DIR/backgrounds/velin"
  echo "Removed the Velín layout, mods and themes."
  exit 0
fi

mkdir -p "$HOME_DIR/mods" "$HOME_DIR/layouts" "$HOME_DIR/themes"
for m in $MODS; do
  rm -rf "$HOME_DIR/mods/$m"
  cp -R "$REPO/mods/$m" "$HOME_DIR/mods/$m"
  # code shared by all mods (a mod may not import outside its folder)
  mkdir -p "$HOME_DIR/mods/$m/shared" && cp -R "$REPO"/shared/. "$HOME_DIR/mods/$m/shared/"
done
cp "$REPO/layouts/velin.json" "$REPO/layouts/velin.svg" "$HOME_DIR/layouts/"
cp "$REPO"/themes/velin-*.json "$HOME_DIR/themes/"

# velin-agent: Velín's roles and `velin agent ...` on hc (agent/velin-agent.mjs, Node), on PATH, and the
# templates velin-<role> for `hc run velin-coder "task"`.
mkdir -p "$HOME_DIR/velin/agent" "$HOME/.local/bin"
cp "$REPO"/agent/velin-agent.mjs "$REPO"/agent/kolega-watch.mjs "$REPO"/agent/parent-watch.mjs "$REPO"/agent/watch-lib.mjs "$REPO"/agent/history.mjs "$REPO"/agent/control-prompt.md "$HOME_DIR/velin/agent/"
rm -f "$HOME_DIR/velin/agent/velin_agent.py"
# Velín's role files (roles.json, prompts, hooks, scripts): used when no Velín repo is set (setting velinRepo)
rm -rf "$HOME_DIR/velin/agent/bundled" && cp -R "$REPO/agent/bundled" "$HOME_DIR/velin/agent/bundled"
chmod +x "$HOME_DIR/velin/agent/velin-agent.mjs"
# A launcher, not a symlink: on Windows `ln -s` copies the file, and a copy without the .mjs extension is
# loaded as CommonJS (SyntaxError) and cannot find the watchers beside the original.
rm -f "$HOME/.local/bin/velin-agent"
printf '#!/usr/bin/env bash\nexec node "%s" "$@"\n' "$HOME_DIR/velin/agent/velin-agent.mjs" > "$HOME/.local/bin/velin-agent"
chmod +x "$HOME/.local/bin/velin-agent"
case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) # PowerShell and cmd need an extension they know
  printf '@echo off\r\nnode "%s" %%*\r\n' "$(cygpath -w "$HOME_DIR/velin/agent/velin-agent.mjs")" > "$HOME/.local/bin/velin-agent.cmd";;
esac
"$HOME_DIR/velin/agent/velin-agent.mjs" templates >/dev/null || echo "install.sh: velin-agent templates failed (is Velín's repo at velinRepo?)" >&2

# Velín's own settings (the Nastavení dialog) live in velin/settings.json; the folder must exist.
mkdir -p "$HOME_DIR/velin"

# Wallpapers of the setting "Tapeta podle motivu": backgrounds/<theme>.jpg of this repo.
WALLS="$HOME_DIR/backgrounds/velin"
mkdir -p "$WALLS"
cp "$REPO"/backgrounds/*.jpg "$WALLS/"
rm -f "$WALLS/osaka-jade.jpg" # the old name

if command -v herdr-app >/dev/null; then
  for m in $MODS; do (cd "$HOME_DIR" && herdr-app check "mods/$m") || { echo "install.sh: mods/$m did not load" >&2; exit 1; }; done
  [ "${1:-}" = --no-switch ] || herdr-app do layout.switch '{"name":"velin"}' >/dev/null || echo "Herdr isn't running: pick Velín with ctrl-shift-l."
fi
echo "Installed. ctrl-shift-l switches layouts."
