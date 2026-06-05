# Tripora — AI Travel Platform

AI-powered travel planning with streaming chat, generative UI, booking flow, and
conversation persistence. Plan trips in natural language — the assistant returns
rich components and can create packages, quotes, and checkout sessions against
the real backend.

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   Frontend   │────▶│  Gateway (CF)    │────▶│  Backend (Railway)│
│  Next.js 15  │     │  JWT + Routing   │     │  Express + TS     │
│  React 19    │     │  Cloudflare      │     │  Docker container │
│  Pages       │     │  Worker          │     │                   │
└─────────────┘     └──────────────────┘     └─────────┬─────────┘
                                                        │
              ┌─────────────────────────────────────────┼─────────────┐
              │                                         │             │
       ┌──────▼──────┐                          ┌───────▼──────┐ ┌────▼────┐
       │  Supabase   │                          │  Redis Cloud │ │  R2     │
       │  PostgreSQL │                          │  (cache/OTP) │ │  (PDFs) │
       │  33 tables  │                          └──────────────┘ └─────────┘
       └─────────────┘
```

**Production URLs (current):**

| Component | URL                                                    |
| --------- | ------------------------------------------------------ |
| Frontend  | https://tripora-frontend.pages.dev                     |
| Gateway   | https://tripora-travel-ops.aryansaxenaalig.workers.dev |
| Backend   | https://tripora-backend-production.up.railway.app      |

Locally, point the frontend at the gateway (`:8787`) or backend (`:3001`) via
`NEXT_PUBLIC_API_URL`.

### Stack

| Layer    | Technology                                                                          |
| -------- | ----------------------------------------------------------------------------------- |
| Frontend | Next.js 15, React 19, Tailwind CSS, static export → Cloudflare Pages                |
| Gateway  | Cloudflare Worker `tripora-travel-ops` (JWT, routing, metadata)                     |
| Backend  | Node.js 20, Express, TypeScript — **Railway** (`docker/backend.Dockerfile`)         |
| Database | **Supabase** PostgreSQL, node-pg-migrate (12 migrations, 33 tables)                 |
| Cache    | Redis (required at backend startup)                                                 |
| AI       | **DeepSeek** default (`AI_PROVIDER=deepseek`); also OpenAI / Anthropic / OpenRouter |
| Payments | **Mock mode** (`PAYMENT_MODE=mock`); Razorpay path for live later                   |
| Email    | Resend (`onboarding@resend.dev` test sender until domain verified)                  |
| Storage  | Cloudflare R2 (invoice / itinerary / voucher PDFs)                                  |
| Queues   | Optional — without `QUEUE_URL`, documents process inline after payment              |

## Features

### AI Chat (streaming + tool calling)

- **SSE streaming** — `POST /ai/stream` with token-by-token UI updates
- **Generative UI tools** — Itinerary, budget, hotels, activities, comparison,
  package, quote, checkout, visa info
- **Server-side booking tools** — `create_package`, `generate_quote`,
  `start_checkout` call real backend services
- **Conversation persistence** — PostgreSQL-backed history and share links
- **Trip map** — Optional Mapbox panel when `NEXT_PUBLIC_MAPBOX_TOKEN` is set
- **Auth** — Email OTP (Google OAuth not shipped in UI)

### Booking flow (chat → payment)

1. `create_package` → package in DB
2. `generate_quote` → priced snapshot (tax, markup, fees)
3. `start_checkout` → mock checkout URL + `payment_id` + `return_url` (from
   `FRONTEND_URL`)
4. User completes **mock payment** at `/payment/mock` →
   `POST /payment/mock/complete`
5. **`/payment/return`** polls `GET /payment/:id` → booking **auto-confirmed** →
   documents → email

No manual admin confirm/reject step.

### App routes

| Route                 | Purpose                                                 |
| --------------------- | ------------------------------------------------------- |
| `/`                   | Landing                                                 |
| `/chat`               | Streaming AI + generative UI + booking                  |
| `/trips`              | Saved conversations / trips list                        |
| `/bookings`           | Conversations in the booking pipeline                   |
| `/saved`              | Wishlist                                                |
| `/notifications`      | Activity derived from conversations                     |
| `/travel-visa`        | Visa checker, compare, destination detail               |
| `/travel-visa/admin`  | Visa data admin (requirements, docs, fees, corrections) |
| `/admin/ops`          | Ops queues (active bookings, failed payments, etc.)     |
| `/payment/mock`       | Mock Razorpay checkout                                  |
| `/payment/return`     | Post-checkout payment status                            |
| `/login`, `/verify`   | Email OTP auth                                          |
| `/chat/shared?token=` | Public read-only shared trip                            |

### Backend modules (17)

| Module           | Purpose                                                           |
| ---------------- | ----------------------------------------------------------------- |
| `auth`           | Email OTP, JWT + refresh (Google route exists but UI not shipped) |
| `ai-gateway`     | Streaming AI, tool calling, enrichment                            |
| `conversation`   | Chat persistence, share tokens                                    |
| `package`        | Draft trip packages                                               |
| `quote`          | Priced snapshots with expiry                                      |
| `payment`        | Mock + Razorpay webhook paths, idempotency                        |
| `booking`        | State machine, auto-confirm after payment                         |
| `inventory`      | Suppliers, services, options, availability                        |
| `documents`      | PDF generation, R2 upload (inline or queue)                       |
| `notifications`  | Email via Resend                                                  |
| `admin-ops`      | Dashboard queue APIs                                              |
| `travel-visa`    | Visa requirements (multi-passport, multi-country)                 |
| `aviation-stack` | Airport / aviation data                                           |
| `geoapify`       | Geocoding                                                         |
| `makcorps`       | Hotel pricing integration                                         |
| `tinyfish`       | Third-party travel API abstraction                                |
| `saved-trips`    | Wishlist API                                                      |

### Frontend API client

Authenticated requests use **`useApi()`** from `AuthProvider` (`apiFetch`,
`adminFetch` with token refresh). See `frontend/src/app/auth/context.tsx` and
`frontend/src/app/lib/api-url.ts`.

**Admin dashboards** enforce access server-side via `ADMIN_EMAILS` /
`ADMIN_USER_IDS` and `GET /admin/access` — not client-side secrets.

## Quick start

### Prerequisites

- Node.js ≥ 20
- PostgreSQL 15+ (local Docker) **or** Supabase project
- Redis (`REDIS_URL` — backend exits without it)
- DeepSeek API key (default AI provider)

### Setup

```bash
git clone https://github.com/AryanSaxenaa/Tripora-Travel-Ops.git
cd Tripora-Travel-Ops
npm install

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
cp gateway/.env.example gateway/.dev.vars   # JWT must match backend

