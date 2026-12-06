// Reads the backlog of the shown project: docs/spai/.index.json and the Czech titles (title_cs) of
// the entry files, and reads again when something in docs/spai changes (watchFolder). Read-only.

import { readTextFile, watchFolder } from "herdr";
import { parse } from "../../model/board.js";
import { split } from "../../model/spai.js";

// the options argument only when the folder is on another machine (an explicit undefined never answers)
const read = (path, machine) => (machine ? readTextFile(path, { on: machine }) : readTextFile(path));

export class Loader {
  constructor(onChange) {
    this.onChange = onChange; // () => void, called when items, titles or the error changed
    this.key = "";
    this.dir = "";
    this.project = ""; // the folder name of the project
    this.machine = null;
    this.items = [];
    this.cs = {}; // file -> title_cs
    this.error = "";
    this.loaded = false;
    this.gen = 0;
    this.watch = null;
  }

  /**
   * The project shown now. `folders` are candidates in order of trust (the cwd of the terminals of the shown
   * tab, then the folder of the space: a space's own folder is often just where new terminals start, e.g. ~).
   * The first with docs/spai/.index.json, found by walking up, is the project. A different project starts a
   * new load and a new watch of that one folder.
   */
  show(cx, folders, machine) {
    const key = `${machine}|${folders.join("|")}`;
    if (key === this.key) return false;
    this.key = key;
    this.stop();
    const gen = this.gen;
    this.dir = "";
    this.project = "";
    this.machine = machine;
    this.items = [];
    this.cs = {};
    this.error = "";
    this.loaded = false;
    cx.spawn(async (cx) => {
      const root = await this.find(folders, machine);
      if (gen !== this.gen) return;
      if (!root) {
        this.loaded = true;
        this.error = folders.length ? "V tomhle projektu není docs/spai." : "Projekt nemá složku.";
        this.onChange();
        cx.notify();
        return;
      }
      this.project = root.split("/").filter(Boolean).pop() ?? root;
      this.dir = `${root}/docs/spai`;
      await this.read(gen, null);
      cx.notify();
      if (machine) return; // watchFolder is local only
      while (gen === this.gen) {
        let paths;
        try { this.watch = watchFolder(this.dir); paths = await this.watch; } catch { return; }
        if (gen !== this.gen) return;
        await this.read(gen, paths);
        cx.notify();
      }
    });
    return true;
  }

  /** the nearest folder at or above a candidate that has docs/spai/.index.json */
  async find(folders, machine) {
    for (const f of folders) {
      let dir = f.replace(/\/+$/, "");
      for (let n = 0; dir && n < 8; n++) {
        let text = null;
        try { text = await read(`${dir}/docs/spai/.index.json`, machine); } catch {}
        if (text != null) return dir;
        const up = dir.slice(0, dir.lastIndexOf("/"));
        if (up === dir || !up.includes("/")) break;
        dir = up;
      }
    }
    return null;
  }

  stop() {
    this.gen++;
    this.watch?.cancel();
    this.watch = null;
  }

  /** changed: the paths of a watch event (re-read those files), null = first read */
  async read(gen, changed) {
    let text = null;
    try { text = await read(`${this.dir}/.index.json`, this.machine); } catch {}
    if (gen !== this.gen) return;
    this.loaded = true;
    if (text == null) {
      this.items = [];
      this.error = "V projektu není docs/spai/.index.json.";
      this.onChange();
      return;
    }
    const items = parse(text);
    this.error = items.length ? "" : "Backlog je prázdný.";
    this.items = items;
    this.onChange();
    const touched = (f) => !changed || changed.some((p) => p === this.dir || p.endsWith(`/${f}`));
    const todo = items.filter((i) => i.file && (!(i.file in this.cs) || touched(i.file)));
    await Promise.all(todo.map(async (i) => {
      let t = null;
      try { t = await read(`${this.dir}/${i.file}`, this.machine); } catch {}
      this.cs[i.file] = t ? split(t).meta.title_cs ?? "" : "";
    }));
    if (gen === this.gen) this.onChange();
  }

  /** the whole file of an entry, or null */
  async file(item) {
    try { return await read(`${this.dir}/${item.file}`, this.machine); } catch { return null; }
  }
}
