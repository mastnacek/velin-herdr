// The INSIGHT line for the orchestrator: one line, with the command that reads the record in ITS backlog
// (ids are numbered per backlog, so SPAI-NNN alone may name a different record in another project).
export const insightLine = (id, user, title, home) => {
  const text = String(title ?? "").replace(/\s+/g, " ").trim();
  return `INSIGHT ${id} @${user}: ${text} (spai show ${id} --project ${home.replaceAll("\\", "/")} --json)`;
};
