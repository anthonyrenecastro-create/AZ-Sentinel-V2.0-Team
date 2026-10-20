"use client";
import { useState } from "react";
import { ErrorBox, gw } from "@/lib/ui";

import { loadOrgIds, saveOrgId } from "@/lib/orgs";

type Org = { org_id: string; name: string; created_by: string; created_at: string };

export default function OrgsPage() {
  const [ids, setIds] = useState<string[]>(() => (typeof window !== "undefined" ? loadOrgIds() : []));
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  async function create() {
    if (!name.trim()) return;
    setBusy(true); setError(null);
    try {
      const org = (await gw("team/orgs", "POST", { name })) as Org;
      saveOrgId(org.org_id);
      setIds(loadOrgIds());
      setName("");
      window.location.href = `/orgs/${org.org_id}`;
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  return (
    <div>
      <h1>Organizations</h1>
      <ErrorBox error={error} />
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Create organization</h2>
        <div className="form-row">
          <div><label>Organization name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Reliability" /></div>
          <div style={{ flex: "0 0 auto" }}><label>&nbsp;</label><button onClick={create} disabled={busy}>Create</button></div>
        </div>
        <p style={{ color: "#9aa3c7", fontSize: "0.82rem" }}>
          The gateway exposes no org-list endpoint, so organizations opened from this
          browser are tracked locally and linked directly.
        </p>
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Your organizations (this browser)</h2>
        {ids.length === 0 ? <p style={{ color: "#9aa3c7" }}>None yet — create one above.</p> : (
          <table><thead><tr><th>Org ID</th><th /></tr></thead><tbody>
            {ids.map((id) => (<tr key={id}><td className="mono">{id}</td><td><a href={`/orgs/${id}`}>Open →</a></td></tr>))}
          </tbody></table>
        )}
      </div>
    </div>
  );
}
