#!/usr/bin/env bash
# Installs the Velín layout into a Herdr desktop home (default ~/.config/herdr-app) and switches to it.
# It writes only velin-* files: layouts/velin.{json,svg}, mods/velin-*, themes/velin-*.json.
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

if command -v herdr-app >/dev/null; then
  for m in $MODS; do (cd "$HOME_DIR" && herdr-app check "mods/$m") || { echo "install.sh: mods/$m did not load" >&2; exit 1; }; done
  [ "${1:-}" = --no-switch ] || herdr-app do layout.switch '{"name":"velin"}' >/dev/null || echo "Herdr isn't running: pick Velín with ctrl-shift-l."
fi
echo "Installed. ctrl-shift-l switches layouts."
