// The pure part of the Agents page (Velín's AgentsModel and RoleForm): the values offered, the
// words, which action is allowed and why not.

export const ID = /^[a-z][a-z0-9-]{1,31}$/;

// RoleForm.PALETTE ("" = the role's own colour from the theme)
export const PALETTE = ["#6d3fc0", "#1d5fc4", "#9a5a00", "#0b7a70", "#b3261e", "#b0238a", "#5a6068"];
// the Lucide icons Velín's roles use (shared/icons)
export const ICONS = ["workflow", "code", "flask-conical", "sparkles", "search-check", "eye", "refresh-cw", "bot"];
// RoleForm.ROBOTS
export const ROBOTS = ["default", "coder", "tester", "advisor", "kolega", "reviewer"];
export const MODELS = ["opus", "sonnet", "haiku", "fable"];
export const EFFORTS = [["low", "nízké"], ["medium", "střední"], ["high", "vysoké"], ["xhigh", "velmi vysoké"], ["max", "max"]];
// ModelPart.MODES: bypassPermissions is never offered
export const MODES = [["default", "default"], ["acceptEdits", "acceptEdits"], ["auto", "auto"], ["plan", "plan"], ["dontAsk", "dontAsk"]];

export const SOURCE = { bundled: "z Velínu", repo: "z repa", custom: "vlastní" };
export const PROMPT_SOURCE = { user: "vlastní kopie", repo: "z repa", bundled: "přibalený", none: "bez promptu" };

/** the reason an action is not allowed for the row, or "" (AgentsModel.actions) */
export function why(action, row, newId = "", ids = []) {
  if (action === "add") {
    if (!ID.test(newId)) return "Id: malá písmena, číslice a pomlčka, 2 až 32 znaků, začíná písmenem.";
    if (ids.includes(newId)) return `Role ${newId} už existuje.`;
    return "";
  }
  if (!row) return "Vyberte roli.";
  if (action === "toggle" && row.orchestrator) return "Orchestrátor nejde vypnout.";
  if (action === "delete" && (row.orchestrator || row.source !== "custom")) return "Smazat jde jen vlastní roli.";
  if (action === "default" && row.source === "custom") return "Vlastní role nemá výchozí podobu.";
  if (action === "default" && !row.overridden) return "Role je ve výchozí podobě.";
  return "";
}

/** a comma list as typed -> the array of a field */
export const list = (text) => text.split(",").map((s) => s.trim()).filter(Boolean);

// What each hook guards (Velín's RoleHelp, hook:<name>); a name not in the table: HOOK_UNKNOWN.
export const HOOK_HELP = {
  "agent-no-spawn": "Matcher Bash|PowerShell. Blokuje spouštění dalších agentů (claude, agy, pi, codex… nebo velin agent start|send|stop|end) rolí, která není uživatel ani orchestrátor. Zmínka jako argument projde.",
  "orchestrator-only-git": "Matcher Bash|PowerShell. Blokuje git commit a git push ve všech rolích kromě orchestrátora (a vlastního sezení uživatele).",
  "kolega-guard": "Matcher .* (každý nástroj). Role kolega jen čte logy sezení z ~/.claude/projects a ~/.pi/agent/sessions; cokoli jiného (Write, Edit, WebFetch, mcp__*…) se blokuje. Blokuje i chyba hooku.",
  "reviewer-guard": "Matcher .* (každý nástroj). Recenzent jen čte: Read/Grep/Glob, git a textové příkazy jen pro čtení a nejvýš jeden cílený test; Write, Edit, Agent, WebFetch, mcp__*… se blokuje. Blokuje i chyba hooku.",
};
export const HOOK_UNKNOWN = "Hook s tímto jménem není v katalogu Velínu: role si jméno drží, ale spuštění selže, dokud hook neexistuje.";
