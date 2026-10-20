"use client";
import { ErrorBox, useGw, Badge } from "@/lib/ui";

export default function HealthPage() {
  const health = useGw<Record<string, unknown>>("health");
  return (
    <div>
      <h1>Gateway health</h1>
      <ErrorBox error={health.error} />
      <div className="card">
        {health.loading ? <p>Loading…</p> : health.data ? (
          <>
            <div className="kv"><span className="k">Reachable via BFF</span><Badge tone="green">yes</Badge></div>
            {Object.entries(health.data).map(([k, v]) => (
              <div className="kv" key={k}><span className="k">{k}</span><span className="mono">{typeof v === "object" ? JSON.stringify(v) : String(v)}</span></div>
            ))}
          </>
        ) : <p style={{ color: "#9aa3c7" }}>No response from the gateway.</p>}
        <div style={{ marginTop: "0.75rem" }}><button className="ghost" onClick={health.reload}>Re-check</button></div>
      </div>
      <p style={{ color: "#9aa3c7", fontSize: "0.82rem" }}>
        If this fails, confirm the gateway is running and GATEWAY_URL / GATEWAY_API_KEY /
        USER_ID_SIGNING_SECRET are set for the dashboard process (see dashboard/README.md).
      </p>
    </div>
  );
}
