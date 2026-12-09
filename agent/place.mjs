// Placement of a started agent: Herdr shows a terminal that carries herdr.space / herdr.tab labels in that
// space and tab (an unknown tab id becomes a new tab), so the agent opens in the starter's project, not in
// whichever project the window shows. See docs/herdr/AGENTS.md.
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";

// the herdr.tab id inside tabLabels' result, or null
export const tabIdOf = (labels) => labels.find((l) => l.startsWith("herdr.tab="))?.slice(10) ?? null;

// Name the tab the labels made (Herdr numbers it otherwise); the app may not know it yet, so retry. Never throws.
export function nameTab(labels, name, sleep, tries = 40) {
  const id = tabIdOf(labels);
  for (let i = 0; id && i < tries; i++, sleep(500)) {
    const r = spawnSync("herdr-app", ["do", "tab.rename", "--id", id, "--name", name], { encoding: "utf8", windowsHide: true });
    if (r.status === 0 && !/"error"/.test(r.stdout)) return true;
  }
  return false;
}

// hc run arguments pinning a new tab to the starter's space; [] when the starter has no space label.
export function tabLabels(starterLabels, newId = "tb" + randomUUID().replaceAll("-", "")) {
  const space = String(starterLabels?.["herdr.space"] ?? "").replace(/^.*\//, ""); // drop a `machine/` prefix
  return space ? ["--label", `herdr.space=${space}`, "--label", `herdr.tab=${newId}`] : [];
}
