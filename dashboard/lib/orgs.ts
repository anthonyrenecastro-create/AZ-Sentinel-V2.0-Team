// The gateway exposes no org-list endpoint; org IDs opened from this browser
// are tracked in localStorage.
const LS_KEY = "sentinel-org-ids";

export function loadOrgIds(): string[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) ?? "[]") as string[]; } catch { return []; }
}
export function saveOrgId(id: string) {
  const ids = loadOrgIds();
  if (!ids.includes(id)) { ids.push(id); localStorage.setItem(LS_KEY, JSON.stringify(ids)); }
}
