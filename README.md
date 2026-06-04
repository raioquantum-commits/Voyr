# Tripora — AI Travel Platform

AI-powered travel planning platform with streaming chat, generative UI,
real-time booking flow, and conversation persistence. Plan trips through natural
conversation — the AI responds with rich visual components and connects directly
to the booking backend for package creation, quote generation, and payment
checkout.

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   Frontend   │────▶│  Gateway (CF)    │────▶│     Backend      │
│  Next.js 15  │     │  JWT + Routing   │     │  Express + TS    │
│  React 19    │     │  Cloudflare      │     │  17 Modules      │
│  Tailwind    │     │  Worker          │     │  PostgreSQL      │
└─────────────┘     └──────────────────┘     └──────────────────┘
                                                     │
                                              ┌──────┴──────┐
                                              │  PostgreSQL  │
                                              │  28+ tables  │
                                              │  11 migrations│
                                              └─────────────┘
```

### Stack

| Layer    | Technology                                                         |
| -------- | ------------------------------------------------------------------ |
| Frontend | Next.js 15, React 19, Tailwind CSS, react-markdown, Phosphor icons |
| Gateway  | Cloudflare Worker (JWT validation, request routing, metadata)      |
| Backend  | Node.js, Express, TypeScript, modular monolith                     |
| Database | PostgreSQL, node-pg-migrate (11 migrations, 28+ tables)            |
| AI       | OpenAI GPT-4o / Anthropic Claude (SSE streaming + tool calling)    |
| Payments | Stripe / Razorpay (webhook-driven, idempotent)                     |
| Email    | Resend                                                             |
| Storage  | Cloudflare R2                                                      |
| Queues   | Cloudflare Queues                                                  |

## Features

### AI Chat (Streaming + Tool Calling)

- **SSE streaming** — Token-by-token rendering via `POST /ai/stream`
- **Unified tool calling** — Single AI call produces text + structured data
- **9 generative UI tools** — Itinerary, budget, hotels, activities, comparison,
  package, quote, checkout, visa info
- **Server-side tool execution** — `create_package`, `generate_quote`,
  `start_checkout` hit real backend services
- **Markdown rendering** — Bold, lists, links, tables, code blocks via
  react-markdown
- **Dynamic suggestions** — Context-aware based on tool calls
- **Conversation persistence** — Stored in PostgreSQL, survives page reloads
- **Image upload + paste** — Multi-modal input for destination photos
- **Share links** — Generate public share tokens
- **Auto-scroll, stop generating, copy, regenerate** — Full message actions

### Booking Flow (Chat → Payment)

1. AI calls `create_package` → backend creates real package in DB
2. AI calls `generate_quote` → backend calculates pricing (base + 18% tax + 10%
   markup + ₹500 fee)
3. AI calls `start_checkout` → backend creates payment session with checkout URL
4. Webhook processes payment → auto-creates booking → admin confirmation →
   document generation

### Pages

- **Landing** — Hero, destinations, features, how-it-works, CTA with interactive
  trip creation form
- **Chat** — Streaming AI with generative UI, right panel
  (itinerary/details/map), booking status
- **Trips** — Dynamic list from conversations API with delete, loading/empty
  states
- **Bookings** — Dynamic table from conversations API
- **Saved** — Backend-persisted wishlist with filter tabs
- **Notifications** — Derived from conversation activity with mark-as-read
- **Travel Visa** — Standalone visa checker, destination detail pages, admin
  panel, comparison view
- **Login / Verify** — Email OTP authentication
- **Shared Trip** — Public read-only view at `/chat/shared?token=...`

### Backend Modules (17)

| Module           | Purpose                                                                    |
| ---------------- | -------------------------------------------------------------------------- |
| `auth`           | Email OTP login, JWT tokens, refresh flow                                  |
| `ai-gateway`     | Streaming AI, tool calling, content enrichment, recommendations            |
| `conversation`   | Chat persistence, share tokens, message history                            |
| `package`        | Draft trip packages (destination, nights, people)                          |
| `quote`          | Immutable priced snapshots with 48h expiry                                 |
| `payment`        | Stripe/Razorpay sessions, webhook processing, HMAC validation              |
| `booking`        | State machine (17 states), admin confirmation, supplier coordination       |
| `inventory`      | Suppliers, services, options, pricing, availability, policies              |
| `documents`      | Queue-based PDF generation, R2 upload                                      |
| `notifications`  | Email delivery via Resend with retry                                       |
| `admin-ops`      | Dashboard queries (pending bookings, failed payments, etc.)                |
| `travel-visa`    | Visa requirement checks — 9 passport types, 40 countries, 331 requirements |
| `aviation-stack` | Airport data lookup and aviation API integration                           |
| `geoapify`       | Geocoding and location services                                            |
| `makcorps`       | Hotel pricing data integration                                             |
| `tinyfish`       | Third-party travel API abstraction                                         |
| `saved-trips`    | Wishlist persistence for trips                                             |

### Infrastructure

- **State machine** — 17-state booking lifecycle with validated transitions
- **Idempotency** — Prevents duplicate operations on payments, bookings,
  documents
- **Audit logging** — All critical operations logged with actor, action, entity
- **Retry with backoff** — Exponential backoff for external API calls
- **Metrics + alerting** — Payment / booking / webhook event tracking

## Quick Start

### Prerequisites

- Node.js ≥ 20
- PostgreSQL 15+
- An OpenAI or Anthropic API key

### Setup

```bash
# 1. Clone and install dependencies
git clone https://github.com/AryanSaxenaa/Tripora-Travel-Ops.git
cd Tripora-Travel-Ops
npm install

