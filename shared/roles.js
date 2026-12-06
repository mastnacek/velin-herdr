// Shared by every mod (install.sh copies it): Velín's RoleLook. The role of a Herdr session, its
// colour (themes: velin_role_<role>, _tint for the selected row, _badge for the disc) and its
// Lucide icon (shared/icons/<icon>.svg, stroke = currentColor, tinted with text_color).
// Herdr has no roles: a session's role is a role name in its tab or pane name; else the
// project's first session is the orchestrator and the rest are "other".

import { div, svg } from "gpui-kit";

export const ROLES = {
  orchestrator: "workflow", coder: "code", tester: "flask-conical", kolega: "eye", reviewer: "search-check",
  fable: "sparkles", advisor: "sparkles", maintainer: "refresh-cw", other: "bot",
};

/** the role named in the tab or pane name; the first session of a project is the orchestrator */
export function roleOf(names, first) {
  const words = names.filter(Boolean).join(" ").toLowerCase().split(/[^a-z0-9_-]+/);
  return Object.keys(ROLES).find((r) => r !== "other" && words.includes(r)) ?? (first ? "orchestrator" : "other");
}

/** the role's colours in the theme; Herdr's accent / dim on a theme without them */
export function roleColours(t, role) {
  const c = t[`velin_role_${role}`] ?? (role === "orchestrator" ? t.accent : t.muted);
  return { color: c, tint: t[`velin_role_${role}_tint`] ?? t.selected, badge: t[`velin_role_${role}_badge`] ?? t.raised };
}

/** the round badge: a disc in a light tint of the colour, the icon in the colour (RoleStyle.drawBadge) */
export function badge(mod, t, role, d = 26) {
  const { color, badge: fill } = roleColours(t, role);
  const s = Math.round((d * 3) / 5);
  return div().flex_none().size(d).rounded(d / 2).bg(fill).flex().items_center().justify_center()
    .child(svg(`mods/${mod}/shared/icons/${ROLES[role] ?? "bot"}.svg`).size(s).text_color(color));
}
