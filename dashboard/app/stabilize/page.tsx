"use client";
import { useState } from "react";
import { ErrorBox, gw, Score, RiskBadge } from "@/lib/ui";

type StabilizeOut = {
  request_id: string;
  stabilized_vector: number[];
  drift_score: number;
  risk_level: string;
  actions: string[];
  diagnostics: Record<string, number>;
};

export default function StabilizePage() {
  const [values, setValues] = useState("0.5, 0.51, 0.49, 0.52, 0.48, 0.5, 0.5, 0.53, 0.47, 0.5, 0.5, 0.51, 0.49, 0.5, 0.52, 0.48, 0.5, 0.5, 0.51, 0.49, 0.5, 0.5, 0.52, 0.48");
  const [outputText, setOutputText] = useState("The retrieval pipeline returned 12 documents in 240ms with a cached embedding index.");
  const [tenant, setTenant] = useState("demo-tenant");
  const [workspaceId, setWorkspaceId] = useState("");
  const [keyId, setKeyId] = useState("");
  const [wsKey, setWsKey] = useState("");
  const [embedding, setEmbedding] = useState("");
  const [out, setOut] = useState<StabilizeOut | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fb, setFb] = useState(0.5);
  const [fbMsg, setFbMsg] = useState<string | null>(null);

  async function run() {
    setError(null); setOut(null); setBusy(true);
    try {
      const metric_window = values.split(/[\s,]+/).filter(Boolean).map(Number);
      if (metric_window.length < 24 || metric_window.some((x) => !Number.isFinite(x)))
        throw new Error("Provide at least 24 finite metric values, comma-separated.");
      const emb = embedding.trim() ? embedding.split(/[\s,]+/).filter(Boolean).map(Number) : null;
      if (!outputText.trim() && !emb) throw new Error("The gateway requires model output: text or embedding.");
      const headers: Record<string, string> = {};
      if (keyId) headers["x-workspace-key-id"] = keyId;
      if (wsKey) headers["x-workspace-key"] = wsKey;
      if (workspaceId) headers["x-workspace-id"] = workspaceId;
      const body: Record<string, unknown> = {
        tenant_id: tenant,
        request_id: `dash-${Date.now()}`,
        workspace_id: workspaceId || null,
        text: outputText.trim() || null,
        metric_window,
        embedding: emb,
      };
      setOut((await gw("stabilize", "POST", body, headers)) as StabilizeOut);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  async function sendFeedback() {
    setFbMsg(null);
    try {
      await gw("feedback", "POST", {
        tenant_id: tenant,
        request_id: out?.request_id,
        workspace_id: workspaceId || null,
        corrected: true,
        correction_score: fb,
      });
      setFbMsg("Feedback recorded — thank you.");
    } catch (e) { setFbMsg(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <div>
      <h1>Stabilize playground</h1>
      <p style={{ color: "#9aa3c7", fontSize: "0.9rem" }}>
        Runs the real HRM v2 engine through the gateway. Every run returns the drift score,
        risk level, actions, and the formal-block diagnostics (prediction residual, memory,
        geometry energy, ledger residual).
      </p>
      <ErrorBox error={error} />
      <div className="card">
        <div className="form-row">
          <div><label>Tenant ID</label><input value={tenant} onChange={(e) => setTenant(e.target.value)} /></div>
          <div><label>Workspace ID (optional)</label><input value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)} placeholder="ws_…" /></div>
        </div>
        <div className="form-row">
          <div><label>Workspace key ID (optional)</label><input value={keyId} onChange={(e) => setKeyId(e.target.value)} placeholder="key_…" /></div>
          <div><label>Workspace key secret (optional)</label><input type="password" value={wsKey} onChange={(e) => setWsKey(e.target.value)} placeholder="sk-…" /></div>
        </div>
        <label>Metric window (≥24 values, comma-separated)</label>
        <textarea rows={3} value={values} onChange={(e) => setValues(e.target.value)} className="mono" />
        <label>Model output text (gateway requires text or embedding; text is accepted but not yet consumed by the engine)</label>
        <textarea rows={2} value={outputText} onChange={(e) => setOutputText(e.target.value)} />
        <label>Embedding (optional, comma-separated floats)</label>
        <input value={embedding} onChange={(e) => setEmbedding(e.target.value)} placeholder="0.1, -0.2, …" className="mono" />
        <div style={{ marginTop: "0.75rem" }}>
          <button onClick={run} disabled={busy}>{busy ? "Running…" : "Run stabilize"}</button>
        </div>
      </div>
      {out && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Result <span className="mono" style={{ fontSize: "0.8rem", color: "#9aa3c7" }}>{out.request_id}</span></h2>
          <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "0.5rem" }}>
            <RiskBadge level={out.risk_level} />
            <span style={{ color: "#9aa3c7", fontSize: "0.85rem" }}>Actions: {(out.actions ?? []).join(", ") || "none"}</span>
          </div>
          <Score label="drift_score (production: 0.65 baseline + 0.35 HRM)" value={out.drift_score} />
          <h2>Diagnostics</h2>
          {Object.entries(out.diagnostics ?? {}).map(([k, v]) => (
            <div className="kv" key={k}><span className="k">{k}</span><span className="mono">{typeof v === "number" ? v.toFixed(6) : String(v)}</span></div>
          ))}
          <h2>Stabilized vector (24)</h2>
          <pre className="mono">{JSON.stringify(out.stabilized_vector.map((x) => Number(x.toFixed(4))), null, 1)}</pre>
          <h2>Operator feedback</h2>
          <div className="form-row">
            <div style={{ maxWidth: 220 }}><label>Correction score (0–1)</label>
              <input type="number" min={0} max={1} step={0.1} value={fb} onChange={(e) => setFb(Number(e.target.value))} /></div>
            <div style={{ flex: "0 0 auto" }}><label>&nbsp;</label><button className="ghost" onClick={sendFeedback}>Send feedback</button></div>
          </div>
          {fbMsg && <p style={{ color: "#9aa3c7", fontSize: "0.85rem" }}>{fbMsg}</p>}
          <p style={{ color: "#9aa3c7", fontSize: "0.8rem" }}>
            Feedback on green-rated requests counts as a missed detection (Phase 2 honesty rename).
          </p>
        </div>
      )}
    </div>
  );
}
