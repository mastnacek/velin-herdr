#!/usr/bin/env python3
"""Writes themes/velin-<name>.json for Herdr from Velín's palettes.

The palettes are copied from Velín's cz.velin.shared.core.Palette (same order of colours).
Run: python3 tools/themes.py
"""
import colorsys
import json
import pathlib

# bg, panel, userBg, bar, fg, fg2, accent, edit, read, search, run, other, ok, err, warn, approvalBg, onFill
PALETTES = {
    "classic": (False, ["#ffffff", "#f4f6fa", "#e8f0fc", "#ffffff", "#1e1e1e", "#4a5260", "#195fcd", "#b4460a", "#195fcd",
                        "#00736b", "#6a3fb0", "#a8236a", "#197d37", "#be1e1e", "#b35c00", "#fff1de", "#ffffff"]),
    "day": (False, ["#fdf6e3", "#eee8d5", "#e6dfc8", "#f5eedb", "#073642", "#4f5f66", "#1e70ad", "#a8400f", "#1e6fae",
                    "#1d7a72", "#5a5fb0", "#b0286c", "#5f7000", "#c0281f", "#8f6c00", "#f6e7c1", "#fdf6e3"]),
    "dawn": (True, ["#32302f", "#3a3837", "#45403d", "#2b2928", "#ddc7a1", "#c3ad8c", "#d8a657", "#e78a4e", "#7daea3",
                    "#89b482", "#d3869b", "#e0b05f", "#a9b665", "#f2857e", "#d8a657", "#4a3a2a", "#282828"]),
    "dusk": (True, ["#24273a", "#1e2030", "#363a4f", "#1e2030", "#cad3f5", "#a5adcb", "#8aadf4", "#f5a97f", "#8aadf4",
                    "#8bd5ca", "#c6a0f6", "#f5bde6", "#a6da95", "#ed8796", "#eed49f", "#3a3348", "#1e2030"]),
    "night": (True, ["#1a221e", "#1f2a24", "#27372f", "#16201b", "#d4c8a0", "#acd4cf", "#2dd5b7", "#e5c736", "#8cd3cb",
                     "#63b07a", "#d2689c", "#d7c995", "#9eebb3", "#ff5345", "#e5c736", "#2b2a1a", "#1a221e"]),
}
KEYS = ["bg", "panel", "userBg", "bar", "fg", "fg2", "accent", "edit", "read", "search", "run", "other",
        "ok", "err", "warn", "approvalBg", "onFill"]


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def hexc(c):
    return "#%02x%02x%02x" % tuple(max(0, min(255, round(v))) for v in c)


def mix(a, b, t):
    """a toward b by t, as Palette.mix"""
    a, b = rgb(a), rgb(b)
    return hexc(tuple(x + (y - x) * t for x, y in zip(a, b)))


def lum(h):
    r, g, b = (v / 255 for v in rgb(h))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def hue(h):
    r, g, b = (v / 255 for v in rgb(h))
    return colorsys.rgb_to_hls(r, g, b)[0] * 360


def lifted(h, lightness, saturation=None):
    """the same hue at another lightness (and saturation): a dim colour of a picture made readable"""
    r, g, b = (v / 255 for v in rgb(h))
    hh, _, ss = colorsys.rgb_to_hls(r, g, b)
    return hexc(tuple(v * 255 for v in colorsys.hls_to_rgb(hh, lightness, ss if saturation is None else saturation)))


# Colours of the theme's own picture, where Velín's palette has none (picked by tools/palette.py):
# night = Osaka Jade (omarchy-osaka-jade-theme, backgrounds/osaka-jade-bg-2.jpg): jade leaves, the
# raspberry azaleas (hue ~350°, dim in the picture, lifted here) and the gold of the lamp.
# The second accent ("spark": spinners and action buttons): night = the raspberry of the azaleas,
# the others the pink / magenta of their own palette.
SPARK = {"night": lifted("#712734", 0.62, 0.72), "dawn": "#d3869b", "dusk": "#f5bde6", "day": "#b0286c", "classic": "#a8236a"}

EXTRA = {
    "night": {"bright_red": lifted("#712734", 0.66, 0.72), "bright_magenta": lifted("#712734", 0.74, 0.62),
              "bright_yellow": "#e8e770"},
}


# Velín's RoleLook: role -> (light theme, dark theme) base colour.
ROLES = {
    "orchestrator": ("#6d3fc0", "#b79bff"), "coder": ("#1d5fc4", "#6ea8ff"), "tester": ("#9a5a00", "#f0b429"),
    "kolega": ("#0b7a70", "#3fd0c0"), "reviewer": ("#b3261e", "#ff8f82"), "fable": ("#b0238a", "#f26bd0"),
    "advisor": ("#b0238a", "#f26bd0"), "maintainer": ("#2e7d32", "#6fcf7a"), "other": ("#5a6068", "#a0a6b0"),
}


def lin(v):
    s = v / 255
    return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4


def wcag(a, b):
    """WCAG contrast ratio (Palette.contrast)"""
    la, lb = (0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]) for c in (rgb(a), rgb(b)))
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


def role_colour(p, dark, base):
    """RoleLook.color: moved towards white / black until it reads 4.5:1 on bar, bg, panel, its own row tint and onFill"""
    def worst(c):
        return min(wcag(c, bg) for bg in (p["bar"], p["bg"], p["panel"], mix(p["bar"], c, 0.18), p["onFill"]))
    c = base
    for _ in range(40):
        if worst(c) >= 4.5:
            break
        c = mix(c, "#ffffff" if dark else "#000000", 0.08)
    return c


