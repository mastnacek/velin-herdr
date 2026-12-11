// Velín's session header over each pane: the program, the session name, a state pill
// (Pracuje / Čeká na vás / Hotovo / Připraven), the folder and git branch, and on the right
// Zastavit (interrupts the agent's turn) and Ukončit relaci (asks, then closes the pane and its
// terminal). Split and zoom show on hover. One copy per pane: props().pane, props().terminal.

import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, terminals, props, run, theme, home, hc, openOverlay, checking, window } from "herdr";
import { GitReader, chip } from "./shared/git.js";
import { popup } from "./shared/centre.js";
import { taskOf, finished, TaskCache, taskChip } from "./shared/tasks.js";

const STATE = {
  working: ["Pracuje", "working"],
  blocked: ["Čeká na vás", "blocked"],
  done: ["Hotovo", "done"],
  idle: ["Připraven", "idle"],
};

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

function folder(cwd) {
  if (!cwd) return "";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}

export default class VelinPane extends View {
  init(_props, cx) {
    this.hovered = false;
    this.git = new GitReader();
    if (checking()) return;
    // Velín's GitChip: at most every 5 s, at once when a turn ends
    cx.timer.every(5000, (cx) => this.readGit(cx, false));
    this.readGit(cx, true);
    // the SPAI task of the agent: a new label is picked up within a second, the record reloaded every 15 s
    this.tasks = new TaskCache();
    cx.timer.every(1000, (cx) => {
      if (this.forceGit) { this.forceGit = false; this.readGit(cx, true); } // render noted that a turn ended
      this.readTask(cx, false);
    });
    cx.timer.every(15000, (cx) => this.readTask(cx, true));
    this.readTask(cx, true);
  }

  /** the task named by the labels of this pane's terminal, or null */
  taskHere() {
    const p = this.me();
    return p && taskOf(terminals().find((k) => k.address === p.terminal)?.labels);
  }

  readTask(cx, all) {
    if (window()?.visible === false) return;
    const task = this.taskHere();
    if (task) this.tasks.refresh([task], cx, all);
  }

  readGit(cx, force) {
    const cwd = this.me()?.cwd;
    if (cwd) cx.spawn(async (cx) => { if (await this.git.read(cwd, force)) cx.notify(); });
  }

  me() {
    return panes().find((p) => p.pane === props()?.pane);
  }

  iconButton(t, id, iconPath, hint, onClick) {
    return div().id(id).flex_none().p(3).rounded(4).text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .tooltip(hint)
      .on_click((_e, cx) => { cx.stop_propagation(); onClick(cx); })
      .child(svg(iconPath).size(14));
  }

  // fill: a filled action button (the second accent) while enabled
  textButton(t, id, label, hint, enabled, onClick, fill) {
    const filled = enabled && Boolean(fill);
    return div().id(id).flex_none().h(20).px(8).flex().items_center().rounded(5).text_size(11.5)
      .border(1).border_color(filled ? fill : t.border)
      .when(filled, (el) => el.bg(fill).font_semibold())
      .text_color(filled ? t.accent_foreground : enabled ? t.foreground : t.dim)
      .tooltip(hint)
      .when(enabled, (el) => el.cursor_pointer().hover((s) => filled ? s.opacity(0.85) : s.bg(t.hover))
        .on_click((_e, cx) => { cx.stop_propagation(); onClick(cx); }))
      .child(label);
  }

