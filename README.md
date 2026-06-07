# Voyr — AI Travel Platform

Voyr is an AI-powered travel broker: customers plan trips in natural language,
select options from interactive cards, and complete checkout through Voyr. The
platform tracks cost, sell price, and margin on every line item — with separate
pricing for **consumer (B2C)** and **partner (B2B)** customers.

## What Voyr does

| Audience         | Experience                                    | Pricing                              |
| ---------------- | --------------------------------------------- | ------------------------------------ |
| **Consumers**    | Public site, `/chat`, email OTP login         | B2C margin rules (higher markup)     |
| **B2B partners** | `/partner` portal (admin-granted access only) | B2B margin rules (wholesale rates)   |
| **Admins**       | Listings, pricing, partners, ops, visa data   | Configure margins and partner access |

The AI assistant streams responses over SSE, renders hotels, activities,
flights, and tickets as cards, and can create packages, quotes, and checkout
sessions against the real backend.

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
       │  PostgreSQL │                          │  cache/OTP   │ │  (PDFs) │
       │  39 tables  │                          └──────────────┘ └─────────┘
       └─────────────┘
```

**Production URLs:**

| Component | URL                                                 |
| --------- | --------------------------------------------------- |
| Frontend  | https://voyr-frontend.pages.dev                     |
| Gateway   | https://voyr-travel-ops.aryansaxenaalig.workers.dev |
| Backend   | https://voyr-backend-production.up.railway.app      |

Locally, set `NEXT_PUBLIC_API_URL` to the gateway (`http://127.0.0.1:8787`) or
backend (`http://localhost:3001`).

### Stack

| Layer    | Technology                                                              |
| -------- | ----------------------------------------------------------------------- |
| Frontend | Next.js 15, React 19, Tailwind — static export → Cloudflare Pages       |
| Gateway  | Cloudflare Worker `voyr-travel-ops` (JWT validation, routing)           |
| Backend  | Node.js 20, Express, TypeScript — Railway (`docker/backend.Dockerfile`) |
| Database | Supabase PostgreSQL — **19 migrations**, **39 tables**                  |
| Cache    | Redis (required at backend startup)                                     |
| AI       | DeepSeek default; also OpenAI, Anthropic, OpenRouter                    |
| Supply   | Makcorps, Geoapify, Aviation Stack + admin curated listings             |
| Payments | Mock mode (`PAYMENT_MODE=mock`); Razorpay path for live later           |
| Email    | Resend                                                                  |
| Storage  | Cloudflare R2 (PDF documents)                                           |

## Features

### AI chat (broker-grade streaming)

- SSE streaming via `POST /ai/stream`
- Deterministic broker flow — live supply fetch and cards before LLM when
  possible
- Generative UI: itinerary, hotels, activities, flights, tickets, visa, checkout
- **Voyr Pick** — admin curated listings shown first in cards
- Server-side context from DB (profile, plan summary, rolling summary)
- Selections persisted in `conversations.plan_data` with cost/sell metadata
- Booking tools: `create_package`, `generate_quote`, `start_checkout`

### B2B partner portal

- Separate surface at `/partner` — same Voyr theme as the consumer site
- Admin creates partner orgs and **grants access by email** at `/admin/partners`
- Revoking access resets the user to B2C pricing on next login
- Partners use `/partner/chat` with B2B margin rules applied automatically
- Segment stored in `user_travel_profiles.customer_segment` (`b2c` | `b2b`)

### Broker economics

- **Curated listings** — admin CRUD with explicit cost/sell at `/admin/listings`
- **Margin rules** — per provider, destination, listing type, and segment
  (B2C/B2B) at `/admin/pricing`
- **Quote snapshots** — immutable line items with cost, sell, margin, segment
- **Fulfillment ledger** — `booking_fulfillments` after payment; ops at
  `/admin/ops`

### Booking flow

1. User selects options in chat → `plan_data`
2. `create_package` → DRAFT package
3. `generate_quote` → immutable priced quote (48h expiry)
4. `start_checkout` → mock payment URL
5. User pays at `/payment/mock` → booking auto-confirmed
6. Fulfillments created; documents and email follow

No manual admin confirm step for standard bookings.

## Routes

### Consumer

| Route                                             | Purpose              |
| ------------------------------------------------- | -------------------- |
| `/`                                               | Landing              |
| `/chat`                                           | AI planner + booking |
| `/trips`, `/bookings`, `/saved`, `/notifications` | Trip management      |
| `/travel-visa`, `/travel-visa/compare`            | Visa checker         |
| `/login`, `/verify`                               | Email OTP auth       |
| `/payment/mock`, `/payment/return`                | Mock checkout        |

