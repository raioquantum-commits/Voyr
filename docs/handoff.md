# Voyr Deployment — Handoff Document

Last updated: June 7, 2026.

## Production topology

| Layer     | Host              | URL / name                                             |
| --------- | ----------------- | ------------------------------------------------------ |
| Frontend  | Cloudflare Pages  | https://voyr-frontend.pages.dev                        |
| Gateway   | Cloudflare Worker | https://voyr-travel-ops.aryansaxenaalig.workers.dev    |
| Backend   | Railway           | https://voyr-backend-production.up.railway.app         |
| Database  | Supabase Postgres | Project ref in Supabase dashboard (not stored in repo) |
| Cache     | Redis Cloud       | Via `REDIS_URL` on Railway                             |
| Documents | Cloudflare R2     | Bucket `voyr`, public r2.dev URL                       |

## Completed

### Infrastructure

- Gateway worker `voyr-travel-ops` deployed; `JWT_SECRET` set via wrangler
- `BACKEND_ORIGIN` → Railway URL in `gateway/wrangler.toml`
- Frontend static export deployed to Pages (`out/`)
- Supabase: **17 migrations**, **37 tables**, visa + inventory seeded
- Migrations **014–017**: curated listings, margin rules, fulfillments, travel
  profiles
- Railway project `voyr-backend`, service `voyr-backend` linked; env synced from
  `backend/.env`
- CI deploys gateway + Pages on push to `main`
- Brand color: custom deep blue `#0e23e3` (`violet` Tailwind palette override)

### Product

- OTP-only login (Google button removed from UI)
- Mock payments (`PAYMENT_MODE=mock`, `/payment/mock`, `/payment/return`)
- Auto booking confirm after payment (no manual admin confirm/reject)
- **Broker platform**: curated listings, margin rules, fulfillment ledger,
  supply adapters
- Interactive chat with live Makcorps / Geoapify / Aviation data + Voyr Pick
  cards
- Server-side conversation context, plan_data selections, rolling summary
  compaction
- Admin ops UI `/admin/ops` — queues + **fulfillments** tab
- Admin **listings** `/admin/listings` and **pricing** `/admin/pricing`
- Visa admin `/travel-visa/admin` with CRUD + corrections
- `useApi()` / `adminFetch` with JWT refresh in `AuthProvider`
- DeepSeek default AI provider
- Inline document generation when `QUEUE_URL` unset
- Resend test sender: `Voyr <onboarding@resend.dev>`

## Post-deploy checklist

1. Run `cd backend && npm run migrate:up` against Supabase if 014–017 not
   applied
2. Confirm `GET /health` on Railway URL → `database: connected`
3. Set travel API keys on Railway: `MAKCORPS_API_KEY`, `GEOAPIFY_API_KEY`,
   `AVIATION_STACK_API_KEY`
4. Smoke test: OTP → chat (live cards) → select hotel → mock pay → fulfillments
   in admin ops
5. Create a curated listing with `inventory_option_id` linked to inventory for
   full quote path

## Optional later

- Live Razorpay (`PAYMENT_MODE=live` + webhook secret)
- Riya Connect production adapter (replace Makcorps/Geoapify/Aviation for book
  flow)
- Verify custom domain in Resend (replace `onboarding@resend.dev`)
- Mapbox token for TripMap
- Cloudflare Queues for async document workers
- Google OAuth UI (backend route exists)

## Key paths

| Area             | Path                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------- |
| Backend env      | `backend/.env` → `scripts/railway-sync-env.ps1`                                       |
| Gateway config   | `gateway/wrangler.toml`, `gateway/.dev.vars`                                          |
| Frontend env     | `frontend/.env.local`                                                                 |
| Migrations       | `backend/scripts/migrate-up.mjs`, `npm run migrate:up`                                |
| DB verify        | `backend/scripts/verify-db.mjs`                                                       |
| Deploy scripts   | `scripts/deploy-cloudflare.ps1`, `npm run deploy:cloudflare`                          |
| Docker           | `docker/backend.Dockerfile`, `railway.toml`                                           |
| Admin ops UI     | `frontend/src/app/admin/ops/`                                                         |
| Admin listings   | `frontend/src/app/admin/listings/`                                                    |
| Admin pricing    | `frontend/src/app/admin/pricing/`                                                     |
| Broker modules   | `backend/src/modules/curated-listings/`, `pricing/`, `fulfillment/`, `travel-supply/` |
| Chat cards       | `frontend/src/app/chat/components/cards/`                                             |
| Payment return   | `frontend/src/app/payment/return/`                                                    |
| Admin middleware | `backend/src/infra/admin.middleware.ts`                                               |

## Docs index

| Doc                                      | Purpose                         |
| ---------------------------------------- | ------------------------------- |
| [README.md](../README.md)                | Overview, quick start           |
| [setup.md](./setup.md)                   | Local dev, Supabase, migrations |
| [deployment.md](./deployment.md)         | Full production deploy          |
| [railway-deploy.md](./railway-deploy.md) | Railway backend                 |
| [tier-c-deploy.md](./tier-c-deploy.md)   | Mock payment checklist          |
| [api.md](./api.md)                       | REST reference                  |
| [architecture.md](./architecture.md)     | System design + broker model    |

## Wrangler note

If `CLOUDFLARE_API_TOKEN` in the shell is R2-scoped, Workers deploy fails with
auth error 10000. Unset it and use `npx wrangler login` instead.
