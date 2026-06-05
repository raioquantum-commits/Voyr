# Tripora Deployment — Handoff Document

Last updated: June 5, 2026.

## Production topology

| Layer     | Host              | URL / name                                             |
| --------- | ----------------- | ------------------------------------------------------ |
| Frontend  | Cloudflare Pages  | https://tripora-frontend.pages.dev                     |
| Gateway   | Cloudflare Worker | https://tripora-travel-ops.aryansaxenaalig.workers.dev |
| Backend   | Railway           | https://tripora-backend-production.up.railway.app      |
| Database  | Supabase Postgres | Project ref in Supabase dashboard (not stored in repo) |
| Cache     | Redis Cloud       | Via `REDIS_URL` on Railway                             |
| Documents | Cloudflare R2     | Bucket `tripora`, public r2.dev URL                    |

## Completed

### Infrastructure

- Gateway worker `tripora-travel-ops` deployed; `JWT_SECRET` set via wrangler
- `BACKEND_ORIGIN` → Railway URL in `gateway/wrangler.toml`
- Frontend static export deployed to Pages (`out/`)
- Supabase: **12 migrations**, **33 tables**, visa + inventory seeded
- Railway project `tripora-backend` linked; env synced from `backend/.env`
- CI deploys gateway + Pages on push to `main`

### Product

- OTP-only login (Google button removed from UI)
- Mock payments (`PAYMENT_MODE=mock`, `/payment/mock`, `/payment/return`)
- Auto booking confirm after payment (no manual admin confirm/reject)
- Admin ops UI `/admin/ops` — server-side `ADMIN_EMAILS` allowlist
- Visa admin `/travel-visa/admin` with CRUD + corrections
- `useApi()` / `adminFetch` with JWT refresh in `AuthProvider`
- DeepSeek default AI provider
- Inline document generation when `QUEUE_URL` unset
- Resend test sender: `Tripora <onboarding@resend.dev>`

## Pending (when Railway is available)

1. **`railway up --service tripora-backend`** — backend returns 404 until deploy
   succeeds
2. Confirm `GET /health` on Railway URL → `database: connected`
3. End-to-end smoke: OTP → chat → mock pay → admin ops active booking

## Optional later

- Live Razorpay (`PAYMENT_MODE=live` + webhook secret)
- Verify custom domain in Resend (replace `onboarding@resend.dev`)
- Mapbox token for TripMap
- Cloudflare Queues for async document workers
- Google OAuth UI (backend route exists)

## Key paths

| Area             | Path                                                         |
| ---------------- | ------------------------------------------------------------ |
| Backend env      | `backend/.env` → `scripts/railway-sync-env.ps1`              |
| Gateway config   | `gateway/wrangler.toml`, `gateway/.dev.vars`                 |
| Frontend env     | `frontend/.env.local`                                        |
| Migrations       | `backend/scripts/migrate-up.mjs`, `npm run migrate:up`       |
| DB verify        | `backend/scripts/verify-db.mjs`                              |
| Deploy scripts   | `scripts/deploy-cloudflare.ps1`, `npm run deploy:cloudflare` |
| Docker           | `docker/backend.Dockerfile`, `railway.toml`                  |
| Admin ops UI     | `frontend/src/app/admin/ops/`                                |
| Payment return   | `frontend/src/app/payment/return/`                           |
| Admin middleware | `backend/src/infra/admin.middleware.ts`                      |

## Docs index

| Doc                                      | Purpose                         |
| ---------------------------------------- | ------------------------------- |
| [README.md](../README.md)                | Overview, quick start           |
| [setup.md](./setup.md)                   | Local dev, Supabase, migrations |
| [deployment.md](./deployment.md)         | Full production deploy          |
| [railway-deploy.md](./railway-deploy.md) | Railway backend                 |
| [tier-c-deploy.md](./tier-c-deploy.md)   | Mock payment checklist          |
| [api.md](./api.md)                       | REST reference                  |
| [architecture.md](./architecture.md)     | System design                   |

## Wrangler note

If `CLOUDFLARE_API_TOKEN` in the shell is R2-scoped, Workers deploy fails with
auth error 10000. Unset it and use `npx wrangler login` instead.
