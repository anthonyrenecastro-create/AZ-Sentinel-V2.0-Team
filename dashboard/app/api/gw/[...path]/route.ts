import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

// BFF proxy: the browser never sees gateway secrets. This handler holds
// GATEWAY_API_KEY + USER_ID_SIGNING_SECRET server-side and signs the user
// identity with HMAC-SHA256 (gateway/core/auth.py sign_user_id).
const GATEWAY_URL = process.env.GATEWAY_URL ?? "http://localhost:8000";
const GATEWAY_API_KEY = process.env.GATEWAY_API_KEY ?? "";
const SIGNING_SECRET = process.env.USER_ID_SIGNING_SECRET ?? "";
const DASHBOARD_USER_ID = process.env.DASHBOARD_USER_ID ?? "dashboard-operator";

function sign(userId: string): string {
  return createHmac("sha256", SIGNING_SECRET).update(userId).digest("hex");
}

async function proxy(req: NextRequest, path: string[]): Promise<NextResponse> {
  const qs = req.nextUrl.search;
  const url = `${GATEWAY_URL}/v1/${path.join("/")}${qs}`;
  const headers: Record<string, string> = {
    "X-API-Key": GATEWAY_API_KEY,
    "X-User-Id": DASHBOARD_USER_ID,
    "X-User-Signature": sign(DASHBOARD_USER_ID),
    "Content-Type": "application/json",
  };
  // Workspace-scoped calls (stabilize) pass the workspace key through headers
  // set by the page forms; forward them untouched.
  for (const h of ["x-workspace-key-id", "x-workspace-key", "x-workspace-id"]) {
    const v = req.headers.get(h);
    if (v) headers[h] = v;
  }
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const body = hasBody ? await req.text() : undefined;
  try {
    const res = await fetch(url, { method: req.method, headers, body, cache: "no-store" });
    const text = await res.text();
    const ct = res.headers.get("content-type") ?? "application/json";
    return new NextResponse(text, { status: res.status, headers: { "content-type": ct } });
  } catch (err) {
    return NextResponse.json(
      { detail: `Dashboard BFF could not reach gateway at ${GATEWAY_URL}: ${String(err)}` },
      { status: 502 }
    );
  }
}

export async function GET(req: NextRequest, ctx: { params: { path: string[] } }) {
  return proxy(req, ctx.params.path);
}
export async function POST(req: NextRequest, ctx: { params: { path: string[] } }) {
  return proxy(req, ctx.params.path);
}
export async function DELETE(req: NextRequest, ctx: { params: { path: string[] } }) {
  return proxy(req, ctx.params.path);
}
