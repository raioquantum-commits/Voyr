# Tier C deployment checklist (payments mocked)

# Production URLs (June 2026)

# Frontend: https://tripora-frontend.pages.dev

# Gateway: https://tripora-travel-ops.aryansaxenaalig.workers.dev

# Backend: https://tripora-backend-production.up.railway.app (Railway)

Use this when shipping production travel ops **without live Razorpay**.

## 1. Infrastructure

| Service            | Notes                                                                                                    |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| **PostgreSQL**     | Managed instance; run `cd backend && npm run migrate:up`                                                 |
| **Redis**          | Required in production (`REDIS_REQUIRED=true` or `NODE_ENV=production`)                                  |
| **Backend**        | **Railway** — `docker/backend.Dockerfile` + `railway.toml`; see [railway-deploy.md](./railway-deploy.md) |
| **Gateway Worker** | Deploy from `gateway/` — name **`tripora-travel-ops`** (matches root `wrangler.toml`)                    |
| **Frontend**       | Cloudflare Pages static export; set build env vars                                                       |

## 2. Required backend environment (Railway service vars)

Set via `.\scripts\railway-sync-env.ps1` or Railway dashboard. Production URLs:

```bash
FRONTEND_URL=https://tripora-frontend.pages.dev
CORS_ORIGIN=https://tripora-frontend.pages.dev
```

Core vars:

```bash
DATABASE_URL=...   # Supabase; @ in password → %40
DB_SSL=true
JWT_SECRET=...     # same as gateway
REDIS_URL=...
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=...
RESEND_API_KEY=...
EMAIL_FROM=Tripora <onboarding@resend.dev>
PAYMENT_MODE=mock
ADMIN_EMAILS=ops@yourcompany.com
NODE_ENV=production
```

Optional: `GEOAPIFY_API_KEY`, `MAKCORPS_API_KEY`, `AVIATION_STACK_API_KEY`, R2
vars for documents, `QUEUE_URL` for async PDF workers.

After first deploy with broker features, ensure migrations **014–017** are
applied (`curated_listings`, `provider_margin_rules`, `booking_fulfillments`,
`user_travel_profiles`).

## 3. Gateway secrets

```bash
cd gateway
# Unset R2-only CLOUDFLARE_API_TOKEN; use `npx wrangler login` if needed
npx wrangler secret put JWT_SECRET   # same value as backend
# BACKEND_ORIGIN is in gateway/wrangler.toml (Railway URL); override in .dev.vars locally
npm run deploy
```

Public routes include `/auth/login`, `/auth/verify`, `/auth/refresh`,
`/auth/google`, `/auth/logout`, `/webhook/payment`.

## 4. Frontend environment (Pages)

```bash
NEXT_PUBLIC_API_URL=https://tripora-travel-ops.aryansaxenaalig.workers.dev
NEXT_PUBLIC_APP_URL=https://tripora-frontend.pages.dev
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
# NEXT_PUBLIC_MAPBOX_TOKEN=...   # optional
```

OTP-only auth — no Google client ID required.

## 5. Database seed (first deploy)

```bash
cd backend
npm run migrate:up
npx tsx src/db/run-seed.ts
node scripts/verify-db.mjs
```

Seeds travel-visa reference data and demo inventory.

## 6. Mock payment flow

1. User completes checkout in chat → `checkout_url` opens
   `/payment/mock?payment_id=...`
2. User clicks **Mark as paid** → `POST /payment/mock/complete`
3. User lands on `/payment/return` → polls `GET /payment/:id` (status `paid`)

To enable real Razorpay later: set `PAYMENT_MODE=live`, implement Orders API in
`payment.service.ts`, configure webhook URL + `PAYMENT_WEBHOOK_SECRET`.

## 7. Admin access

- No client-side admin secret.
- Backend `ADMIN_EMAILS` / `ADMIN_USER_IDS` must include the signed-in user.
- UI calls `GET /admin/access` before showing `/admin/ops` or
  `/travel-visa/admin`.

## 8. Single Worker URL

Use **one** production API URL in `NEXT_PUBLIC_API_URL`:

- GitHub Actions deploys `gateway/wrangler.toml` → `tripora-travel-ops`
- Cloudflare Workers Builds should use the same name (root `wrangler.toml`)

Do not mix `tripora-gateway` and `tripora-travel-ops` in different env vars.

## 9. Verify

- [ ] `GET /health` on backend → `database: connected`
- [ ] OTP login through gateway
- [ ] Chat stream after login
- [ ] Mock checkout → paid → booking appears in `/admin/ops` **Active bookings**
- [ ] Admin pages work only for allowlisted email
