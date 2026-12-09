// Slice avatar (Velín's features/avatar, RobotAvatar): the robot ("Kolega") that lives by the
// agent's state, played from Velín's sprite sheets (sheets/, made by tools/robot.mjs): the default
// robot or a role's own (coder, tester, reviewer, advisor, kolega).
//
// Sequences: idle, event, read, think, blocked, done, error, sleep (loops), wake and ride (once, then
// back to idle), glasses_on / read_g / glasses_off (glasses while the agent reads). A waiting robot
// sometimes goes for a ride and falls asleep after sleepMin minutes (0 = never). A click wakes a
// sleeping robot or makes an idle one jump. Velín's "talk" (the voice) has no counterpart here, except for the Kolega.
// The Kolega's "talk" is writing an insight (spai add|log). Rules: model/sequence.js. The slice imports no other slice.

import { div, image } from "gpui-kit";
import { SHEETS, SETS } from "./sheets/sheets.js";
import { choose, chooseKolega, fallsAsleep, goesForRide } from "./model/sequence.js";

/** the sheet of a role in the chosen set (a figure), else its robot (robot_<role>_sheet), else the default robot */
export function sheetOf(role, set = "robot") {
  const ok = role && /^[a-z0-9_-]+$/.test(role);
  const own = Object.hasOwn(SETS, set) && ok && Object.hasOwn(SETS[set], role) && SETS[set][role];
  return own || (ok && Object.hasOwn(SHEETS, role) && SHEETS[role]) || SHEETS[""];
}

/** the roles that have their own robot */
export const ROLES = Object.keys(SHEETS).filter(Boolean);

export class Robot {
  constructor(role = "", sleepMs = 5 * 60000, set = "robot") {
    this.sheet = sheetOf(role, set);
    this.zoom = 1;
    this.role = role;
    this.set = set;
    this.sleepMs = sleepMs;
    this.cur = "idle";
    this.want = "";
    this.then = "idle"; // where a short state (done, error, event) leads
    this.pending = null; // after a sleeping robot has woken up: the sequence it was asked for meanwhile
    this.frame = 0;
    this.wearing = false; // glasses on (it wears them while the agent reads)
    this.expiresAt = 0;
    this.idleSince = Date.now();
    this.nextRide = Date.now() + 60000 + 60000 * Math.floor(Math.random() * 2);
  }

  /** whether the sheet has this sequence (all its cells inside the picture) */
  has(name) {
    const s = this.sheet.seq[name];
    return Boolean(s) && Math.floor((s[0] + s[1] - 1) / this.sheet.cols) < this.sheet.rows;
  }

  /** the robot follows the agent: the sequence its state asks for (RobotSequence) */
  follow(conv, moment) {
    // moment (shared/agent.js kolegaMoment) only for the Kolega: its own workflow; every other role the generic rules
    const ch = moment ? chooseKolega(conv, moment) : choose(conv.state, conv.workingMs, conv.lastToolReads, conv.last);
    this.setState(ch.name, ch.ttlMs, ch.then);
  }

  /**
   * The sequence the agent's state asks for. The same name again changes nothing; ttlMs > 0 makes it
   * a short one (done, error, event): after it the robot goes to `then` (default idle) until a different state is asked for.
   */
  setState(name, ttlMs, then = "idle") {
    if (!this.sheet.seq[name] || name === this.want) return;
    this.want = name;
    this.then = then;
    this.expiresAt = ttlMs > 0 ? Date.now() + ttlMs : 0;
    if (this.cur === "glasses_on" || this.cur === "glasses_off") {
      this.pending = name; // putting the glasses on or off is not interrupted; the wanted state follows
    } else if (this.cur === "sleep" && name !== "sleep" && this.sheet.seq.wake) {
      this.pending = name; // it wakes up first, then does what was asked
      this.start("wake");
    } else {
      this.pending = null;
      this.begin(name);
    }
  }

  /** Reading: glasses on first (once), then reading in them; any other state: glasses off first (once). */
  begin(name) {
    const glasses = this.sheet.seq.glasses_on && this.sheet.seq.glasses_off && this.sheet.seq.read_g;
    if (!glasses) {
      this.start(name);
    } else if (name === "read") {
      if (this.wearing) {
        this.start("read_g");
      } else {
        this.wearing = true;
        this.pending = "read_g";
        this.start("glasses_on");
      }
    } else if (this.wearing) {
      this.wearing = false;
      this.pending = name;
      this.start("glasses_off");
    } else {
      this.start(name);
    }
  }

  start(name) {
    if (!this.has(name)) name = "idle"; // a sheet without this sequence: the robot simply does not do it
    this.cur = name;
    this.frame = 0;
    if (name === "idle") this.idleSince = Date.now();
  }

  /** a click: wakes a sleeping robot, makes a waiting one jump */
  click() {
    if (this.cur === "sleep") {
      this.pending = this.then === "sleep" ? "sleep" : this.want === "sleep" ? "idle" : this.want; // the Kolega dozes off again
      this.start("wake");
    } else if (this.cur === "idle") {
      this.expiresAt = Date.now() + 1500;
      this.start("event");
    }
  }

