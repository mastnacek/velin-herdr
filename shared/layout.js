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

/** The node with this id, or null. */
export function findNode(node, id) {
  if (!node || typeof node !== "object") return null;
  if (node.id === id) return node;
  for (const c of node.children ?? []) {
    const r = findNode(c, id);
    if (r) return r;
  }
  return null;
}

/** Shows a side panel ("files" | "changes"); a click on the one already shown hides the panel. */
export function togglePanel(run, root, child) {
  const panel = findNode(root, "panel"), body = findNode(root, "panel-body");
  if (panel && !panel.hidden && body?.active === child) return run("layout.hide", { id: "panel" });
  run("layout.select", { stack: "panel-body", child });
  run("layout.show", { id: "panel" });
}

/** Shows a child of the centre stack (the chat or the kanban). */
export function showCentre(run, child) {
  run("layout.select", { stack: "center", child });
}
