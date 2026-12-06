// The layout as shown now (the layout plus the person's saved clicks): which child a stack shows.
export function activeChild(node, id) {
  if (!node || typeof node !== "object") return null;
  if (node.id === id) return node.active ?? null;
  for (const c of node.children ?? []) {
    const r = activeChild(c, id);
    if (r) return r;
  }
  return null;
}

/** Shows a child of the centre stack (the chat or the kanban). */
export function showCentre(run, child) {
  run("layout.select", { stack: "center", child });
}
