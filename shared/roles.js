// Shared by every mod (install.sh copies it): Velín's RoleLook. The role of a Herdr session, its
// colour (themes: velin_role_<role>; only the stripe, icon and role word: rows and discs take the
// theme's own surfaces, so they fit every theme) and its
// Lucide icon (shared/icons/<icon>.svg, stroke = currentColor, tinted with text_color).
// Herdr has no roles: a session's role is a role name in its tab or pane name; else the
// project's first session is the orchestrator and the rest are "other".

import { div, svg } from "gpui-kit";

export const ROLES = {
  orchestrator: "workflow", coder: "code", tester: "flask-conical", kolega: "eye", reviewer: "search-check",
  fable: "sparkles", advisor: "sparkles", maintainer: "refresh-cw", other: "bot",
};

/** the role of the hc label velin.role if it names a known role; else the one named in the tab or pane
 *  name; the first session of a project is the orchestrator */
export function roleOf(names, first, label) {
  if (label !== "other" && Object.hasOwn(ROLES, label)) return label;
  const words = names.filter(Boolean).join(" ").toLowerCase().split(/[^a-z0-9]+/); // "kolega-velin-herdr" names the kolega: "-" and "_" separate words
  return Object.keys(ROLES).find((r) => r !== "other" && words.includes(r)) ?? (first ? "orchestrator" : "other");
}

/** a toward b by t (Velín's Palette.mix), #rrggbb */
export function mix(a, b, t) {
  const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [n(a), n(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

/** the role's colour in the theme; Herdr's accent / muted on a theme without it */
export function roleColour(t, role) {
  return t[`velin_role_${role}`] ?? (role === "orchestrator" ? t.accent : t.muted);
}

/** the round badge: a disc of the role's colour mixed into what lies around it (bg), the icon in the
 *  colour (RoleStyle.drawBadge), so it sits on any theme */
export function badge(mod, t, role, bg, d = 26) {
  const color = roleColour(t, role);
  const s = Math.round((d * 3) / 5);
  const fill = /^#[0-9a-f]{6}$/i.test(bg ?? "") && /^#[0-9a-f]{6}$/i.test(color) ? mix(bg, color, 0.2) : t.raised;
  return div().flex_none().size(d).rounded(d / 2).bg(fill).flex().items_center().justify_center()
    .child(svg(`mods/${mod}/shared/icons/${ROLES[role] ?? "bot"}.svg`).size(s).text_color(color));
}
