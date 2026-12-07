// Velín's page "Agenti" (features/agents): the roles with their source and the switch on / off,
// Add, Duplicate, Delete and Default under the list; right of it the editor of the selected role:
// identity (label, colour, icon, robot), launch (model, effort, permission mode, tools, hooks,
// MCP, worktree, budget), the prompt (Markdown editor, Save, back to the original, Diff) and the
// command a session of the role starts with. It sits in the centre stack like the Kanban
// (the Agenti tab above the centre, Esc back to the chat). Every write goes through velin-agent into
// Velín's own files (~/.velin/roles.json, ~/.velin/roles/prompts), so Velín sees the same roles.
// A session started after a save gets the change; running ones keep theirs.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, Input, InputState, Editor, EditorState } from "gpui-base";
import { theme, run, spaces, panes, appHome, checking } from "herdr";
import { glass } from "./shared/settings.js";
import { showCentre } from "./shared/layout.js";
import { ROLES, roleColour, mix } from "./shared/roles.js";
import { section, row, toggle, choices, button, field } from "./shared/ui.js";
import { Store } from "./features/store.js";
import { PALETTE, ICONS, ROBOTS, MODELS, EFFORTS, MODES, SOURCE, PROMPT_SOURCE, HOOK_HELP, HOOK_UNKNOWN, why, list } from "./model/form.js";

const MOD = "velin-agents";

export default class Agents extends View {
  init(_props, cx) {
    this.store = new Store();
    this.selected = null;
    this.message = ""; // the reason an action was refused, or what it did
    this.newId = InputState.new({ placeholder: "id nové role (a-z, 0-9, -)" });
    this.label = InputState.new({ placeholder: "štítek (prázdný: id)" });
    this.tools = InputState.new({ placeholder: "všechny (např. Read, Grep, Glob, Bash)" });
    this.allowed = InputState.new({ placeholder: "nic navíc" });
    this.denied = InputState.new({ placeholder: "nic" });
    this.budget = InputState.new({ placeholder: "bez limitu" });
    this.editor = EditorState.new({ language: "markdown", soft_wrap: true, line_numbers: false, folding: false });
    this.prompt = null; // { text, source, original } of the selected role
    this.dirty = false;
    this.diffText = null;
    this.argv = null;
    this.newId.on("change", (_e, cx) => cx.notify());
    this.editor.on("change", (_e, cx) => {
      const d = this.prompt && this.editor.value() !== this.prompt.text;
      if (d !== this.dirty) { this.dirty = d; cx.notify(); }
    });
    const saveOn = (state, f) => state.on("submit", (_e, cx) => this.saveField(cx, f, state));
    saveOn(this.label, "label");
    saveOn(this.tools, "tools");
    saveOn(this.allowed, "allowedTools");
    saveOn(this.denied, "disallowedTools");
    saveOn(this.budget, "maxBudgetUsd");
    this.focus = cx.focus_handle();
    if (checking()) return;
    this.reload(cx, "orchestrator");
  }

  // -- data ------------------------------------------------------------------------------------

  reload(cx, select = this.selected) {
    cx.spawn(async (cx) => {
      await this.store.load();
      const id = this.store.byId(select) ? select : this.store.roles[0]?.id ?? null;
      if (id !== this.selected || !this.prompt) await this.select(cx, id, true);
      else this.fill();
      cx.notify();
    });
  }

  /** puts the role's values into the fields */
  fill() {
    const r = this.store.byId(this.selected)?.role ?? {};
    this.label.set_value(r.label && r.label !== this.selected ? r.label : "");
    this.tools.set_value((r.tools ?? []).join(", "));
    this.allowed.set_value((r.allowedTools ?? []).join(", "));
    this.denied.set_value((r.disallowedTools ?? []).join(", "));
    this.budget.set_value(r.maxBudgetUsd ? String(r.maxBudgetUsd) : "");
  }

  async select(cx, id, force = false) {
    if (id === this.selected && !force) return;
    this.selected = id;
    this.message = "";
    this.diffText = null;
    this.argv = null;
    this.fill();
    const p = id ? await this.store.prompt(id) : null;
    this.prompt = p?.ok ? p : { text: "", source: "none", original: "" };
    this.editor.set_value(this.prompt.text);
    this.dirty = false;
    const a = id ? await this.store.argv(id) : null;
    this.argv = a?.ok ? a : null;
    cx.notify();
  }

