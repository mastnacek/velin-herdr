// "Obnovit v roli": under the row of a terminal that herdr-core recovered as a plain shell (it was an agent: velin.role label).
// A click runs `velin-agent agent restore <terminal>`, which pastes the relaunch (role, guards, the conversation) into that shell.
import { div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { terminals, exec, appHome } from "herdr";
import { needsRestore } from "./needs.js";

const failed = new Map(); // address -> the error text of the last click
const busy = new Set();

/** the rows to add under a session row (none unless the terminal at `address` needs restoring) */
export function restoreRow(t, address) {
  const term = terminals().find((k) => k.address === address);
  if (!needsRestore(term)) return [];
  const error = failed.get(address);
  return [v_flex().id(`restore-${address}`).gap(3).pl(4)
    .child(div().id(`restore-btn-${address}`).h(24).px(10).rounded(6).flex().items_center().justify_center().cursor_pointer()
      .bg(t.accent).text_color(t.accent_foreground).text_size(12).font_semibold().hover((s) => s.opacity(0.85))
      .tooltip("Znovu spustí agenta v jeho roli (s ochranami) a naváže na jeho konverzaci")
      .on_click((_e, cx) => {
        cx.stop_propagation?.();
        if (busy.has(address)) return;
        busy.add(address);
        failed.delete(address);
        cx.spawn(async (cx) => {
          try {
            const r = await exec("node", [`${appHome()}/velin/agent/velin-agent.mjs`, "agent", "restore", address], { timeout: 15000 });
            const j = JSON.parse((r.stdout || "").trim().split("\n").pop() || "{}");
            if (!j.ok) failed.set(address, j.error ?? "Obnovení selhalo");
          } catch (e) { failed.set(address, String(e?.message ?? e)); }
          busy.delete(address);
          cx.notify();
        });
      })
      .child("Obnovit v roli"))
    .when(Boolean(error), (el) => el.child(div().text_size(11).text_color(t.velin_err ?? t.blocked).child(error)))];
}
