"use client";
import { useState } from "react";
import { ErrorBox, gw, useGw, Score, Badge } from "@/lib/ui";

type ApiKey = { key_id: string; workspace_id: string; name: string; revoked: boolean };
type NewKey = ApiKey & { api_key: string };
type Analytics = {
  workspace_id: string; org_id: string; window_hours: number;
  drift_trend: { bucket: string; avg_drift_score: number; request_count: number }[];
  incident_preventions: { total: number; rate: number };
  key_usage: { key_id: string; name: string; revoked: boolean; use_count: number; last_used_at?: string }[];
  feedback_total: number;
};

export default function WorkspacePage({ params }: { params: { workspaceId: string } }) {
  const { workspaceId } = params;
  const keys = useGw<ApiKey[]>(`team/workspaces/${workspaceId}/api-keys`);
  const analytics = useGw<Analytics>(`team/workspaces/${workspaceId}/analytics`);
  const [error, setError] = useState<string | null>(null);
  const [keyName, setKeyName] = useState("");
  const [newKey, setNewKey] = useState<NewKey | null>(null);
  const [wsKey, setWsKey] = useState(""); // paste a workspace key to run playground scoped calls

  async function createKey() {
    setError(null); setNewKey(null);
    try {
      const k = (await gw(`team/workspaces/${workspaceId}/api-keys`, "POST", { name: keyName || "default" })) as NewKey;
      setNewKey(k); setKeyName(""); keys.reload();
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }
  async function revoke(keyId: string) {
    setError(null);
    try { await gw(`team/workspaces/${workspaceId}/api-keys/${keyId}`, "DELETE"); keys.reload(); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  const trend = analytics.data?.drift_trend ?? [];
  const maxTrend = Math.max(1, ...trend.map((t) => t.avg_drift_score));

  return (
    <div>
      <h1>Workspace <span className="mono" style={{ fontSize: "1.1rem", color: "#9aa3c7" }}>{workspaceId}</span></h1>
      <ErrorBox error={error ?? keys.error} />

      <div className="card">
        <h2 style={{ marginTop: 0 }}>API keys</h2>
        {newKey && (
          <div className="card" style={{ borderColor: "#ffd479" }}>
            <p><b>New key — copy it now, it is shown once:</b></p>
            <p className="mono" style={{ wordBreak: "break-all", color: "#ffd479" }}>{newKey.api_key}</p>
            <div className="kv"><span className="k">key_id</span><span className="mono">{newKey.key_id}</span></div>
          </div>
        )}
        <div className="form-row">
          <div><label>Key name</label><input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="ci-pipeline" /></div>
          <div style={{ flex: "0 0 auto" }}><label>&nbsp;</label><button onClick={createKey}>Create key</button></div>
        </div>
        {keys.loading ? <p>Loading…</p> : (
          <table><thead><tr><th>Name</th><th>Key ID</th><th>Revoked</th><th /></tr></thead><tbody>
            {(keys.data ?? []).map((k) => (
              <tr key={k.key_id}><td>{k.name}</td><td className="mono">{k.key_id}</td>
                <td>{k.revoked ? <Badge tone="red">revoked</Badge> : <Badge tone="green">active</Badge>}</td>
                <td>{!k.revoked && <button className="danger" onClick={() => revoke(k.key_id)}>Revoke</button>}</td></tr>
            ))}
          </tbody></table>
        )}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Analytics</h2>
        <ErrorBox error={analytics.error} />
        {analytics.loading ? <p>Loading…</p> : analytics.data ? (
          <>
            <div className="kv"><span className="k">Org</span><span className="mono">{analytics.data.org_id}</span></div>
            <div className="kv"><span className="k">Window</span><span>{analytics.data.window_hours}h</span></div>
            <div className="kv"><span className="k">High-risk interventions</span><span>{analytics.data.incident_preventions.total} ({(analytics.data.incident_preventions.rate * 100).toFixed(1)}%)</span></div>
            <div className="kv"><span className="k">Feedback submitted</span><span>{analytics.data.feedback_total}</span></div>
            <h2>Drift trend</h2>
            {trend.length === 0 ? <p style={{ color: "#9aa3c7" }}>No trend buckets yet.</p> :
              trend.map((t) => (
                <div key={t.bucket} style={{ display: "flex", gap: "0.75rem", alignItems: "center", fontSize: "0.85rem", margin: "0.25rem 0" }}>
                  <span className="mono" style={{ width: 130 }}>{t.bucket}</span>
                  <div className="score-bar" style={{ flex: 1 }}><div style={{ width: `${(t.avg_drift_score / maxTrend) * 100}%` }} /></div>
                  <span className="mono">{t.avg_drift_score.toFixed(3)} · {t.request_count} req</span>
                </div>
              ))}
            <h2>Key usage</h2>
            <table><thead><tr><th>Key</th><th>Uses</th><th>Last used</th></tr></thead><tbody>
              {(analytics.data.key_usage ?? []).map((u) => (
                <tr key={u.key_id}><td className="mono">{u.name} ({u.key_id.slice(0, 8)}…)</td><td>{u.use_count}</td><td className="mono">{u.last_used_at ?? "—"}</td></tr>
              ))}
            </tbody></table>
          </>
        ) : <p style={{ color: "#9aa3c7" }}>No analytics yet.</p>}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Workspace-scoped stabilize</h2>
        <label>Paste a workspace API key to attribute playground calls to this workspace</label>
        <input value={wsKey} onChange={(e) => setWsKey(e.target.value)} placeholder="sk-…" type="password" />
        <p style={{ color: "#9aa3c7", fontSize: "0.82rem" }}>
          Keys are bound to workspaces server-side (403 on cross-workspace use). The full
          playground lives at <a href="/stabilize">/stabilize</a> — paste the same key there
          to run scoped calls.
        </p>
      </div>
    </div>
  );
}