  /** one frame (fps of the sheet, 10 per second) */
  tick() {
    const s = this.sheet.seq[this.cur];
    if (!s) return;
    const now = Date.now();
    this.frame++;
    if (this.frame >= s[1]) {
      if (s[2]) {
        this.frame = 0;
      } else {
        // wake / ride / glasses are played once; then what the robot was asked for meanwhile, else idle
        const next = this.pending ?? "idle";
        this.pending = null;
        if (next === "read_g") this.start(next); // the glasses are on now: reading in them
        else this.begin(next);
        return;
      }
    }
    // idle for a long time: falls asleep by itself (it wakes up when the agent has something to do)
    if (fallsAsleep(this.cur, this.want, this.sleepMs, now - this.idleSince) && this.sheet.seq.sleep) {
      this.start("sleep");
      return;
    }
    // a short state is over: back to idle, the Kolega's to sleep (the wanted state stays, so it does not restart)
    if (this.expiresAt > 0 && now > this.expiresAt && this.cur !== this.then) {
      this.expiresAt = 0;
      this.start(this.then);
      return;
    }
    // a waiting robot sometimes goes for a ride (60-180 s of idling, as in the tamagotchi)
    if (goesForRide(this.cur, this.want, now, this.nextRide, now - this.idleSince) && this.sheet.seq.ride) {
      this.nextRide = now + 60000 + Math.random() * 120000;
      this.start("ride");
    }
  }

  /** Without frame stepping (the smooth robot switched off): what Velín would show, minus the
   *  one-shot sequences, which need frames. Short states end, an idle robot falls asleep. */
  still() {
    const now = Date.now();
    let name = this.want || "idle";
    if (name === "wake" || name === "ride") name = "idle";
    if (this.expiresAt > 0 && now > this.expiresAt) name = this.then;
    if (name === "idle" && this.sleepMs > 0 && now - this.idleSince > this.sleepMs) name = "sleep";
    if (name !== this.lastStill && name === "idle") this.idleSince = now;
    this.lastStill = name;
    return this.has(name) ? name : "idle";
  }

  /** the cell of frame `frame` of sequence `name`, drawn at the sheet's scale */
  cell(name, frame) {
    const sh = this.sheet;
    const s = sh.seq[name] ?? sh.seq.idle;
    const n = s[0] + Math.min(frame, s[1] - 1);
    const [cw, ch] = sh.cell;
    const k = sh.scale / this.zoom;
    return div().absolute().top(0).left(0).w(cw * k).h(ch * k).overflow_hidden()
      .child(image(sh.image).absolute().left(-(n % sh.cols) * cw * k).top(-Math.floor(n / sh.cols) * ch * k)
        .w(sh.size[0] / this.zoom).h(sh.size[1] / this.zoom));
  }

  // Lengths are logical pixels, which the app's zoom multiplies; the sheet is drawn one sheet pixel to one
  // screen pixel (zoom = the app's zoom), so it is never resampled.
  get width() { return (this.sheet.cell[0] * this.sheet.scale) / this.zoom; }
  get height() { return (this.sheet.cell[1] * this.sheet.scale) / this.zoom; }
}

// Velín's words under the robot, per sequence.
const WORDS = {
  idle: "Připraven", event: "Pracuje", read: "Čte", read_g: "Čte", glasses_on: "Čte", think: "Přemýšlí",
  blocked: "Čeká na vás", done: "Hotovo", error: "Chyba", sleep: "Spí", wake: "Probouzí se",
  ride: "Projíždí se", talk: "Zapisuje", glasses_off: "Připraven",
};

/**
 * The robots of the agents: one Robot per agent (each keeps its own state), and the frame timer.
 * Frames run only while wanted() says so (smooth on, the window presented, the panel shown): every
 * frame redraws the whole window. Otherwise a tick returns at once, without a redraw. Off: the wanted
 * sequence's two frames swap natively.
 */
export class Avatar {
  constructor(wanted) {
    this.robots = {}; // agent address -> Robot
    this.wanted = wanted;
    this.current = null;
  }

  robot(address, role, sleepMs, set = "robot") {
    let r = this.robots[address];
    if (!r || r.role !== role || r.set !== set) r = this.robots[address] = new Robot(role, sleepMs, set);
    r.sleepMs = sleepMs;
    this.current = r;
    return r;
  }

  /** forgets the robots of agents that are gone */
  keep(addresses) {
    for (const a of Object.keys(this.robots)) if (!addresses.includes(a)) delete this.robots[a];
  }

  /** starts the frame timer; call once, from init. Every robot drawn steps (one per session row). */
  start(cx, fps = 10) {
    cx.timer.every(Math.round(1000 / fps), (cx) => {
      const all = Object.values(this.robots);
      if (!all.length || !this.wanted()) return;
      for (const r of all) r.tick();
      cx.notify();
    });
  }

  /** the robot and what it does, as an element; smooth = frame stepping, else the native swap */
  element(t, robot, smooth, id = "robot") {
    const name = smooth ? robot.cur : robot.still();
    const box = div().id(id).relative().flex_none().w(robot.width).h(robot.height).cursor_pointer()
      .on_click((_e, cx) => { robot.click(); cx.notify(); });
    if (smooth) return { el: box.child(robot.cell(name, robot.frame)), word: WORDS[name] ?? name, name };
    // Over-range opacities clamp, so each frame is fully on or off for half the period: a crisp swap.
    const s = robot.sheet.seq[name];
    const half = Math.floor((s?.[1] ?? 2) / 2);
    const period = Math.max(400, ((s?.[1] ?? 10) * 1000) / robot.sheet.fps);
    return {
      el: box
        .child(robot.cell(name, 0).loop("opacity", { from: 7, to: -6, period, easing: "linear" }))
        .child(robot.cell(name, half).loop("opacity", { from: -6, to: 7, period, easing: "linear" })),
      word: WORDS[name] ?? name,
      name,
    };
  }
}
