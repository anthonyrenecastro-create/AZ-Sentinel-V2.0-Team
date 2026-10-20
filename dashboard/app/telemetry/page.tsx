"use client";
import { useState } from "react";
import { ErrorBox, useGw } from "@/lib/ui";

export default function TelemetryPage() {
  const [format, setFormat] = useState<"json" | "prometheus">("json");
  const tele = useGw<Record<string, unknown>>(format === "json" ? "telemetry" : "telemetry?format=prometheus");
  return (
    <div>
      <h1>Telemetry</h1>
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.75rem" }}>
        <button className={format === "json" ? "" : "ghost"} onClick={() => setFormat("json")}>JSON</button>
        <button className={format === "prometheus" ? "" : "ghost"} onClick={() => setFormat("prometheus")}>Prometheus</button>
      </div>
      <ErrorBox error={tele.error} />
      <div className="card">
        {tele.loading ? <p>Loading…</p> : tele.data ? (
          <pre>{format === "prometheus" ? String((tele.data as { raw?: string }).raw ?? JSON.stringify(tele.data, null, 2)) : JSON.stringify(tele.data, null, 2)}</pre>
        ) : <p style={{ color: "#9aa3c7" }}>No telemetry available.</p>}
      </div>
      <p style={{ color: "#9aa3c7", fontSize: "0.82rem" }}>
        Counters are named for what they count (Phase 2): <span className="mono">gateway_missed_detection_total</span> and
        <span className="mono"> gateway_high_risk_interventions_total</span>.
      </p>
    </div>
  );
}
