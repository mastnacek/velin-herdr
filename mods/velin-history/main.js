// Earlier sessions of the folder (Velín's history slice), opened as a popup with props { folder }: newest first, the
// time, the person's first message, under it the last one dim, the size and the id on the right. A click resumes
// the session in a new tab (plain Claude Code, `--resume`); the session running now is marked and cannot be chosen.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, props, closeOverlay, checking, spaces, panes, agents, home, appHome, readTextFile, run, exec } from "herdr";
import { projectOf, mangle } from "./shared/insights.js";

const when = (ms) => {
  const d = new Date(ms), p = (n) => String(n).padStart(2, "0");
  return `${d.getDate()}. ${d.getMonth() + 1}. ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const kb = (n) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} kB` : `${(n / 1048576).toFixed(1)} MB`);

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
    const row = (s) => {
      const live = this.running.has(s.id);
      return h_flex().id(`s-${s.id}`).w_full().min_w(0).gap(8).px(8).py(5).rounded(6).items_start()
        .when(!live, (el) => el.cursor_pointer().hover((x) => x.bg(t.hover)).on_click(() => this.resume(s)))
        .child(div().flex_none().w(78).text_size(11).text_color(t.dim).child(when(s.time)))
        .child(v_flex().flex_1().min_w(0).gap(2)
          .child(div().w_full().truncate().text_size(12.5).text_color(live ? t.dim : t.foreground).child(s.first || "(bez zprávy)"))
          .child(div().w_full().truncate().text_size(11).text_color(t.dim).child(s.last)))
        .child(v_flex().flex_none().items_end().gap(2).text_size(10.5)
          .child(div().text_color(live ? t.velin_ok ?? t.accent : t.dim).child(live ? "běží" : kb(s.size)))
          .child(div().text_color(t.dim).child(s.id.slice(0, 8))));
    };
    return v_flex().id("history").track_focus(this.handle).size_full().min_h(0).p(10).gap(6).rounded(8).bg(t.popover)
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(props().overlay); cx.stop_propagation(); } })
      .child(h_flex().items_center().px(4)
        .child(div().flex_none().w(28)) // as wide as "Esc": keeps the title in the middle
        .child(div().flex_1().text_center().text_size(13).font_semibold().text_color(t.foreground).child("Dřívější sezení složky"))
        .child(div().flex_none().w(28).text_right().text_size(11).text_color(t.dim).child("Esc")))
      .child(div().flex_1().min_h(0).overflow_y_scrollbar()
        .child(v_flex().w_full().gap(2)
          .when(this.list === null, (el) => el.child(div().p(8).text_color(t.dim).child("Načítám…")))
          .when(Boolean(this.error), (el) => el.child(div().p(8).text_color(t.velin_err ?? t.blocked).child(this.error)))
          .when(this.list?.length === 0 && !this.error, (el) => el.child(div().p(8).text_color(t.dim).child("Složka nemá žádná dřívější sezení.")))
          .children((this.list ?? []).map(row))));
  }
}