# 2. Set up environment variables
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local

# 3. Edit backend/.env — set DATABASE_URL and at least one AI provider key

# 4. Create the database and run migrations
createdb tripora
cd backend && npm run migrate:up && cd ..

# 5. Start development servers
npm run dev:backend   # Terminal 1 — port 3001
npm run dev:frontend  # Terminal 2 — port 3000

# (Optional) Gateway on port 8787
npm run dev:gateway   # Terminal 3
```

Open [http://localhost:3000](http://localhost:3000).

### Run Tests

```bash
npm test                              # All workspaces
npm run test --workspace=backend      # 321 tests
npm run test --workspace=frontend     # 43 tests
npm run test --workspace=gateway      # 55 tests
```

**Note:** Travel-visa integration tests require a running PostgreSQL instance.

## Project Structure

```
tripora/
├── frontend/              # Next.js 15 App Router
│   └── src/app/
│       ├── page.tsx       # Landing page
│       ├── chat/          # AI chat with streaming + generative UI
│       ├── travel-visa/   # Visa checker (main, detail, compare, admin)
│       ├── trips/         # Dynamic trips list
│       ├── bookings/      # Dynamic bookings table
│       ├── saved/         # Wishlist persistence via backend API
│       ├── notifications/ # Activity notifications
│       ├── login/         # Email OTP login
│       ├── verify/        # OTP verification
│       └── auth/          # Auth context + ProtectedRoute
├── backend/               # Express + TypeScript API
│   └── src/
│       ├── index.ts       # Server setup, routes, middleware
│       ├── db/            # PostgreSQL pool + 11 migrations
│       ├── infra/         # Auth, idempotency, state machine, retry, metrics
│       └── modules/       # 17 domain modules
├── gateway/               # Cloudflare Worker
│   └── src/index.ts       # JWT validation, routing, metadata
└── infra/                 # Queue + R2 config
```

## Environment Variables

| Variable               | Required    | Description                                        |
| ---------------------- | ----------- | -------------------------------------------------- |
| `DATABASE_URL`         | Yes         | PostgreSQL connection string                       |
| `JWT_SECRET`           | Yes         | Auth token signing secret                          |
| `AI_PROVIDER`          | Yes         | `openai` or `anthropic`                            |
| `OPENAI_API_KEY`       | One of      | OpenAI API key                                     |
| `ANTHROPIC_API_KEY`    | One of      | Anthropic API key                                  |
| `PAYMENT_PROVIDER`     | Yes         | `stripe` or `razorpay`                             |
| `STRIPE_SECRET_KEY`    | Conditional | Stripe secret key                                  |
| `RESEND_API_KEY`       | Yes         | Email delivery key                                 |
| `R2_ACCOUNT_ID`        | Conditional | Cloudflare R2 account                              |
| `R2_ACCESS_KEY_ID`     | Conditional | R2 access key                                      |
| `R2_SECRET_ACCESS_KEY` | Conditional | R2 secret key                                      |
| `CORS_ORIGIN`          | No          | Frontend origin (default: `http://localhost:3000`) |
| `LOG_LEVEL`            | No          | `debug`, `info`, `warn`, `error` (default: `info`) |

See `backend/.env.example`, `frontend/.env.example`, and `gateway/.env.example`
for a complete reference.

## Deployment

- **Frontend:** Cloudflare Pages — `frontend/wrangler.toml`
- **Gateway:** Cloudflare Worker — `gateway/wrangler.toml`
- **Backend:** Containerized (Docker) — `backend/Dockerfile`
- **Database:** Managed PostgreSQL (RDS, Cloud SQL, etc.)

See [docs/deployment.md](./docs/deployment.md) for detailed instructions.

## Documentation

| Document                                       | Description                                      |
| ---------------------------------------------- | ------------------------------------------------ |
| [docs/architecture.md](./docs/architecture.md) | System architecture, data flow, design decisions |
| [docs/api.md](./docs/api.md)                   | Complete API reference (60+ endpoints)           |
| [docs/setup.md](./docs/setup.md)               | Development environment setup guide              |
| [docs/deployment.md](./docs/deployment.md)     | Production deployment instructions               |
| [CHANGELOG.md](./CHANGELOG.md)                 | Release history                                  |
| [ROADMAP.md](./ROADMAP.md)                     | Future roadmap and planned features              |

## License

**Proprietary — All Rights Reserved.**

No permission is granted to use, copy, modify, distribute, or create derivative
works. See [LICENSE](./LICENSE) for full terms.

© 2026 Aryan Saxena
