# Sentinel Teams Dashboard (Phase 3)

Next.js 14 (App Router + TypeScript) team console for the Sentinel Teams Gateway.

## Architecture: BFF (backend-for-frontend)

The browser never holds gateway secrets. Next.js route handlers under
`app/api/gw/[...path]/` run server-side and:

1. read `GATEWAY_API_KEY`, `USER_ID_SIGNING_SECRET` from the process env,
2. sign the operator identity with HMAC-SHA256 (same `sign_user_id` scheme as
   `gateway/core/auth.py`),
3. proxy to the FastAPI gateway (`/v1/...`) and return the response.

Secrets are never `NEXT_PUBLIC_` — they cannot leak into the client bundle.

## Run it

```bash
# 1. Gateway (in the repo root; the venv approach from Phase 1 works):
#    GATEWAY_API_KEY=... USER_ID_SIGNING_SECRET=... TEAM_STORE_BACKEND=memory \
#      uvicorn gateway.main:app --port 8000

# 2. Dashboard:
cd dashboard
cp .env.example .env   # fill in the same GATEWAY_API_KEY + USER_ID_SIGNING_SECRET
npm install
npm run dev            # http://localhost:3100
```

## Screens (each mapped 1:1 to real gateway endpoints)

| Screen | Endpoints |
|---|---|
| Overview `/` | `GET /v1/health`, `GET /v1/telemetry` |
| Organizations `/orgs` | `POST /v1/team/orgs` |
| Org detail `/orgs/[id]` | `GET/POST /v1/team/orgs/{id}/members`, `POST /v1/team/orgs/{id}/workspaces`, `GET /v1/team/orgs/{id}/audit`, `GET /v1/team/orgs/{id}/analytics/team-activity` |
| Workspace `/workspaces/[id]` | `GET/POST/DELETE /v1/team/workspaces/{id}/api-keys`, `GET /v1/team/workspaces/{id}/analytics` |
| Playground `/stabilize` | `POST /v1/stabilize`, `POST /v1/feedback` |
| Telemetry `/telemetry` | `GET /v1/telemetry` (json + prometheus) |
| Health `/health` | `GET /v1/health` |

Note: the gateway exposes no org-list or workspace-list endpoints, so org IDs and
workspace IDs the operator opens are tracked in the browser's localStorage.