  /** runs a write, then reads the roles again (the list follows the files) */
  write(cx, fn, after = null) {
    cx.spawn(async (cx) => {
      const r = await fn();
      this.message = r?.ok ? "" : r?.error ?? "nepodařilo se";
      await this.store.load();
      const next = after?.(r) ?? this.selected;
      await this.select(cx, this.store.byId(next) ? next : this.store.roles[0]?.id, true);
      if (!r?.ok) this.message = r?.error ?? "nepodařilo se";
      cx.notify();
    });
  }

  set(cx, f, value) {
    this.write(cx, () => this.store.set(this.selected, f, value));
  }

  saveField(cx, f, state) {
    const text = state.value().trim();
    if (f === "label") return this.set(cx, f, text);
    if (f === "maxBudgetUsd") {
      const n = Number(text.replace(",", "."));
      if (text && !(n > 0)) { this.message = "Rozpočet je kladné číslo v USD."; cx.notify(); return; }
      return this.set(cx, f, text ? n : null);
    }
    this.set(cx, f, list(text));
  }

  /** the folder a new session of the role starts in: the shown tab's, else the project's */
  folder() {
    const space = spaces().find((s) => s.active);
    const tab = space?.tabs.find((x) => x.active)?.id;
    return panes().find((p) => p.tab === tab && p.cwd)?.cwd ?? space?.folder;
  }

  // -- the list (RoleList) ---------------------------------------------------------------------

  badge(t, r, bg, d = 26) {
    const role = r.role;
    const color = /^#[0-9a-f]{6}$/i.test(role.color ?? "") ? role.color : roleColour(t, ROLES[r.id] ? r.id : "other");
    const icon = ICONS.includes(role.icon) ? role.icon : ROLES[r.id] ?? "bot";
    const fill = /^#[0-9a-f]{6}$/i.test(bg ?? "") && /^#[0-9a-f]{6}$/i.test(color) ? mix(bg, color, 0.2) : t.raised;
    return div().flex_none().size(d).rounded(d / 2).bg(fill).flex().items_center().justify_center()
      .child(svg(`mods/${MOD}/shared/icons/${icon}.svg`).size(Math.round((d * 3) / 5)).text_color(color));
  }

  listRow(t, r) {
    const sel = r.id === this.selected;
    const bg = sel ? t.selected : t.chrome;
    const on = !r.role.disabled;
    return h_flex().id(`role-${r.id}`).h(50).px(8).gap(8).items_center().rounded(8).cursor_pointer()
      .when(sel, (el) => el.bg(bg)).hover((s) => s.bg(sel ? t.selected : t.hover))
      .on_click((_e, cx) => cx.spawn(async (cx) => this.select(cx, r.id)))
      .child(this.badge(t, r, bg))
      .child(v_flex().flex_1().min_w(0).gap(1)
        .child(div().truncate().text_size(12.5).font_semibold().text_color(on ? t.foreground : t.dim).child(r.role.label || r.id))
        .child(div().truncate().text_size(10.5).text_color(t.muted)
          .child(`${r.id} · ${SOURCE[r.source]}${r.overridden ? " *" : ""}${r.role.model ? ` · ${r.role.model}` : ""}`)))
      .child(r.orchestrator ? div().w(34) : toggle(t, `on-${r.id}`, on, (_e, cx) => this.set2(cx, r.id, "disabled", on ? true : null)));
  }

  set2(cx, id, f, value) {
    this.write(cx, () => this.store.set(id, f, value));
  }

