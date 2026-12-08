// Status colours of a SPAI entry, shared by the Kanban and the Kolega's notes. Colours only from the theme.

/** Velín's BoardPainter.statusColor with the theme's own role names (a fallback for foreign themes) */
export function statusColor(t, key) {
  return {
    inbox: t.velin_run ?? t.accent,
    todo: t.velin_accent ?? t.accent,
    working: t.velin_warn ?? t.blocked,
    waiting: t.velin_search ?? t.accent,
    done: t.velin_ok ?? t.done,
    cancelled: t.muted,
    idea: t.velin_read ?? t.accent,
    note: t.dim,
    other: t.velin_other ?? t.muted,
  }[key] ?? t.muted;
}

/** The soft background of a status chip: the tone of the same role where the theme has one, else the surface. */
export function statusBg(t, key) {
  return {
    inbox: t.velin_run_bg,
    todo: t.velin_spark_bg,
    waiting: t.velin_search_bg,
    idea: t.velin_read_bg,
    other: t.velin_other_bg,
  }[key] ?? t.surface;
}
