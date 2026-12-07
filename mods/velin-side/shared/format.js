// Shared: how Velín writes times and sizes. Pure.

/** time since a moment: "<1 min", "12 min", "2 h 5 min" */
export function ago(ms) {
  if (!ms) return "";
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return "<1 min";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min`;
}

/** time until an epoch-seconds moment: 4h08m, 2d2h, 12m */
export function until(epochSeconds) {
  if (!epochSeconds) return "";
  const m = Math.max(0, Math.round((epochSeconds * 1000 - Date.now()) / 60000));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h${String(m % 60).padStart(2, "0")}m`;
  return `${Math.floor(h / 24)}d${h % 24}h`;
}

/** 46k, 999 */
export function kilo(n) {
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  return n >= 1000 ? `${Math.round(n / 1000)}k` : String(n ?? 0);
}