def readable(c, dark, grounds, need=4.5):
    """Palette.shiftUntil: towards white (dark theme) or black (light) until c reads `need` on every ground"""
    for _ in range(40):
        if min(wcag(c, g) for g in grounds) >= need:
            break
        c = mix(c, "#ffffff" if dark else "#000000", 0.08)
    return c


def theme(name, dark, colours):
    """Herdr's theme from a Velín palette. Velín's roles (Palette) stay whole:
    - ANSI (the terminal, so Claude Code too): red = err, green = ok, yellow = warn, blue = read,
      magenta = run (commands), cyan = the accent when it is cyan, else search; white = fg2;
    - Herdr's names: working = accent, blocked (waits for you) = warn, done = ok, unknown = other
      (Velín: SessionList / HeaderModel);
    - velin_<role> for the mods: edit, read, search, run, other, ok, err, warn, accent, and
      velin_<role>_bg, the tinted line background (Palette: bg mixed 16 % dark, 12 % light)."""
    p = dict(zip(KEYS, colours))
    x = EXTRA.get(name, {})
    # Velín tunes its colours on the window (bg); the mods also draw them on the panel, the bar and the
    # selected row, so each state, tool kind and the accent is moved (as Velín moves role colours) until
    # it reads 4.5:1 on all of them, its own tool-line tint and, for fills, under the text on fill.
    grounds = [p["bg"], p["panel"], p["bar"], p["userBg"]]
    tint = 0.16 if dark else 0.12
    for k in ["accent", "ok", "err", "warn", "edit", "read", "search", "run", "other"]:
        c = p[k]
        for _ in range(3):  # the line tint follows the colour
            c = readable(c, dark, grounds + [mix(p["bg"], c, tint), p["onFill"]])
        p[k] = c
    darkest = min([p["bg"], p["panel"], p["bar"]], key=lum)
    chrome = mix(darkest, "#000000", 0.4 if dark else 0.14)  # Velín: the window behind the cards
    border = mix(p["bg"], p["fg"], 0.25 if dark else 0.32)
    dim = readable(mix(p["fg2"], p["bg"], 0.35), dark, [p["bg"], p["panel"], p["bar"], p["userBg"]], 3)
    cyan = p["accent"] if 150 <= hue(p["accent"]) < 200 else p["search"]
    normal = [mix(p["bg"], p["fg"], 0.15) if dark else p["fg"], p["err"], p["ok"], p["warn"],
              p["read"], p["run"], cyan, p["fg2"]]
    toward = "#ffffff" if dark else "#000000"
    bright = [mix(c, toward, 0.22 if dark else 0.15) for c in normal]
    bright[0] = mix(p["bg"], p["fg"], 0.4)
    bright[7] = p["fg"]
    for i, key in enumerate(["", "bright_red", "bright_green", "bright_yellow", "bright_blue", "bright_magenta", "bright_cyan"]):
        if key in x:
            bright[i] = x[key]
    # The terminal's selection: the accent mixed into the background, as strong as it can be while the
    # text on it still reads 4.5:1, and at least 1.6:1 against the background so a selection is seen.
    selection = p["userBg"]
    for t_ in [x / 100 for x in range(50, 9, -2)]:
        cand = mix(p["bg"], p["accent"], t_)
        if wcag(p["fg"], cand) >= 4.5 and wcag(cand, p["bg"]) >= 1.6:
            selection = cand
            break
    roles = {f"velin_{k}": p[k] for k in ["accent", "edit", "read", "search", "run", "other", "ok", "err", "warn"]}
    roles.update({f"velin_{k}_bg": mix(p["bg"], p[k], tint) for k in ["edit", "read", "search", "run", "other"]})
    roles["velin_approval_bg"] = p["approvalBg"]
    spark = SPARK[name]
    for _ in range(3):  # readable as text on every surface and under the text on fill
        spark = readable(spark, dark, grounds + [mix(p["bg"], spark, tint), p["onFill"]])
    roles["velin_spark"] = spark
    roles["velin_spark_bg"] = mix(p["bg"], spark, tint)
    for role, (light, dark_base) in ROLES.items():  # RoleLook: the stripe, the badge, the role word
        c = readable(role_colour(p, dark, dark_base if dark else light), dark, grounds)
        roles[f"velin_role_{role}"] = c
    return {
        "background": p["bg"],
        "foreground": p["fg"],
        "selection": selection,
        "cursor": p["accent"],
        "ansi": normal + bright,
        "colors": {
            "canvas": chrome,
            "chrome": p["bar"],
            "surface": p["panel"],
            "popover": p["panel"],
            "raised": p["userBg"],
            "hover": mix(p["bg"], p["fg"], 0.08),
            "selected": p["userBg"],
            "border": border,
            "input": mix(p["bg"], p["fg"], 0.45),
            "muted": p["fg2"],
            "dim": dim,
            "accent": p["accent"],
            "accent_foreground": p["onFill"],
            "solid": p["accent"],
            "solid_foreground": p["onFill"],
            "working": p["accent"],
            "blocked": p["warn"],
            "done": p["ok"],
            "idle": dim,
            "unknown": p["other"],
            **roles,
        },
    }


def main():
    out = pathlib.Path(__file__).resolve().parent.parent / "themes"
    out.mkdir(exist_ok=True)
    for name, (dark, colours) in PALETTES.items():
        path = out / f"velin-{name}.json"
        path.write_text(json.dumps(theme(name, dark, colours), indent=2) + "\n")
        print(path.relative_to(out.parent))


if __name__ == "__main__":
    main()
