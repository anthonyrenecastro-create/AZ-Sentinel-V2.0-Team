"use client";
import { useCallback, useEffect, useState } from "react";

export async function gw(path: string, method = "GET", body?: unknown, extraHeaders?: Record<string, string>) {
  const res = await fetch(`/api/gw/${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(extraHeaders ?? {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data: unknown;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  if (!res.ok) {
    const detail = (data as { detail?: string })?.detail ?? text ?? `HTTP ${res.status}`;
    throw new Error(Array.isArray(detail) ? detail.map((d: { msg?: string }) => d.msg ?? JSON.stringify(d)).join("; ") : String(detail));
  }
  return data;
}

export function useGw<T>(path: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!path);
  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true); setError(null);
    try { setData(await gw(path) as T); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);
  useEffect(() => { void reload(); }, [reload]);
  return { data, error, loading, reload };
}

export function ErrorBox({ error }: { error: string | null }) {
  if (!error) return null;
  return <div className="err">{error}</div>;
}

export function Score({ value, label }: { value: number; label: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div style={{ margin: "0.4rem 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem" }}>
        <span style={{ color: "#9aa3c7" }}>{label}</span>
        <span className="mono">{value.toFixed(4)}</span>
      </div>
      <div className="score-bar"><div style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function Badge({ tone, children }: { tone: "green" | "red" | "amber" | "blue"; children: React.ReactNode }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function RiskBadge({ level }: { level: string }) {
  const tone = level === "red" ? "red" : level === "yellow" ? "amber" : "green";
  return <Badge tone={tone}>{level}</Badge>;
}