### B2B partners (admin-granted access)

| Route                | Purpose                   |
| -------------------- | ------------------------- |
| `/partner`           | Partner landing + sign-in |
| `/partner/dashboard` | Partner home              |
| `/partner/chat`      | AI planner with B2B rates |
| `/partner/bookings`  | Booking pipeline          |

### Admin

| Route                | Purpose                                |
| -------------------- | -------------------------------------- |
| `/admin/ops`         | Ops queues + fulfillments              |
| `/admin/listings`    | Curated inventory CRUD                 |
| `/admin/pricing`     | B2C/B2B margin rules                   |
| `/admin/partners`    | B2B partner orgs + grant/revoke access |
| `/travel-visa/admin` | Visa data admin                        |

Admin access requires `ADMIN_EMAILS` or `ADMIN_USER_IDS` on the backend plus
`GET /admin/access`.

## Quick start

### Prerequisites

- Node.js ≥ 20
- PostgreSQL (local Docker or Supabase)
- Redis
- DeepSeek API key
- Travel API keys for live cards: Makcorps, Geoapify, Aviation Stack

### Setup

```bash
git clone https://github.com/raioquantum-commits/Voyr.git
cd Voyr
npm install

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
cp gateway/.env.example gateway/.dev.vars

# Edit backend/.env — see docs/setup.md for full list
# Windows + Supabase: set SUPABASE_POOLER_REGION and SUPABASE_POOLER_PREFIX

cd backend
npm run migrate:up
npx tsx src/db/run-seed.ts
cd ..

npm run dev:backend    # :3001
npm run dev:frontend   # :3000
```

Optional gateway: `npm run dev:gateway` (`:8787`), then
`NEXT_PUBLIC_API_URL=http://127.0.0.1:8787`.

Full guide: [docs/setup.md](./docs/setup.md).

### Tests

```bash
npm test
npm run test --workspace=backend
npm run test --workspace=frontend
npm run test --workspace=gateway
```

## Project structure

```
voyr/
├── frontend/          # Next.js → static export (out/) for Pages
├── backend/           # Express API, migrations, partner module
├── gateway/           # Cloudflare Worker
├── shared/            # Shared TypeScript types
├── scripts/           # deploy-cloudflare.ps1, railway-sync-env.ps1
├── docker/            # Railway Dockerfile
└── docs/              # Architecture, API, setup, deployment
```

## Deployment

| Component | Target            | Docs                                               |
| --------- | ----------------- | -------------------------------------------------- |
| Backend   | Railway           | [docs/railway-deploy.md](./docs/railway-deploy.md) |
| Gateway   | Cloudflare Worker | `cd gateway && npx wrangler deploy`                |
| Frontend  | Cloudflare Pages  | `npm run deploy:cloudflare`                        |
| Database  | Supabase          | `npm run db:migrate` from repo root                |

Full guide: [docs/deployment.md](./docs/deployment.md). Mock-payment checklist:
[docs/tier-c-deploy.md](./docs/tier-c-deploy.md).

## Documentation

| Document                                                               | Description                                       |
| ---------------------------------------------------------------------- | ------------------------------------------------- |
| [docs/setup.md](./docs/setup.md)                                       | Local dev, Supabase pooler, migrations, B2B setup |
| [docs/architecture.md](./docs/architecture.md)                         | System design, broker model, B2B segmentation     |
| [docs/api.md](./docs/api.md)                                           | REST API reference                                |
| [docs/deployment.md](./docs/deployment.md)                             | Production deployment                             |
| [docs/railway-deploy.md](./docs/railway-deploy.md)                     | Railway backend                                   |
| [docs/tier-c-deploy.md](./docs/tier-c-deploy.md)                       | Mock payment launch checklist                     |
| [docs/travel-visa/requirements.md](./docs/travel-visa/requirements.md) | Visa feature spec                                 |
| [docs/travel-visa/design.md](./docs/travel-visa/design.md)             | Visa technical design                             |
| [docs/agents/domain.md](./docs/agents/domain.md)                       | Domain vocabulary for contributors                |

## License

**Proprietary — All Rights Reserved.** See [LICENSE](./LICENSE).

© 2026 RAIO Quantum Technologies Pvt. Ltd.
