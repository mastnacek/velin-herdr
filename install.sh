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
cp "$REPO"/agent/velin-agent.mjs "$REPO"/agent/control-prompt.md "$HOME_DIR/velin/agent/"
rm -f "$HOME_DIR/velin/agent/velin_agent.py"
chmod +x "$HOME_DIR/velin/agent/velin-agent.mjs"
ln -sf "$HOME_DIR/velin/agent/velin-agent.mjs" "$HOME/.local/bin/velin-agent"
"$HOME_DIR/velin/agent/velin-agent.mjs" templates >/dev/null || echo "install.sh: velin-agent templates failed (is Velín's repo at velinRepo?)" >&2

# Velín's own settings (the Nastavení dialog) live in velin/settings.json; the folder must exist.
mkdir -p "$HOME_DIR/velin"

# Wallpapers of the setting "Tapeta podle motivu": backgrounds/<theme>.jpg of this folder (kept
# locally, not in git: the artwork's origin is not stated). Without night.jpg the night picture is
# downloaded from Justin Lowry's omarchy-osaka-jade-theme and darkened towards the night canvas.
WALLS="$HOME_DIR/backgrounds/velin"
mkdir -p "$WALLS"
cp "$REPO"/backgrounds/*.jpg "$WALLS/" 2>/dev/null || true
rm -f "$WALLS/osaka-jade.jpg" # the old name
WALL_URL="https://raw.githubusercontent.com/Justikun/omarchy-osaka-jade-theme/main/backgrounds/osaka-jade-bg-2.jpg"
if [ ! -f "$WALLS/night.jpg" ] && command -v curl >/dev/null && command -v magick >/dev/null; then
  tmp="$(mktemp -d)"
  if curl -fsSL -o "$tmp/bg.jpg" "$WALL_URL" \
    && magick "$tmp/bg.jpg" -resize '2560x2560>' -fill '#0d1310' -colorize 35% -quality 85 "$WALLS/night.jpg"; then
    echo "Wallpaper: $WALLS/night.jpg"
  else
    echo "install.sh: the night wallpaper could not be downloaded" >&2
  fi
  rm -rf "$tmp"
fi

if command -v herdr-app >/dev/null; then
  for m in $MODS; do (cd "$HOME_DIR" && herdr-app check "mods/$m") || { echo "install.sh: mods/$m did not load" >&2; exit 1; }; done
  [ "${1:-}" = --no-switch ] || herdr-app do layout.switch '{"name":"velin"}' >/dev/null || echo "Herdr isn't running: pick Velín with ctrl-shift-l."
fi
echo "Installed. ctrl-shift-l switches layouts."
