#!/usr/bin/env bash
# Cut the six top-row poses of the generated sheet into one 80x72 strip, one common scale.
set -euo pipefail
cd "$1"
L=()
i=0
for r in 0:235 235:480 480:760 755:925 900:1165 1160:1376; do
  a=${r%:*}; b=${r#*:}; w=$((b - a))
  extra=()
  # the "done" pose's sparkle reaches into the "error" cell
  [ "$i" = 4 ] && extra=(-region 29x121+0+140 -alpha transparent +region)
  magick generated-sheet.jpg -crop "${w}x384+$a+0" +repage -alpha set -fuzz 8% -fill none \
    -draw "color 1,1 floodfill" -draw "color $((w - 2)),1 floodfill" \
    -draw "color 1,382 floodfill" -draw "color $((w - 2)),382 floodfill" \
    "${extra[@]}" -filter box -resize 18.75% -background none -gravity south -extent 80x72 +repage -colors 40 "p$i.png"
  L+=("p$i.png"); i=$((i + 1))
done
magick "${L[@]}" +append +repage sm-v1-1x.png
magick sm-v1-1x.png -filter point -resize 400% sm-v1-x4.png
magick sm-v1-1x.png -filter box -resize 75% +repage -background "#fdf6e3" -flatten -filter point -resize 400% sm-v1-avatar.png
rm -f p?.png
magick identify sm-v1-1x.png sm-v1-avatar.png