  listPane(t) {
    const row0 = this.store.byId(this.selected);
    const ids = this.store.roles.map((r) => r.id);
    const add = this.newId.value().trim();
    const act = (id, label, kind, enabled) => button(t, id, label, (_e, cx) => {
      const reason = why(kind, row0, add, ids);
      if (reason) { this.message = reason; cx.notify(); return; }
      this.write(cx, () => this.store.action(kind, kind === "add" ? add : this.selected), (r) => {
        if (kind === "add" && r?.ok) this.newId.set_value("");
        return r?.id ?? (kind === "delete" ? "orchestrator" : this.selected);
      });
    }, { enabled });
    return v_flex().w(270).flex_none().h_full().p(8).gap(6).border_r(1).border_color(t.border)
      .child(div().px(4).pt(2).text_size(11.5).font_semibold().text_color(t.muted).child(`AGENTI · ${ids.length}`))
      .child(v_flex().id("roles").flex_1().min_h(0).overflow_y_scrollbar().gap(2)
        .children(this.store.roles.map((r) => this.listRow(t, r))))
      .child(v_flex().gap(6).pt(6).border_t(1).border_color(t.border)
        .child(h_flex().gap(6).child(field(t, Input.new(this.newId).text_size(12).text_color(t.foreground)))
          .child(act("add", "Přidat", "add", !why("add", null, add, ids))))
        .child(h_flex().gap(6)
          .child(act("dup", "Duplikovat", "duplicate", Boolean(row0)))
          .child(act("del", "Smazat", "delete", !why("delete", row0)))
          .child(act("def", "Výchozí", "default", !why("default", row0))))
        .child(div().text_size(10.5).text_color(t.dim).child(`Úpravy jdou do ${this.store.userFile.replace(/^\/home\/[^/]+/, "~")} (i pro Velín).`)));
  }

  // -- the editor (RoleEditor) -----------------------------------------------------------------

  // a field the user's layer changes on a shipped role: a hint and a way back to the default
  mark(r, f) {
    return r.source !== "custom" && r.fields[f] === "user";
  }

  hint(r, f, text) {
    return this.mark(r, f) ? `${text ? `${text} · ` : ""}upraveno (↺ vrátí výchozí)` : text;
  }

  reset(t, r, f) {
    return this.mark(r, f) ? button(t, `reset-${f}`, "↺", (_e, cx) => this.set(cx, f, null), { hint: "Vrátit výchozí hodnotu" }) : null;
  }

  withReset(t, r, f, control) {
    const back = this.reset(t, r, f);
    return back ? h_flex().gap(6).items_center().child(control).child(back) : control;
  }

  identity(t, r) {
    const role = r.role;
    const swatch = (c) => div().id(`c-${c ?? "default"}`).size(20).rounded(10).cursor_pointer()
      .bg(c ?? roleColour(t, ROLES[r.id] ? r.id : "other"))
      .border(2).border_color((role.color ?? null) === c ? t.foreground : t.surface)
      .tooltip(c ?? "barva role z motivu").on_click((_e, cx) => this.set(cx, "color", c));
    return section(t, "IDENTITA", [
      row(t, "f-label", "Štítek", this.hint(r, "label", "Enter uloží; prázdný = id"),
        h_flex().w_full().gap(6).child(field(t, Input.new(this.label).text_size(12).text_color(t.foreground))).children([this.reset(t, r, "label")].filter(Boolean)), false, true),
      row(t, "f-color", "Barva", this.hint(r, "color", "první = barva role z motivu"),
        h_flex().gap(6).items_center().child(swatch(null)).children(PALETTE.map(swatch)), false, true),
      row(t, "f-icon", "Ikona", this.hint(r, "icon", ""),
        this.withReset(t, r, "icon", h_flex().gap(4).children(ICONS.map((i) => div().id(`i-${i}`).size(26).rounded(6)
          .flex().items_center().justify_center().cursor_pointer()
          .bg((role.icon ?? ROLES[r.id]) === i ? t.selected : t.chrome).hover((s) => s.bg(t.hover))
          .tooltip(i).on_click((_e, cx) => this.set(cx, "icon", i))
          .child(svg(`mods/${MOD}/shared/icons/${i}.svg`).size(14).text_color(t.foreground))))), false, true),
      row(t, "f-robot", "Robot", this.hint(r, "robot", "sprite sheet bočního panelu"),
        this.withReset(t, r, "robot", choices(t, "robot", [["", "(výchozí)"], ...ROBOTS.map((x) => [x, x])], role.robot ?? "", (v, cx) => this.set(cx, "robot", v))), true, true),
    ]);
  }

