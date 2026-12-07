// Earlier sessions of the folder (Velín's history slice), opened as a popup with props { folder }: newest first,
// grouped by day. A row: a stripe in the colour of who started the session (person, agent, note), the time and the
// kind, the first message and under it the last one, the size (coloured by how long the session is) and the id.
// A click resumes the session in a new tab (plain Claude Code, `--resume`); the session running now is washed in
// the ok colour, marked and cannot be chosen.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, props, closeOverlay, checking, spaces, panes, agents, home, appHome, readTextFile, run, exec } from "herdr";
import { projectOf, mangle } from "./shared/insights.js";

const pad = (n) => String(n).padStart(2, "0");
const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const dayKey = (ms) => { const d = new Date(ms); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
/** "Dnes", "Včera", else "d. M. yyyy". */
const dayLabel = (ms) => {
  const now = new Date(), k = dayKey(ms);
  if (k === dayKey(now)) return "Dnes";
  if (k === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return "Včera"; // the calendar day, not now - 24 h
  const d = new Date(ms);
  return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`;
};
const kb = (n) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} kB` : `${(n / 1048576).toFixed(1)} MB`);
/** A colour with a faint alpha (the same trick as the context fill of a session row), or null for a non-hex colour. */
const tint = (c, alpha = "22") => (/^#[0-9a-f]{6}$/i.test(c ?? "") ? `${c}${alpha}` : null);

export default class History extends View {
  init(_props, cx) {
    // a popup does not take the keyboard when it opens: without the focus Esc goes to the terminal behind it
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.list = null; // null: loading
    this.running = new Set();
    this.error = "";
    if (checking()) return;
    const space = spaces().find((s) => s.active);
    this.space = space?.id;
    // opened by hand (the palette) there are no props: the project of the shown space
    this.folder = props()?.folder || projectOf(space, panes());
    const folder = this.folder, dir = `${home()}/.cache/velin-herdr/status`, addresses = agents().map((a) => a.address);
    cx.spawn(async (cx) => {
      try {
        // a mod cannot stat or open files: a Node script lists the transcripts
        const r = await exec("node", [`${appHome()}/velin/agent/history.mjs`, `${home()}/.claude/projects/${mangle(folder)}`], { timeout: 30000 });
        let out = null;
        try { out = JSON.parse(r.stdout); } catch {}
        if (r.code !== 0 || !Array.isArray(out)) throw new Error(out?.error || (r.stderr || r.stdout || "history.mjs").trim().split("\n")[0]);
        this.list = out;
        for (const a of addresses) {
          try { const id = JSON.parse(await readTextFile(`${dir}/${a}.json`)).session_id; if (id) this.running.add(id); } catch {}
        }
      } catch (e) { this.error = String(e?.message ?? e); this.list = []; }
      cx.notify();
    });
  }

  resume(s) {
    closeOverlay(props().overlay);
    run("tab.new", { space: this.space, folder: this.folder, name: `obnovené ${s.id.slice(0, 8)}`, argv: ["claude", "--resume", s.id] });
  }

  render(cx) {
    const t = theme();
    const ok = t.velin_ok ?? t.done, warn = t.velin_warn ?? t.blocked, err = t.velin_err ?? t.blocked;
    const kinds = {
      person: { word: "člověk", colour: t.accent },
      agent: { word: "agent", colour: t.velin_spark ?? t.accent },
      note: { word: "oznámení", colour: t.dim },
    };
    // a bigger transcript means a longer, dearer session to resume
    const sizeColour = (n) => (n >= 5 * 1048576 ? err : n >= 1048576 ? warn : n >= 300 * 1024 ? ok : t.muted);
    const chip = (text, colour, size = 10.5) => div().flex_none().px(5).py(1).rounded(4).text_size(size).text_color(colour)
      .when(Boolean(tint(colour)), (el) => el.bg(tint(colour))).child(text);

    const row = (s) => {
      const live = this.running.has(s.id), k = kinds[s.kind] ?? kinds.person, wash = live ? tint(ok, "1a") : null;
      return h_flex().id(`s-${s.id}`).w_full().min_w(0).rounded(6).overflow_hidden()
        .when(Boolean(wash), (el) => el.bg(wash))
        .when(!live, (el) => el.cursor_pointer().hover((x) => x.bg(t.hover)).on_click(() => this.resume(s)))
        .child(div().flex_none().self_stretch().w(3).bg(k.colour))
        .child(h_flex().flex_1().min_w(0).gap(10).px(8).py(6).items_start()
          .child(v_flex().flex_none().w(46).gap(1)
            .child(div().text_size(12.5).font_bold().text_color(t.foreground).child(hhmm(s.time)))
            .child(div().text_size(9.5).text_color(k.colour).child(k.word)))
          .child(v_flex().flex_1().min_w(0).gap(2)
            .child(div().w_full().truncate().text_size(12.5).font_semibold().text_color(t.foreground).child(s.first || "(bez zprávy)"))
            .when(Boolean(s.last), (el) => el.child(h_flex().w_full().min_w(0).text_size(11)
              .child(div().flex_none().text_color(k.colour).child("↳ "))
              .child(div().flex_1().min_w(0).truncate().text_color(t.dim).child(s.last)))))
          .child(v_flex().flex_none().items_end().gap(3)
            .child(live ? chip("běží", ok) : chip(kb(s.size), sizeColour(s.size)))
            .child(div().text_size(9.5).text_color(t.dim).child(s.id.slice(0, 8)))));
    };
    const heading = (ms) => h_flex().id(`d-${dayKey(ms)}`).w_full().gap(8).items_center().px(8).pt(8).pb(2)
      .child(div().flex_none().text_size(10.5).font_bold().text_color(t.muted).child(dayLabel(ms)))
      .child(div().flex_1().h(1).bg(t.border));

    const list = this.list ?? [], rows = [];
    let last = null;
    for (const s of list) {
      const k = dayKey(s.time);
      if (k !== last) { rows.push(heading(s.time)); last = k; }
      rows.push(row(s));
    }
    const live = list.filter((s) => this.running.has(s.id)).length;

    return v_flex().id("history").track_focus(this.handle).size_full().min_h(0).p(10).gap(6).rounded(8).bg(t.popover)
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(props().overlay); cx.stop_propagation(); } })
      .child(h_flex().items_center().px(4)
        .child(div().flex_none().w(28)) // as wide as "Esc": keeps the title in the middle
        .child(v_flex().flex_1().items_center()
          .child(div().text_size(13).font_semibold().text_color(t.foreground).child("Dřívější sezení složky"))
          .when(list.length > 0, (el) => el.child(h_flex().gap(4).text_size(10.5).text_color(t.muted)
            .child(`${list.length} sezení`)
            .when(live > 0, (x) => x.child(div().text_color(ok).child(`· ${live} běží`))))))
        .child(div().flex_none().w(28).text_right().text_size(11).text_color(t.dim).child("Esc")))
      .child(div().flex_1().min_h(0).overflow_y_scrollbar()
        .child(v_flex().w_full().gap(2)
          .when(this.list === null, (el) => el.child(div().p(8).text_color(t.dim).child("Načítám…")))
          .when(Boolean(this.error), (el) => el.child(div().p(8).text_color(err).child(this.error)))
          .when(this.list?.length === 0 && !this.error, (el) => el.child(div().p(8).text_color(t.dim).child("Složka nemá žádná dřívější sezení.")))
          .children(rows)));
  }
}
