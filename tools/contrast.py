#!/usr/bin/env python3
"""Checks the colour pairs the mods draw against each other, in every themes/velin-*.json (WCAG ratio).
Text needs 4.5:1, dimmed text and small marks 3:1. Prints the pairs below their minimum.
Run: python3 tools/contrast.py [-v]"""
import json, pathlib, sys

def lin(v):
    s = v / 255
    return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4

def lum(h):
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5))
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)

def ratio(a, b):
    x, y = lum(a), lum(b)
    return (max(x, y) + 0.05) / (min(x, y) + 0.05)

KINDS = ["edit", "read", "search", "run", "other"]
ROLES = ["orchestrator", "coder", "tester", "kolega", "reviewer", "fable", "maintainer", "other"]

def pairs(c):
    """(what, foreground, background, minimum)"""
    yield from [
        ("text on panel", c["foreground"], c["surface"], 4.5),
        ("terminal text on selection", c["foreground"], c["selection"], 4.5),
        ("selection against terminal", c["selection"], c["background"], 1.6),
        ("muted on panel", c["muted"], c["surface"], 4.5),
        ("muted on chrome", c["muted"], c["chrome"], 4.5),
        ("dim on panel", c["dim"], c["surface"], 3),
        ("dim on chrome", c["dim"], c["chrome"], 3),
        ("text on selected row", c["foreground"], c["selected"], 4.5),
        ("muted on selected row", c["muted"], c["selected"], 4.5),
        ("button text on accent", c["accent_foreground"], c["accent"], 4.5),
        ("git chip, ! badge (on warn)", c["accent_foreground"], c["velin_warn"], 4.5),
        ("git chip clean (on ok)", c["accent_foreground"], c["velin_ok"], 4.5),
        ("confirm button (on err)", c["accent_foreground"], c["velin_err"], 4.5),
        ("accent text on panel", c["accent"], c["surface"], 4.5),
        ("accent text on chrome", c["accent"], c["chrome"], 4.5),
        ("ok text on panel", c["velin_ok"], c["surface"], 4.5),
        ("warn text on panel", c["velin_warn"], c["surface"], 4.5),
        ("err text on panel", c["velin_err"], c["surface"], 4.5),
        ("warn text on selected row", c["velin_warn"], c["selected"], 4.5),
        ("ok text on selected row", c["velin_ok"], c["selected"], 4.5),
        ("accent text on selected row", c["accent"], c["selected"], 4.5),
        ("accent dot on chrome", c["accent"], c["chrome"], 3),
        ("bar track (border) on panel", c["border"], c["surface"], 1.3),
    ]
    yield ("spark on chrome", c["velin_spark"], c["chrome"], 4.5)
    yield ("spark on panel", c["velin_spark"], c["surface"], 4.5)
    yield ("spark on selected row", c["velin_spark"], c["selected"], 4.5)
    yield ("Zastavit text (on spark)", c["accent_foreground"], c["velin_spark"], 4.5)
    for k in KINDS:
        yield (f"tool label {k}", c[f"velin_{k}"], c[f"velin_{k}_bg"], 4.5)
    for r in ROLES:
        yield (f"role {r} on chrome", c[f"velin_role_{r}"], c["chrome"], 4.5)
        yield (f"role {r} on selected row", c[f"velin_role_{r}"], c["selected"], 4.5)

def main():
    verbose = "-v" in sys.argv
    bad = 0
    for f in sorted(pathlib.Path(__file__).resolve().parent.parent.glob("themes/velin-*.json")):
        t = json.loads(f.read_text())
        c = {**t["colors"], "foreground": t["foreground"], "background": t["background"], "selection": t["selection"]}
        for what, fg, bg, need in pairs(c):
            r = ratio(fg, bg)
            if r < need or verbose:
                bad += r < need
                print(f"{f.stem:14} {'FAIL' if r < need else 'ok  '} {r:5.2f} < {need}  {what} ({fg} on {bg})" if r < need
                      else f"{f.stem:14} ok   {r:5.2f}  {what}")
    print(f"{bad} pairs below their minimum")
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main()
