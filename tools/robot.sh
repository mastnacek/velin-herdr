#!/usr/bin/env bash
# Cuts two frames per state out of Velín's robot sprite sheet into mods/velin-side/robot/<state>-<a|b>.png.
# Herdr doesn't animate GIFs and has no native frame stepping for images, so the side panel swaps
# two stacked frames with opacity loops (see mods/velin-side/main.js).
# Usage: tools/robot.sh [path/to/robot_sheet.png] [path/to/robot_sheet.json]
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SHEET="${1:-$ROOT/../velin/src/main/resources/icons/robot_sheet.png}"
META="${2:-${SHEET%.png}.json}"
OUT="$ROOT/mods/velin-side/robot"
command -v magick >/dev/null || { echo "robot.sh: needs ImageMagick (magick)" >&2; exit 1; }
mkdir -p "$OUT"
read -r CW CH COLS < <(python3 -c 'import json,sys; m=json.load(open(sys.argv[1])); print(*m["cell"], m["cols"])' "$META")
# Velín state -> sequence in the sheet
for pair in idle:idle working:think read:read event:event blocked:blocked done:done error:error sleep:sleep; do
  state="${pair%%:*}" seq="${pair#*:}"
  read -r start len < <(python3 -c 'import json,sys; s=json.load(open(sys.argv[1]))["seq"][sys.argv[2]]; print(s[0], s[1])' "$META" "$seq")
  for half in a b; do
    i=$start; [ "$half" = b ] && i=$((start + len / 2))
    x=$(( (i % COLS) * CW )) y=$(( (i / COLS) * CH ))
    magick "$SHEET" -crop "${CW}x${CH}+${x}+${y}" +repage "$OUT/$state-$half.png"
  done
  echo "$state: frames $start and $((start + len / 2))"
done