  launch(t, r, hooks) {
    const role = r.role;
    const on = (f) => Boolean(role[f]);
    return section(t, "SPUŠTĚNÍ", [
      row(t, "f-model", "Model", this.hint(r, "model", ""),
        this.withReset(t, r, "model", choices(t, "model", [["", "(výchozí)"], ...MODELS.map((m) => [m, m])], role.model ?? "", (v, cx) => this.set(cx, "model", v))), false, true),
      row(t, "f-effort", "Úsilí", this.hint(r, "effort", ""),
        this.withReset(t, r, "effort", choices(t, "effort", [["", "(výchozí)"], ...EFFORTS], role.effort ?? "", (v, cx) => this.set(cx, "effort", v))), false, true),
      row(t, "f-mode", "Režim oprávnění", this.hint(r, "permissionMode", "bypassPermissions se nenabízí"),
        this.withReset(t, r, "permissionMode", choices(t, "mode", MODES, role.permissionMode ?? "default", (v, cx) => this.set(cx, "permissionMode", v))), false, true),
      row(t, "f-promptmode", "Prompt", this.hint(r, "promptMode", ""),
        choices(t, "promptmode", [["", "připojit k výchozímu"], ["replace", "nahradit celý systémový prompt"]], role.promptMode ?? "", (v, cx) => this.set(cx, "promptMode", v)), false, true),
      row(t, "f-tools", "Nástroje", this.hint(r, "tools", "co role má vůbec; čárkami, Enter uloží"),
        field(t, Input.new(this.tools).text_size(12).text_color(t.foreground)), false, true),
      row(t, "f-allowed", "Bez ptaní", this.hint(r, "allowedTools", "navíc k nástrojům; Enter uloží"),
        field(t, Input.new(this.allowed).text_size(12).text_color(t.foreground)), false, true),
      row(t, "f-denied", "Zakázané", this.hint(r, "disallowedTools", "Enter uloží"),
        field(t, Input.new(this.denied).text_size(12).text_color(t.foreground)), false, true),
      row(t, "f-hooks", "Hooky", this.hint(r, "hooks", "stráže před každým nástrojem; co hlídají, řekne bublina nad jménem"),
        h_flex().flex_wrap().gap(6).children(hooks.map((h) => {
          const has = (role.hooks ?? []).includes(h);
          return h_flex().id(`h-${h}`).gap(6).items_center().tooltip(HOOK_HELP[h] ?? HOOK_UNKNOWN)
            .child(toggle(t, `hk-${h}`, has, (_e, cx) => this.set(cx, "hooks", has ? role.hooks.filter((x) => x !== h) : [...(role.hooks ?? []), h])))
            .child(div().text_size(11.5).text_color(t.muted).child(h));
        })), false, true),
      row(t, "f-nomcp", "Žádné MCP servery", this.hint(r, "noMcp", ""), toggle(t, "nomcp", on("noMcp"), (_e, cx) => this.set(cx, "noMcp", on("noMcp") ? null : true))),
      row(t, "f-worktree", "Vlastní worktree pro každý úkol", this.hint(r, "worktree", ""), toggle(t, "wt", on("worktree"), (_e, cx) => this.set(cx, "worktree", on("worktree") ? null : true))),
      row(t, "f-translate", "Překlad promptů", this.hint(r, "translate", "plugin cc-prompt-translate"), toggle(t, "tr", on("translate"), (_e, cx) => this.set(cx, "translate", on("translate") ? null : true))),
      row(t, "f-budget", "Rozpočet (USD)", this.hint(r, "maxBudgetUsd", "prázdný: bez limitu; Enter uloží"),
        field(t, Input.new(this.budget).text_size(12).text_color(t.foreground), 120), true),
    ]);
  }