  render() {
    const t = theme();
    const p = this.me();
    if (!p) return div();
    const pane = p.pane;
    const name = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || p.title || p.program?.name || "shell";
    const [word, color] = STATE[p.status] ?? [];
    const pic = icon(p.program, 14, t.muted);
    const isAgent = Boolean(p.status);
    if (p.status !== this.lastStatus) { // a turn ended or the pane changed: the tree may have changed
      if (this.lastStatus !== undefined) this.forceGit = true; // read by the timer in init (a spawn in render does not run)
      this.lastStatus = p.status;
    }
    const g = this.git.get(p.cwd);
    const task = this.taskHere();
    const rec = task ? this.tasks?.get(task.id, task.project) : null;
    const showTask = Boolean(task) && !finished(rec?.status);

    return h_flex().id(`vp-${pane}`).size_full().px(10).gap(8).items_center()
      .bg(t.background).border_b(1).border_color(t.border).text_size(12)
      .on_hover((hovered, cx) => { this.hovered = hovered; cx.notify(); })
      .on_click(() => run("pane.focus", { pane }))
      .when(Boolean(pic), (el) => el.child(pic))
      .child(div().flex_none().truncate().max_w(240).font_semibold().text_color(t.foreground).child(name))
      .when(Boolean(word), (el) => el.child(h_flex().flex_none().h(18).px(7).gap(5).items_center().rounded(9)
        .bg(t[color] + "26").text_size(10.5).font_semibold().text_color(t[color])
        .when(p.status === "working", (e) => e.child(svg("mods/workspace-chrome/spinner.svg").size(10).text_color(t.velin_spark ?? t[color]).spin(900)))
        .child(word)))
      // the SPAI task: its chip and title; a click opens the record (not the pane focus)
      .when(showTask, (el) => el.child(h_flex().id(`vp-task-${pane}`).flex_shrink_1().max_w(320).min_w(0).gap(6).items_center().cursor_pointer()
        .hover((s) => s.opacity(0.8)).tooltip("Záznam úkolu")
        .on_click((_e, cx) => { cx.stop_propagation(); openOverlay(popup({ mod: "velin-task", width: 520, height: 0.6, props: { id: task.id, project: task.project } })); })
        .child(taskChip(div, t, task.id, rec?.status))
        .when(Boolean(rec?.title), (e) => e.child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(t.foreground).child(rec.title)))))
      // the folder the program runs in: a folder icon, the path (~ for home), the whole path in the tooltip
      .child(h_flex().id(`vp-cwd-${pane}`).flex_1().min_w(0).gap(5).items_center().text_color(t.muted)
        .when(Boolean(p.cwd), (el) => el.tooltip(`Složka: ${p.cwd}`)
          .child(svg("mods/workspace-chrome/folder.svg").size(12).flex_none().text_color(t.dim)))
        .child(div().min_w(0).truncate().child(folder(p.cwd))))
      .when(Boolean(g), (el) => el.child(chip(div, t, g)))
      .when(!g && Boolean(p.branch), (el) => el.child(h_flex().flex_none().gap(4).items_center().text_size(11).text_color(t.muted)
        .child(svg("mods/workspace-chrome/git-branch.svg").size(11))
        .child(div().max_w(140).truncate().child(p.branch))))
      .when(this.hovered, (el) => el
        .child(this.iconButton(t, `vp-r-${pane}`, "mods/pane/split-right.svg", "Rozdělit vpravo", () => run("pane.split", { direction: "right", pane })))
        .child(this.iconButton(t, `vp-d-${pane}`, "mods/pane/split-down.svg", "Rozdělit dolů", () => run("pane.split", { direction: "down", pane })))
        .child(this.iconButton(t, `vp-z-${pane}`, p.zoomed ? "mods/pane/unzoom.svg" : "mods/pane/zoom.svg", p.zoomed ? "Zmenšit" : "Zvětšit", () => run("pane.zoom", { pane }))))
      .when(isAgent, (el) => el.child(this.textButton(t, `vp-stop-${pane}`, "Zastavit", "Přerušit tah agenta",
        p.status === "working", (cx) => cx.spawn(async () => { await hc(["interrupt", p.terminal]); }), t.velin_spark)))
      .child(this.textButton(t, `vp-end-${pane}`, "Ukončit relaci", "Zavřít panel a ukončit jeho program", true, () =>
        openOverlay({
          mod: "velin-confirm",
          kind: "dialog",
          width: 420,
          height: 170,
          props: {
            yes: "Ukončit",
            title: `Ukončit „${name}“?`,
            detail: "Program v tomto panelu skončí a panel se zavře.",
            command: { name: "pane.close", args: { pane } },
          },
        })));
  }
}
