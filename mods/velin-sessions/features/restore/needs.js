// Does this terminal need "Obnovit v roli"? A kept terminal that was an agent (velin.role label) and that herdr-core
// brought back as a plain shell. Twin of needsRestore in agent/restore.mjs (a mod cannot import outside its folder;
// tools/restore.test.mjs runs both on the same cases).
const SHELLS = ["pwsh", "powershell", "bash", "sh", "cmd"];
const base = (s) => String(s ?? "").split(/[\\/]/).pop().toLowerCase().replace(/\.exe$/, "");

export function needsRestore(t) {
  const fg = t?.foreground;
  return Boolean(t?.labels?.["velin.role"]) && t.state === "live" && [base(fg?.name), base(fg?.argv?.[0])].some((b) => SHELLS.includes(b));
}
