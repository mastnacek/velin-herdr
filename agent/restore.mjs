// "Obnovit v roli": an agent terminal that herdr-core recovered as a plain shell is relaunched in its role.
// Pure parts (tools/restore.test.mjs); `agent restore` in velin-agent.mjs does the hc calls.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CACHE } from "./watch-lib.mjs";

const SHELLS = ["pwsh", "powershell", "bash", "sh", "cmd"];
const base = (s) => String(s ?? "").split(/[\\/]/).pop().toLowerCase().replace(/\.exe$/, "");

/** the shell a terminal's foreground is ("pwsh", ...) or null */
export function shellOf(t) {
  const fg = t?.foreground;
  return [base(fg?.name), base(fg?.argv?.[0])].find((b) => SHELLS.includes(b)) ?? null;
}

/** a live terminal with a velin.role label whose foreground is a shell: it was an agent and is not any more */
export const needsRestore = (t) => Boolean(t?.labels?.["velin.role"]) && t.state === "live" && shellOf(t) !== null;

/** the command line to paste into `shell`: velin-agent launch <role> [--resume <session>], every word quoted */
export function restoreLine(shell, { node, cli, role, sessionId }) {
  const words = [node, cli, "launch", role, ...(sessionId ? ["--resume", sessionId] : [])];
  const b = base(shell);
  if (b === "pwsh" || b === "powershell") return `& ${words.map((w) => `'${w.replaceAll("'", "''")}'`).join(" ")}`;
  if (b === "cmd") return words.map((w) => `"${w}"`).join(" ");
  return words.map((w) => `'${w.replaceAll("'", "'\\''")}'`).join(" ");
}

/** `agent restore`: paste the relaunch into the recovered shell, never into a running program */
export function restoreAgent(t, { cli, Fail, send }) {
  if (!needsRestore(t)) throw new Fail(`${t.name || t.address}: not a recovered agent (live, with a role, in a shell)`, "not_restorable");
  let sessionId;
  try { sessionId = JSON.parse(readFileSync(join(CACHE, "status", `${t.address}.json`), "utf8")).session_id; } catch {}
  const role = t.labels["velin.role"];
  send(restoreLine(shellOf(t), { node: process.execPath, cli, role, sessionId }));
  return { ok: true, address: t.address, role, resumed: Boolean(sessionId) };
}
