# Development Setup

## Prerequisites

- **Node.js** ≥ 20.0.0
- **npm** ≥ 10
- **PostgreSQL** — local Docker **or** Supabase project
- **Redis** — local or Redis Cloud (`REDIS_URL` required at backend startup)
- **Git**
- (Optional) **Cloudflare account** — gateway / Pages deploy
- (Optional) **Railway account** — production backend

## Quick Start

```bash
git clone https://github.com/AryanSaxenaa/Tripora-Travel-Ops.git
cd Tripora-Travel-Ops
npm install

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
cp gateway/.env.example gateway/.dev.vars

# Edit backend/.env — minimum:
#   DATABASE_URL=...
#   JWT_SECRET=...
#   REDIS_URL=...
#   DEEPSEEK_API_KEY=...
# Match JWT_SECRET in gateway/.dev.vars
```

## Database Setup

### Option A: Supabase (production + can use for dev)

1. Create a project at [supabase.com](https://supabase.com).
2. **Project Settings → Database → Connection string → URI**
3. Put in `backend/.env` as `DATABASE_URL` (encode `@` in password as `%40`).
4. Set `DB_SSL=true`.

**Windows note:** direct host `db.*.supabase.co` is IPv6-only. Use:

```bash
cd backend
npm run migrate:up    # uses scripts/migrate-up.mjs (IPv6 + SSL)
```

Or use the **session pooler** URL (port 6543) from the Supabase dashboard.

### Option B: Local PostgreSQL (Docker)

```bash
docker run -d \
  --name tripora-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=tripora \
  -p 5432:5432 \
  postgres:16-alpine
```

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/tripora
DB_SSL=false
```

### Migrations & seed

```bash
cd backend
npm run migrate:up          # 17 migrations → 37 tables
npx tsx src/db/run-seed.ts  # visa + demo inventory
npm run db:verify           # list tables + migration count
```

From repo root:

```bash
npm run db:migrate
npm run db:verify
```

## Environment Variables

### Backend (`backend/.env`)

| Variable                 | Required          | Description                            |
| ------------------------ | ----------------- | -------------------------------------- |
| `DATABASE_URL`           | Yes               | Supabase or local Postgres             |
| `DB_SSL`                 | Yes for Supabase  | `true` for Supabase                    |
| `JWT_SECRET`             | Yes               | Must match `gateway/.dev.vars`         |
| `REDIS_URL`              | Yes               | Redis connection string                |
| `AI_PROVIDER`            | No                | Default `deepseek`                     |
| `DEEPSEEK_API_KEY`       | Yes (default)     | DeepSeek API key                       |
| `RESEND_API_KEY`         | For OTP email     | Resend API key                         |
| `EMAIL_FROM`             | For email         | e.g. `Tripora <onboarding@resend.dev>` |
| `PAYMENT_MODE`           | No                | Default `mock`                         |
| `MAKCORPS_API_KEY`       | Prod chat hotels  | Makcorps hotel search                  |
| `GEOAPIFY_API_KEY`       | Prod chat places  | Geoapify activities / geocoding        |
| `AVIATION_STACK_API_KEY` | Prod chat flights | Aviation Stack routes                  |
| `ADMIN_EMAILS`           | For admin UI      | Comma-separated allowlist              |
| `FRONTEND_URL`           | Prod              | Payment return URL base                |
| `CORS_ORIGIN`            | Prod              | Must match frontend origin             |

Full list: `backend/.env.example`.

### Frontend (`frontend/.env.local`)

| Variable                               | Required | Description                                |
| -------------------------------------- | -------- | ------------------------------------------ |
| `NEXT_PUBLIC_API_URL`                  | Yes      | Gateway `:8787` or backend `:3001` locally |
| `NEXT_PUBLIC_APP_URL`                  | Yes      | `http://localhost:3000` locally            |
| `NEXT_PUBLIC_SUPABASE_URL`             | Optional | Supabase project URL                       |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Optional | Supabase publishable key                   |
| `NEXT_PUBLIC_MAPBOX_TOKEN`             | Optional | Trip map; placeholder if unset             |

OTP-only — no `NEXT_PUBLIC_GOOGLE_CLIENT_ID` required.

### Admin UI (local)

Set `ADMIN_EMAILS` in `backend/.env` to your login email, then visit:

- `/admin/ops` — booking/payment queues + fulfillments
- `/admin/listings` — curated inventory CRUD
- `/admin/pricing` — margin rules
- `/travel-visa/admin` — visa data admin

### Gateway (`gateway/.dev.vars`)

| Variable         | Description                           |
| ---------------- | ------------------------------------- |
| `JWT_SECRET`     | Same as backend                       |
| `BACKEND_ORIGIN` | `http://localhost:3001` for local dev |

Production `BACKEND_ORIGIN` is in `gateway/wrangler.toml` (Railway URL).

### API client

Use `useApi()` from `auth/context.tsx` (`apiFetch`, `adminFetch`). Token refresh
on `401` is wired in `AuthProvider`.

## Running the Project

```bash
# Terminal 1 — Backend (:3001)
npm run dev:backend

# Terminal 2 — Frontend (:3000)
npm run dev:frontend

# Terminal 3 — Gateway (:8787, optional)
npm run dev:gateway
```

With gateway, set `NEXT_PUBLIC_API_URL=http://127.0.0.1:8787`.

## Production Build

```bash
npm run build --workspace=frontend   # → frontend/out/
npm run build --workspace=backend    # → backend/dist/
npm run build --workspace=gateway    # wrangler dry-run
```

## Tests

```bash
npm test
npm run test --workspace=backend
npm run test --workspace=frontend
npm run test --workspace=gateway
```

Backend integration tests need PostgreSQL with migrated schema. Travel-visa
tests expect seeded data.

## Common Issues

### `ENOTFOUND db.*.supabase.co` (Windows)

Use `npm run migrate:up` (handles IPv6-first + SSL), or switch to Supabase
pooler URL.

### `SELF_SIGNED_CERT_IN_CHAIN`

`npm run migrate:up` sets TLS for Supabase. Do not disable TLS in production.

### PostgreSQL connection refused (local)

Ensure Postgres is running and `DATABASE_URL` matches.

### AI stream not responding

Check `DEEPSEEK_API_KEY` and `AI_PROVIDER=deepseek`.

### CORS errors

Set `CORS_ORIGIN=http://localhost:3000` in `backend/.env`.

### Gateway auth fails

`JWT_SECRET` in `gateway/.dev.vars` must match `backend/.env`.

### Wrangler deploy auth error

If `CLOUDFLARE_API_TOKEN` is R2-only, unset it and run `npx wrangler login`.

## Useful Commands

```bash
cd backend
npm run migrate:create -- --name add-new-feature
npm run migrate:down
npm run db:verify

npm run deploy:cloudflare      # gateway + Pages (from repo root)
npm run deploy:railway:env     # sync backend/.env → Railway
```
