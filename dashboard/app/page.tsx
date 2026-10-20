"use client";
import { ErrorBox, Score, useGw, Badge } from "@/lib/ui";

type Health = { status?: string; [k: string]: unknown };
type Telemetry = {
  status?: string;
  metrics?: Record<string, number>;
  total_requests?: number;
  drift_alerts?: number;
  high_risk_interventions?: number;
  missed_detection_total?: number;
  tenants?: number;
  [k: string]: unknown;
};

function metric(t: Telemetry | null, key: string): number | string {
  if (!t) return "—";
  if (t.metrics && typeof t.metrics[key] === "number") return t.metrics[key] as number;
  const v = t[key];
  return typeof v === "number" ? v : "—";
}

export default function OverviewPage() {
  const health = useGw<Health>("health");
  const tele = useGw<Telemetry>("telemetry");
  const ok = health.data && (health.data.status === "ok" || health.data.status === undefined);

  return (
    <div>
      <h1>Overview</h1>
      <ErrorBox error={health.error ?? tele.error} />
      <div className="grid">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Gateway</h2>
          {health.loading ? <p>Loading…</p> : (
            <>
              <div className="kv"><span className="k">Status</span>{ok ? <Badge tone="green">online</Badge> : <Badge tone="red">degraded</Badge>}</div>
              {health.data && Object.entries(health.data).filter(([k]) => k !== "status").slice(0, 5).map(([k, v]) => (
                <div className="kv" key={k}><span className="k">{k}</span><span className="mono">{String(v)}</span></div>
              ))}
            </>
          )}
        </div>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Telemetry (live)</h2>
          {tele.loading ? <p>Loading…</p> : tele.data ? (
            <>
              <div className="kv"><span className="k">Requests</span><span>{metric(tele.data, "requests_total")}</span></div>
              <div className="kv"><span className="k">Stabilize successes</span><span>{metric(tele.data, "stabilize_success_total")}</span></div>
              <div className="kv"><span className="k">High-risk interventions</span><span>{metric(tele.data, "high_risk_interventions")}</span></div>
              <div className="kv"><span className="k">Missed detections (operator corrections)</span><span>{metric(tele.data, "missed_detection_total")}</span></div>
              <div className="kv"><span className="k">Feedback submitted</span><span>{metric(tele.data, "feedback_total")}</span></div>
            </>
          ) : <p>No telemetry yet.</p>}
        </div>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Start here</h2>
          <p style={{ color: "#9aa3c7", fontSize: "0.9rem" }}>
            Organizations group members and workspaces. Workspaces own API keys
            and scoped analytics. The stabilized-vector playground runs the real
            HRM v2 engine through the gateway.
          </p>
          <p><a href="/orgs">Manage organizations →</a></p>
          <p><a href="/stabilize">Open the stabilize playground →</a></p>
        </div>
      </div>
    </div>
  );
}
