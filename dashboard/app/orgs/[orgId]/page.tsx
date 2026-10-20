"use client";
import { useState } from "react";
import { ErrorBox, gw, useGw, Badge } from "@/lib/ui";

type Member = { org_id: string; user_id: string; role: string; created_at: string };
type Workspace = { workspace_id: string; org_id: string; name: string; created_by: string; created_at: string };
type Audit = { event_id?: string; org_id?: string; action?: string; actor_user_id?: string; at?: string; resource_type?: string; resource_id?: string; workspace_id?: string | null };
type Activity = { user_id?: string; action?: string; count?: number; at?: string; [k: string]: unknown };

export default function OrgDetailPage({ params }: { params: { orgId: string } }) {
  const { orgId } = params;
  const members = useGw<Member[]>(`team/orgs/${orgId}/members`);
  const audit = useGw<Audit[]>(`team/orgs/${orgId}/audit`);
  const activity = useGw<Activity[]>(`team/orgs/${orgId}/analytics/team-activity`);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("analyst");
  const [wsName, setWsName] = useState("");
  const [wsList, setWsList] = useState<Workspace[]>([]);
  const [wsKnown, setWsKnown] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("sentinel-ws-ids") ?? "[]"); } catch { return []; }
  });

  async function addMember() {
    setError(null);
    try {
      await gw(`team/orgs/${orgId}/members`, "POST", { user_id: userId, role });
      setUserId("");
      members.reload();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  async function createWorkspace() {
    setError(null);
    try {
      const ws = (await gw(`team/orgs/${orgId}/workspaces`, "POST", { name: wsName })) as Workspace;
      const ids = [...wsKnown, ws.workspace_id];
      setWsKnown(ids);
      localStorage.setItem("sentinel-ws-ids", JSON.stringify(ids));
      setWsList([...wsList, ws]);
      setWsName("");
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <div>
      <h1>Organization <span className="mono" style={{ fontSize: "1.1rem", color: "#9aa3c7" }}>{orgId}</span></h1>
      <ErrorBox error={error ?? members.error} />
      <div className="grid">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Members</h2>
          {members.loading ? <p>Loading…</p> : (
            <table><thead><tr><th>User</th><th>Role</th><th>Since</th></tr></thead><tbody>
              {(members.data ?? []).map((m) => (
                <tr key={m.user_id}><td className="mono">{m.user_id}</td>
                  <td><Badge tone={m.role === "owner" ? "blue" : m.role === "admin" ? "amber" : "green"}>{m.role}</Badge></td>
                  <td className="mono" style={{ fontSize: "0.75rem" }}>{m.created_at}</td></tr>
              ))}
            </tbody></table>
          )}
          <div className="form-row" style={{ marginTop: "0.75rem" }}>
            <div><label>User ID</label><input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="abby" /></div>
            <div style={{ maxWidth: 160 }}><label>Role</label>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="viewer">viewer</option><option value="analyst">analyst</option>
                <option value="admin">admin</option><option value="owner">owner</option>
              </select></div>
            <div style={{ flex: "0 0 auto" }}><label>&nbsp;</label><button onClick={addMember}>Add / update</button></div>
          </div>
        </div>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Workspaces</h2>
          <div className="form-row">
            <div><label>New workspace name</label><input value={wsName} onChange={(e) => setWsName(e.target.value)} placeholder="production-rag" /></div>
            <div style={{ flex: "0 0 auto" }}><label>&nbsp;</label><button onClick={createWorkspace}>Create</button></div>
          </div>
          {[...wsList, ...wsKnown.filter((id) => !wsList.some((w) => w.workspace_id === id)).map((id) => ({ workspace_id: id, name: id } as Workspace))].length === 0
            ? <p style={{ color: "#9aa3c7" }}>No workspaces yet.</p>
            : <table><thead><tr><th>Name / ID</th><th /></tr></thead><tbody>
              {[...wsList, ...wsKnown.filter((id) => !wsList.some((w) => w.workspace_id === id)).map((id) => ({ workspace_id: id, name: id } as Workspace))].map((w) => (
                <tr key={w.workspace_id}><td><div>{w.name}</div><div className="mono" style={{ color: "#9aa3c7" }}>{w.workspace_id}</div></td>
                  <td><a href={`/workspaces/${w.workspace_id}`}>Open →</a></td></tr>
              ))}
            </tbody></table>}
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Audit log</h2>
        <ErrorBox error={audit.error} />
        {audit.loading ? <p>Loading…</p> : (audit.data ?? []).length === 0 ? <p style={{ color: "#9aa3c7" }}>No audit events.</p> : (
          <table><thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Resource</th></tr></thead><tbody>
            {(audit.data ?? []).slice(-25).reverse().map((a, i) => (
              <tr key={i}><td className="mono">{a.at ?? "—"}</td><td className="mono">{a.actor_user_id ?? "—"}</td>
                <td>{a.action ?? "—"}</td><td className="mono" style={{ fontSize: "0.75rem" }}>{a.resource_type ?? ""} {a.resource_id ?? ""}</td></tr>
            ))}
          </tbody></table>
        )}
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Team activity</h2>
        <ErrorBox error={activity.error} />
        {activity.loading ? <p>Loading…</p> : (activity.data ?? []).length === 0 ? <p style={{ color: "#9aa3c7" }}>No activity recorded.</p> : (
          <pre>{JSON.stringify(activity.data, null, 2)}</pre>
        )}
      </div>
    </div>
  );
}
