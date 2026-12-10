// Pure part of shared/settings.js (no herdr import, so tools/settings.test.mjs can load it).

export const DEFAULTS = {
  wallpaper: false, // the theme's wallpaper under the window
  terminalOpacity: 0.78, // with the wallpaper: how much the theme's background covers it behind the terminal
  robot: true, // smooth robot (frame timer)
  robotSleep: 5, // minutes of quiet before the robot falls asleep (0 = never)
  avatars: "robot", // figure set of the session list: "robot" | "meiji" (a role without a figure in the set keeps its robot)
  focusOnApproval: true, // show the terminal of an agent or the orchestrator that waits for approval
  place: "praha",
  lat: 50.08,
  lon: 14.42,
  spai: "", // the spai program; empty = from PATH
};

/** Parses the file text: { saved } (an object; {} for a missing or blank file) or { error } (a reason). */
export function parseFile(text) {
  if (text == null || !String(text).trim()) return { saved: {} };
  try {
    const saved = JSON.parse(text);
    if (saved && typeof saved === "object" && !Array.isArray(saved)) return { saved };
    return { error: "není to objekt JSON" };
  } catch (e) {
    return { error: String(e?.message ?? e) };
  }
}

/** The new file content: defaults, then what the file has, then the patch; { error } when the file is unreadable. */
export function nextSettings(fileText, patch) {
  const { saved, error } = parseFile(fileText);
  return error ? { error } : { next: { ...DEFAULTS, ...saved, ...patch } };
}
