"""Accent colours (tools/palette.py) of a picture by hue: raw RGB on stdin (from magick ... rgb:-).
# Usage: magick picture.jpg -resize 768x384 -depth 8 rgb:- | python3 tools/palette.py
Only saturated, visible pixels count; each hue family reports its share and a few
lightness levels (median colour of the dark, mid and bright third)."""
import colorsys, sys
data = sys.stdin.buffer.read()
px = [tuple(data[i:i + 3]) for i in range(0, len(data) - 2, 3)]
FAMILIES = [("red", 345, 15), ("rose/pink", 300, 345), ("orange", 15, 40), ("gold/yellow", 40, 70),
            ("olive/lime", 70, 100), ("green", 100, 150), ("jade/teal", 150, 185), ("cyan", 185, 200),
            ("blue", 200, 260), ("violet", 260, 300)]
def fam(h):
    for name, a, b in FAMILIES:
        if (a <= h < b) if a < b else (h >= a or h < b):
            return name
groups, dark = {}, []
for r, g, b in px:
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    if l < 0.10:
        dark.append((r, g, b)); continue
    if s < 0.30:
        continue
    groups.setdefault(fam(h * 360), []).append((l, (r, g, b)))
total = len(px)
hexc = lambda c: "#%02x%02x%02x" % c
def med(cs):
    cs = sorted(cs, key=sum); return cs[len(cs) // 2]
print(f"near-black {len(dark)/total:6.1%}  median {hexc(med(dark))}")
for name, _, _ in FAMILIES:
    g = groups.get(name, [])
    if not g: continue
    g.sort()
    n = len(g); thirds = [g[:n//3] or g, g[n//3:2*n//3] or g, g[2*n//3:] or g]
    # the brightest 5 % = how it glows
    top = g[int(n * 0.95):] or g
    print(f"{name:12} {n/total:6.2%}  dark {hexc(med([c for _, c in thirds[0]]))}  mid {hexc(med([c for _, c in thirds[1]]))}"
          f"  bright {hexc(med([c for _, c in thirds[2]]))}  glow {hexc(med([c for _, c in top]))}")
