#!/usr/bin/env bash
# Copies the Herdr app's API documentation (as the installed app writes it into its home) into
# docs/herdr/, with the version it came from. Run it after updating Herdr, then review the diff.
# Herdr app: https://github.com/herdrdev/herdr-app, Apache License 2.0.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOME_DIR="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
OUT="$ROOT/docs/herdr"
mkdir -p "$OUT"
for f in AGENTS.md herdr.d.ts gpui-kit.d.ts; do
  [ -f "$HOME_DIR/$f" ] || { echo "herdr-docs.sh: $HOME_DIR/$f is missing (start Herdr once)" >&2; exit 1; }
  cp "$HOME_DIR/$f" "$OUT/$f"
done
version="$(herdr-app --version 2>/dev/null | head -1 || echo unknown)"
cat > "$OUT/README.md" <<MD
# Herdr app API (copy)

Copied by \`tools/herdr-docs.sh\` from the Herdr app's home folder (\`~/.config/herdr-app\`), where the
app writes them on every start. Version: **$version**.

- \`AGENTS.md\`: the whole interface as files: layouts, layout options, themes, mods, commands, settings.
- \`herdr.d.ts\`: the \`herdr\` module a mod imports (agents, spaces, panes, run, exec, readTextFile, ...).
- \`gpui-kit.d.ts\`: the UI builders (\`div()\`, \`svg()\`, \`image()\`, styles, events, animations).

Source: [herdrdev/herdr-app](https://github.com/herdrdev/herdr-app), Apache License 2.0, © the Herdr
authors. Unchanged copies; the installed app's own files are what counts when they differ.
MD
echo "docs/herdr: $version"