  promptSection(t, r) {
    const p = this.prompt ?? { source: "none" };
    const badge = div().px(6).h(18).flex().items_center().rounded(4).text_size(10.5).bg(t.chrome).border(1).border_color(t.border)
      .text_color(p.source === "user" ? t.accent : t.muted).child(PROMPT_SOURCE[p.source] ?? p.source);
    const actions = h_flex().gap(6).items_center()
      .when(this.dirty, (el) => el.child(div().text_size(11).text_color(t.velin_warn ?? t.blocked).child("● neuloženo")))
      .child(badge)
      .child(button(t, "p-diff", "Rozdíl", (_e, cx) => cx.spawn(async (cx) => {
        const d = await this.store.diff(this.selected, this.editor.value());
        this.diffText = d.ok ? d.diff || "žádný rozdíl proti originálu" : d.error;
        cx.notify();
      })))
      .child(button(t, "p-reset", "Vrátit na přibalený", (_e, cx) => this.write(cx, () => this.store.resetPrompt(this.selected)),
        { enabled: p.source === "user" }))
      .child(button(t, "p-save", "Uložit", (_e, cx) => this.write(cx, () => this.store.savePrompt(this.selected, this.editor.value())),
        { primary: true, enabled: this.dirty }));
    return section(t, "PROMPT", [
      div().h(360).child(Editor.new(this.editor).size_full()),
      ...(this.diffText !== null ? [v_flex().border_t(1).border_color(t.border).p(8).gap(4)
        .child(h_flex().child(div().flex_1().text_size(11).text_color(t.muted).child("Rozdíl proti originálu"))
          .child(button(t, "diff-close", "Zavřít", (_e, cx) => { this.diffText = null; cx.notify(); })))
        .child(v_flex().id("diff").max_h(240).overflow_y_scrollbar().font_family("monospace").text_size(11)
          .children(this.diffText.split("\n").map((line, i) => div().id(`d${i}`).text_color(
            line.startsWith("+") ? t.velin_ok ?? t.done : line.startsWith("-") ? t.velin_err ?? t.blocked : line.startsWith("@@") ? t.accent : t.muted)
            .child(line || " "))))] : []),
    ], actions);
  }

  command(t) {
    if (!this.argv) return null;
    const q = (a) => (/^[\w@%+=:,./-]+$/.test(a) ? a : `'${a.replace(/'/g, "'\\''")}'`);
    const env = Object.entries(this.argv.env ?? {}).map(([k, v]) => `${k}=${q(v)}`).join(" ");
    const line = `${env ? `${env} ` : ""}${this.argv.argv.map(q).join(" ")}`.replace(/\/home\/[^/]+/g, "~");
    return section(t, "PŘÍKAZ SEZENÍ", [div().p(10).font_family("monospace").text_size(11).text_color(t.muted).child(line)]);
  }

  editorPane(t) {
    const r = this.store.byId(this.selected);
    if (!r) {
      return v_flex().flex_1().p(16).text_size(12).text_color(t.dim)
        .child(this.store.error ? `Role nejdou načíst: ${this.store.error}` : this.store.loaded ? "Žádná role." : "Načítám role…");
    }
    const cli = `${appHome()}/velin/agent/velin-agent.mjs`;
    return v_flex().id("editor").flex_1().min_w(0).h_full().overflow_y_scrollbar().px(16).pb(16)
      .child(h_flex().pt(12).gap(10).items_center()
        .child(this.badge(t, r, t.chrome, 34))
        .child(v_flex().flex_1().min_w(0)
          .child(div().truncate().text_size(15).font_semibold().text_color(t.foreground).child(r.role.label || r.id))
          .child(div().text_size(11).text_color(t.muted).child(`${r.id} · ${SOURCE[r.source]}${r.overridden ? " · upravená" : ""}${r.role.disabled ? " · vypnutá" : ""}`)))
        .child(button(t, "start", "▶ Nové sezení", (_e) => {
          const space = spaces().find((s) => s.active);
          run("tab.new", { space: space?.id, name: r.id, folder: this.folder(), argv: ["node", cli, "launch", r.id] });
          showCentre(run, "chat");
        }, { spark: true, enabled: !r.role.disabled, hint: "Spustí sezení této role ve složce zobrazeného projektu" })))
      .when(Boolean(this.message), (el) => el.child(div().mt(8).px(10).py(6).rounded(6).text_size(11.5)
        .bg(t.velin_warn_bg ?? t.raised).text_color(t.velin_warn ?? t.foreground).child(this.message)))
      .child(this.identity(t, r))
      .child(this.launch(t, r, this.store.hooks))
      .child(this.promptSection(t, r))
      .children([this.command(t)].filter(Boolean));
  }

  key(e) {
    if (e.keystroke !== "escape") return;
    showCentre(run, "chat");
  }

  render() {
    const t = theme();
    return h_flex().id("agents").size_full().bg(glass(t.chrome)).track_focus(this.focus)
      .on_key_down((e) => this.key(e))
      .child(this.listPane(t))
      .child(this.editorPane(t));
  }
}
