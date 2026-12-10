// Paths of the project root search: a terminal cwd may use "\" (Windows) or "/" (POSIX).

const clean = (folder) => folder.replace(/\\/g, "/").replace(/\/+$/, "");

/** the folder and its parents with "/" separators, nearest first, at most 8 (POSIX "/" itself and "" are left out) */
export function ancestors(folder) {
  const out = [];
  let dir = clean(folder);
  while (dir && out.length < 8) {
    out.push(dir);
    const cut = dir.lastIndexOf("/");
    dir = cut > 0 ? dir.slice(0, cut) : "";
  }
  return out;
}

/** the last part of a path, whichever separator it uses */
export const projectName = (root) => clean(root).split("/").pop() || root;