# Edit backend/.env — minimum:
#   DATABASE_URL=...
#   JWT_SECRET=...
#   REDIS_URL=...
#   DEEPSEEK_API_KEY=...

# Local Postgres (optional):
createdb tripora
cd backend && npm run migrate:up && npx tsx src/db/run-seed.ts && cd ..

npm run dev:backend    # :3001
npm run dev:frontend   # :3000
```

Optional: `npm run dev:gateway` (`:8787`), then set
`NEXT_PUBLIC_API_URL=http://127.0.0.1:8787` in `frontend/.env.local`.

Full setup: [docs/setup.md](./docs/setup.md).

### Tests

```bash
npm test
npm run test --workspace=backend
npm run test --workspace=frontend
npm run test --workspace=gateway
```

## Project structure

```
Tripora-Travel-Ops/
├── frontend/              # Next.js → static export (out/) for Pages
├── backend/                 # Express API + scripts/migrate-up.mjs
├── gateway/                 # Cloudflare Worker (tripora-travel-ops)
├── docker/backend.Dockerfile # Railway / monorepo Docker build
├── railway.toml             # Railway service config
├── shared/                  # Shared types
├── scripts/                 # deploy-cloudflare.ps1, railway-sync-env.ps1
└── infra/                   # R2 + queue reference configs
```

## Environment variables

See `backend/.env.example`, `frontend/.env.example`, `gateway/.env.example`, and
root `.env.example`.

| Area     | Key vars                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Backend  | `DATABASE_URL`, `JWT_SECRET`, `REDIS_URL`, `DEEPSEEK_API_KEY`, `ADMIN_EMAILS`, `FRONTEND_URL`, `CORS_ORIGIN`, `PAYMENT_MODE=mock`, R2 vars |
| Frontend | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL`, Supabase publishable keys                                                                    |
| Gateway  | `JWT_SECRET`, `BACKEND_ORIGIN` in `.dev.vars` (local) or `wrangler.toml` (prod Railway URL)                                                |

## Deployment

| Component | Target            | Docs                                               |
| --------- | ----------------- | -------------------------------------------------- |
| Backend   | **Railway**       | [docs/railway-deploy.md](./docs/railway-deploy.md) |
| Gateway   | Cloudflare Worker | `cd gateway && npx wrangler deploy`                |
| Frontend  | Cloudflare Pages  | `npm run deploy:cloudflare` or CI                  |
| Database  | Supabase          | `npm run db:migrate` from repo root                |

Checklist (mock payments): [docs/tier-c-deploy.md](./docs/tier-c-deploy.md).

## Documentation

| Document                                           | Description                              |
| -------------------------------------------------- | ---------------------------------------- |
| [docs/setup.md](./docs/setup.md)                   | Local dev, Supabase, migrations, seeding |
| [docs/api.md](./docs/api.md)                       | HTTP API reference                       |
| [docs/architecture.md](./docs/architecture.md)     | System design and data flow              |
| [docs/deployment.md](./docs/deployment.md)         | Production deployment                    |
| [docs/railway-deploy.md](./docs/railway-deploy.md) | Railway backend                          |
| [docs/tier-c-deploy.md](./docs/tier-c-deploy.md)   | Tier C checklist (mock payments)         |
| [docs/handoff.md](./docs/handoff.md)               | Current deploy status                    |
| [docs/agents/domain.md](./docs/agents/domain.md)   | Domain language for AI agents            |

## License

**Proprietary — All Rights Reserved.** See [LICENSE](./LICENSE).

© 2026 Aryan Saxena
