// Slice avatar, pure part (Velín's model/RobotSequence): which sequence the agent's state asks
// for, and when a waiting robot sleeps or goes for a ride. No Herdr, no UI.

/** a working turn is shown as the "event" sequence for this long, then as reading or thinking */
export const EVENT_MS = 2000;
/** a waiting robot rides only after it has idled this long */
export const RIDE_AFTER_IDLE_MS = 20000;

/**
 * starting = wake, working = event for the first 2 s, then read (the last tool reads or searches)
 * or think, approval = blocked, ready = error / done for a few seconds after a turn (error 8 s,
 * done 6 s), else idle, ended = sleep. Returns {name, ttlMs} (0 = until the state changes).
 * state: "starting" | "working" | "approval" | "ready" | "ended"; last: "error" | "turn_end" | null.
 */
export function choose(state, workingMs, lastToolReads, last) {
  switch (state) {
    case "starting": return { name: "wake", ttlMs: 0 };
    case "working": return workingMs < EVENT_MS ? { name: "event", ttlMs: EVENT_MS } : { name: lastToolReads ? "read" : "think", ttlMs: 0 };
    case "approval": return { name: "blocked", ttlMs: 0 };
    case "ready": return last === "error" ? { name: "error", ttlMs: 8000 }
      : last === "turn_end" ? { name: "done", ttlMs: 6000 } : { name: "idle", ttlMs: 0 };
    default: return { name: "sleep", ttlMs: 0 };
  }
}

/** the Kolega's nudge for an agent that waits for approval shows "blocked" this long */
export const NUDGE_BLOCKED_MS = 3000;

/**
 * The Kolega's eye by its real workflow (conv: shared/agent.js conversation, moment: kolegaMoment).
 * No turn running = sleep at once; a turn: blocked first if the nudge was an approval, then talk (spai add|log),
 * think (searching, nothing yet) or read (the transcript); after a turn that wrote: done 3 s, then sleep;
 * an error: error 4 s, then sleep. A sleeping robot wakes by itself (Robot.setState). `then` = what follows a short state.
 */
export function chooseKolega(conv, moment) {
  switch (conv.state) {
    case "starting": return { name: "wake", ttlMs: 0 };
    case "approval": return { name: "blocked", ttlMs: 0 };
    case "working":
      if (moment.blocked && conv.workingMs < NUDGE_BLOCKED_MS) return { name: "blocked", ttlMs: 0 };
      return { name: { write: "talk", read: "read" }[moment.kind] ?? "think", ttlMs: 0 };
    case "ready":
      if (conv.last === "error") return { name: "error", ttlMs: 4000, then: "sleep" };
      if (conv.last === "turn_end" && moment.wrote) return { name: "done", ttlMs: 3000, then: "sleep" };
      return { name: "sleep", ttlMs: 0, then: "sleep" };
    default: return { name: "sleep", ttlMs: 0, then: "sleep" };
  }
}

/** an idle robot falls asleep by itself after sleepMs (0 = never) */
export function fallsAsleep(cur, want, sleepMs, idleMs) {
  return cur === "idle" && want === "idle" && sleepMs > 0 && idleMs > sleepMs;
}

/** a waiting robot goes for a ride when its time (nextRide) has come and it has idled for 20 s */
export function goesForRide(cur, want, now, nextRide, idleMs) {
  return cur === "idle" && want === "idle" && now > nextRide && idleMs > RIDE_AFTER_IDLE_MS;
}
