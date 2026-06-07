# Deployment Guide

Production layout: **Cloudflare Pages** (frontend) → **Cloudflare Worker**
(gateway) → **Railway** (backend) → **Supabase** (Postgres) + **Redis Cloud** +
**Cloudflare R2** (documents).

## Architecture

```
┌──────────────────┐     ┌─────────────────────┐     ┌─────────────────────┐
│ Cloudflare Pages │────▶│ Cloudflare Worker   │────▶│ Railway (Docker)    │
│ tripora-frontend │     │ tripora-travel-ops  │     │ tripora-backend     │
└──────────────────┘     └─────────────────────┘     └──────────┬──────────┘
                                                                   │
                          ┌────────────────────────────────────────┤
                          │                                        │
                   ┌──────▼──────┐  ┌─────────────┐  ┌────────────▼────────┐
                   │  Supabase   │  │ Redis Cloud │  │ Cloudflare R2       │
                   │  PostgreSQL │  │             │  │ (+ public r2.dev)   │
                   └─────────────┘  └─────────────┘  └─────────────────────┘
```

**Current production URLs:**

| Service  | URL                                                    |
| -------- | ------------------------------------------------------ |
| Frontend | https://tripora-frontend.pages.dev                     |
| Gateway  | https://tripora-travel-ops.aryansaxenaalig.workers.dev |
| Backend  | https://tripora-backend-production.up.railway.app      |

## Prerequisites

- Cloudflare account (Pages, Workers, R2)
- Railway account (backend hosting)
- Supabase project (Postgres)
- Redis Cloud (or other managed Redis)
- DeepSeek API key (default AI)
- Resend API key (OTP email)
- `PAYMENT_MODE=mock` for Tier C (no live Razorpay yet)

## 1. Database (Supabase)

Run once from your machine (not on Railway):

```bash
cd backend
npm run migrate:up    # 17 migrations (includes 014–017 broker tables)
npx tsx src/db/run-seed.ts
npm run db:verify
```

Set `DATABASE_URL` and `DB_SSL=true` on Railway via
`.\scripts\railway-sync-env.ps1`.

## 2. Backend (Railway)

See [railway-deploy.md](./railway-deploy.md) for full steps.

```bash
railway login
railway link                    # project: tripora-backend
.\scripts\railway-sync-env.ps1
railway domain --service tripora-backend
railway up --service tripora-backend
```

**Docker:** `docker/backend.Dockerfile` (monorepo root build via
`railway.toml`).

**Required Railway vars:**

| Variable           | Example / notes                                      |
| ------------------ | ---------------------------------------------------- |
| `DATABASE_URL`     | Supabase URI (`%40` for `@` in password)             |
| `DB_SSL`           | `true`                                               |
| `JWT_SECRET`       | Same as gateway                                      |
| `REDIS_URL`        | Redis Cloud URL                                      |
| `NODE_ENV`         | `production`                                         |
| `FRONTEND_URL`     | `https://tripora-frontend.pages.dev`                 |
| `CORS_ORIGIN`      | Same as `FRONTEND_URL`                               |
| `AI_PROVIDER`      | `deepseek`                                           |
| `DEEPSEEK_API_KEY` | …                                                    |
| `RESEND_API_KEY`   | …                                                    |
| `EMAIL_FROM`       | `Tripora <onboarding@resend.dev>`                    |
| `PAYMENT_MODE`     | `mock`                                               |
| `ADMIN_EMAILS`     | Allowlisted admin emails                             |
| R2 vars            | For PDF uploads (`R2_PUBLIC_URL` = r2.dev subdomain) |

Verify: `GET https://tripora-backend-production.up.railway.app/health`

## 3. Gateway (Cloudflare Worker)

```bash
cd gateway
# Prefer OAuth over R2-only API tokens:
Remove-Item Env:CLOUDFLARE_API_TOKEN -ErrorAction SilentlyContinue
npx wrangler login

npx wrangler secret put JWT_SECRET    # same as backend
npx wrangler deploy
```

`BACKEND_ORIGIN` is set in `gateway/wrangler.toml`:

```toml
[vars]
BACKEND_ORIGIN = "https://tripora-backend-production.up.railway.app"
```

Local dev overrides via `gateway/.dev.vars` → `http://localhost:3001`.

**Do not** also define `BACKEND_ORIGIN` as a wrangler secret (binding name
conflict).

## 4. Frontend (Cloudflare Pages)

Build env (set in CI or locally before deploy):

```bash
NEXT_PUBLIC_API_URL=https://tripora-travel-ops.aryansaxenaalig.workers.dev
NEXT_PUBLIC_APP_URL=https://tripora-frontend.pages.dev
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_SENTRY_DSN=...   # optional
```

Deploy:

```bash
cd frontend
npm run build
npx wrangler pages deploy out --project-name tripora-frontend --branch main
```

Or from repo root: `npm run deploy:cloudflare`.

Static export writes to **`frontend/out/`** (not `.next/`).

## 5. Cloudflare R2 (documents)

Configure bucket + S3 credentials in Railway env. Set `R2_PUBLIC_URL` to your
public `pub-*.r2.dev` URL so PDF links work in the browser.

Reference: `infra/r2-config.toml`.

## 6. Queues (optional)

Without `QUEUE_URL`, document jobs run **inline** after payment (see
`document.service.ts`). For async workers, create queues per
`infra/queues-config.toml` and set `QUEUE_URL` on Railway.

## 7. CI/CD

`.github/workflows/ci.yml` on push to `main`:

1. Lint + test (backend, frontend, gateway)
2. Set gateway `JWT_SECRET` secret
3. Deploy gateway worker
4. Build frontend with production `NEXT_PUBLIC_*` vars
5. Deploy Pages (`out/`)

GitHub secrets / vars needed:

| Name                     | Purpose                           |
| ------------------------ | --------------------------------- |
| `CLOUDFLARE_API_TOKEN`   | Workers + Pages deploy            |
| `CLOUDFLARE_ACCOUNT_ID`  | Account ID                        |
| `JWT_SECRET`             | Gateway worker secret             |
| `NEXT_PUBLIC_API_URL`    | Repo variable (optional override) |
| `NEXT_PUBLIC_APP_URL`    | Repo variable                     |
| `NEXT_PUBLIC_SUPABASE_*` | Repo variables                    |

Backend deploy is **manual via Railway CLI** (or Railway GitHub integration).

## 8. Monitoring

- `GET /health` — database connectivity
- `GET /metrics` — request metrics
- `SENTRY_DSN` — backend + frontend error tracking
- `ALERT_WEBHOOK_URL` — optional Slack alerts

## 9. Security checklist

- [ ] `JWT_SECRET` identical on backend (Railway) and gateway (wrangler secret)
- [ ] `CORS_ORIGIN` matches Pages URL only
- [ ] `ADMIN_EMAILS` set in production (no open admin in prod)
- [ ] Resend sender verified before production email volume
- [ ] Never commit `.env` / `.dev.vars`
- [ ] Unset R2-only `CLOUDFLARE_API_TOKEN` when deploying Workers via OAuth
- [ ] Rotate keys if exposed in chat or logs

## Related docs

- [tier-c-deploy.md](./tier-c-deploy.md) — mock payment launch checklist
- [railway-deploy.md](./railway-deploy.md) — Railway-specific troubleshooting
