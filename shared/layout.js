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

/** True when the node exists and is hidden. */
export function isHidden(tree, id) {
  return findNode(tree, id)?.hidden === true;
}

/** The blocks around the centre that full screen hides. */
export const SIDE_BLOCKS = ["sessions", "side", "panel"];

/** Full screen: the session list and the side panel are both hidden. */
export function isFullScreen(tree) {
  return isHidden(tree, "sessions") && isHidden(tree, "side");
}

/** Hides the side blocks (remembering the shown ones in store) or shows exactly those again.
 *  store = { get(): string[], set(value) }; only blocks present in the tree are touched. */
export function toggleFullScreen(run, tree, store) {
  const has = (id) => !!findNode(tree, id);
  if (!isFullScreen(tree)) {
    store.set(SIDE_BLOCKS.filter((id) => has(id) && !isHidden(tree, id)));
    for (const id of SIDE_BLOCKS) if (has(id)) run("layout.hide", { id });
    return;
  }
  const saved = store.get();
  const ids = Array.isArray(saved) && saved.length ? saved : ["sessions", "side"];
  for (const id of ids) if (has(id)) run("layout.show", { id });
  store.set([]);
}

/** Shows a child of the centre stack (the chat or the kanban). */
export function showCentre(run, child) {
  run("layout.select", { stack: "center", child });
}
