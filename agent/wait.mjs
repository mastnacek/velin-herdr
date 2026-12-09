// Decision of `agent wait`, kept pure so it can be tested without a terminal.
export function waitStep({ name = "agent", until, state, live, sawWorking, elapsedMs, timeoutMs = Infinity, graceMs }) {
  graceMs ??= Math.min(30000, timeoutMs / 2); // a short timeout must still leave room to report idle
  if (!live) {
    if (until === "ended") return { done: { ok: true, state: "ended" } };
    return { fail: [`${name} has ended`, "ended"] };
  }
  if (until === "approval" && state === "blocked") return { done: { ok: true, state } };
  if (until === "idle") {
    if (state === "blocked") return { fail: [`${name} waits for the user's approval`, "approval"] };
    // idle right after a start or send is not the end: the turn may not have begun yet
    if ((state === "idle" || state === "done") && (sawWorking || elapsedMs >= graceMs)) return { done: { ok: true, state } };
  }
  return { next: true };
}
