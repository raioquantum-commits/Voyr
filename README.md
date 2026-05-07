# Tripora — AI Travel Platform

AI-powered travel planning platform with streaming chat, generative UI, real-time booking flow, and conversation persistence.

Plan trips through natural conversation. The AI responds with rich visual components — itineraries, budget breakdowns, hotel comparisons, activity selectors — and connects directly to the booking backend for package creation, quote generation, and payment checkout.

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   Frontend   │────▶│  Gateway (CF)    │────▶│     Backend      │
│  Next.js 15  │     │  JWT + Routing   │     │  Express + TS    │
│  React 19    │     │  Cloudflare      │     │  11 Modules      │
│  Tailwind    │     │  Worker          │     │  PostgreSQL      │
└─────────────┘     └──────────────────┘     └──────────────────┘
                                                     │
                                              ┌──────┴──────┐
                                              │  PostgreSQL  │
                                              │  24 tables   │
                                              │  8 migrations│
                                              └─────────────┘
```

### Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, React 19, Tailwind CSS, react-markdown |
| Gateway | Cloudflare Worker (JWT validation, routing, metadata) |
| Backend | Node.js, Express, TypeScript, modular monolith |
| Database | PostgreSQL, node-pg-migrate (8 migrations, 28 tables) |
| AI | OpenAI GPT-4o / Anthropic Claude (streaming + tool calling) |
| Payments | Stripe / Razorpay (webhook-driven) |
| Email | Resend |
| Storage | Cloudflare R2 |
| Queues | Cloudflare Queues |

## Features

### AI Chat (Streaming + Tool Calling)
- **SSE streaming** — Token-by-token rendering via `POST /ai/stream`
- **Unified tool calling** — Single AI call produces text + structured data
- **9 generative UI tools** — Itinerary, budget, hotels, activities, comparison, package, quote, checkout, visa info
- **Server-side tool execution** — `create_package`, `generate_quote`, `start_checkout` hit real backend services
- **Markdown rendering** — Bold, lists, links, tables, code blocks via react-markdown
- **Dynamic suggestions** — Context-aware based on what tools the AI called
- **Conversation persistence** — Stored in PostgreSQL, survives page reloads
- **Image upload + paste** — Multi-modal input for destination photos
- **Share links** — Generate public share tokens for collaborative planning
- **Auto-scroll, stop generating, copy, regenerate** — Full message actions

### Booking Flow (Chat → Payment)
1. AI calls `create_package` → backend creates real package in DB
2. AI calls `generate_quote` → backend calculates pricing (base + 18% tax + 10% markup + ₹500 fee)
3. AI calls `start_checkout` → backend creates payment session with checkout URL
4. Webhook processes payment → auto-creates booking → admin confirmation → document generation

### Pages
- **Landing** — Hero, destinations, features, how-it-works, CTA with entrance animations
- **Chat** — Streaming AI with generative UI, right panel (itinerary/details/map), booking status
- **Trips** — Dynamic list from conversations API with delete, loading/empty states
- **Bookings** — Dynamic table from conversations API
- **Saved** — localStorage-persisted wishlist with filter tabs
- **Notifications** — Derived from conversation activity with mark-as-read
- **Travel Visa** — Standalone visa checker at `/travel-visa`, destination detail pages, integrated with landing/trips/chat via "Check Visa" links
- **Login/Verify** — Email OTP authentication
- **Shared Trip** — Public read-only view at `/chat/shared/[token]`

### Backend Modules (11)
| Module | Purpose |
|--------|---------|
| `auth` | Email OTP login, JWT tokens, refresh flow |
| `ai-gateway` | Streaming AI, tool calling, content enrichment, recommendations |
| `conversation` | Chat persistence, share tokens, message history |
| `package` | Draft trip packages (destination, nights, people) |
| `quote` | Immutable priced snapshots with 48h expiry |
| `payment` | Stripe/Razorpay sessions, webhook processing, HMAC validation |
| `booking` | State machine, admin confirmation, supplier coordination |
| `inventory` | Suppliers, services, options, pricing, availability, policies |
| `documents` | Queue-based PDF generation, R2 upload |
| `notifications` | Email delivery via Resend with retry |
| `admin-ops` | Dashboard queries (pending bookings, failed payments, etc.) |
| `travel-visa` | Visa requirement checks, documents, fees — 9 passport types, 40 countries, 331 requirements, integrated with AI chat |

### Infrastructure
- **State machine** — 10-state booking lifecycle with validated transitions
- **Idempotency** — Prevents duplicate operations on payments, bookings, documents
- **Audit logging** — All critical operations logged with actor, action, entity
- **Retry with backoff** — Exponential backoff for external API calls
- **Metrics + alerting** — Payment/booking/webhook event tracking

## Quick Start

### Prerequisites
- Node.js ≥ 20
- PostgreSQL 15+
- An OpenAI or Anthropic API key

### 1. Clone and install

```bash
git clone https://github.com/AryanSaxenaa/Tripora-Travel-Ops.git
cd Tripora-Travel-Ops
npm install
```

### 2. Set up environment variables

```bash
# Root
cp .env.example .env

# Backend
cp backend/.env.example backend/.env
# Edit backend/.env — set DATABASE_URL and OPENAI_API_KEY at minimum

# Frontend
cp frontend/.env.example frontend/.env.local
```

### 3. Set up the database

```bash
# Create the database
createdb tripora

# Run migrations
cd backend
npm run migrate:up
```

### 4. Start development servers

```bash
# Terminal 1 — Backend (port 3001)
npm run dev:backend

# Terminal 2 — Frontend (port 3000)
npm run dev:frontend

# Terminal 3 — Gateway (port 8787, optional)
npm run dev:gateway
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Run tests

```bash
# All workspaces
npm test

# Individual
npm run test --workspace=backend    # 258 tests
npm run test --workspace=frontend   # 43 tests
npm run test --workspace=gateway    # 55 tests
```

## Project Structure

```
tripora/
├── frontend/                 # Next.js 15 app
│   └── src/app/
│       ├── page.tsx          # Landing page
│       ├── chat/             # AI chat with streaming
│       │   ├── page.tsx      # Main chat interface
│       │   ├── useStreamChat.ts  # SSE streaming hook
│       │   ├── components/   # 11 generative UI components
│       │   └── shared/       # Public shared conversation page
│       ├── trips/            # Dynamic trips list
│       ├── bookings/         # Dynamic bookings table
│       ├── saved/            # Wishlist with localStorage
│       ├── notifications/    # Activity notifications
│       ├── login/            # Email OTP login
│       ├── verify/           # OTP verification
│       ├── auth/             # Auth context + ProtectedRoute
│       └── components/       # AppShell sidebar
├── backend/                  # Express API
│   └── src/
│       ├── index.ts          # Server setup, routes, middleware
│       ├── db/               # PostgreSQL pool + 8 migrations
│       ├── infra/            # Idempotency, state machine, retry, metrics, auth
│       └── modules/          # 11 domain modules + travel-visa
├── gateway/                  # Cloudflare Worker
│   └── src/index.ts          # JWT validation, routing, metadata
└── infra/                    # Queue + R2 config
```

## API Endpoints

### AI (Streaming)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/ai/stream` | SSE streaming with tool calling |
| POST | `/ai/enrich` | Destination content enrichment |
| POST | `/ai/recommend` | Personalized recommendations |

### Conversations
| Method | Path | Description |
|--------|------|-------------|
| POST | `/conversations` | Create conversation |
| GET | `/conversations` | List user's conversations |
| GET | `/conversations/:id/messages` | Load message history |
| POST | `/conversations/:id/messages` | Append message |
| POST | `/conversations/:id/share` | Generate share token |
| GET | `/conversations/shared/:token` | Public shared access |

### Booking Flow
| Method | Path | Description |
|--------|------|-------------|
| POST | `/package` | Create draft package |
| POST | `/quote/generate` | Generate immutable quote |
| POST | `/payment/session` | Create payment session |
| POST | `/webhook/payment` | Process payment webhook |
| GET | `/booking/:id` | Get booking |

### Travel Visa
| Method | Path | Description |
|--------|------|-------------|
| GET | `/travel-visa/countries` | List all 40 countries |
| GET | `/travel-visa/countries/popular` | Popular destinations |
| GET | `/travel-visa/countries/:code` | Country details by ISO code |
| POST | `/travel-visa/check` | Visa requirement check (passport + destination) |
| POST | `/travel-visa/check-multiple` | Multi-destination visa check |
| GET | `/travel-visa/destinations/:code/documents` | Document requirements |
| GET | `/travel-visa/destinations/:code/fees` | Visa fee information |
| GET | `/travel-visa/destinations/:code` | Full destination details (country + docs + fees) |

**Coverage:** 9 passport countries (IN, US, GB, AE, AU, CA, JP, CN, RU), 40 destinations, 331 visa requirements, 216 document records, 40 fee records

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/login` | Send OTP |
| POST | `/auth/verify` | Verify OTP, get tokens |
| POST | `/auth/refresh` | Refresh access token |

## Environment Variables

See `.env.example` (root), `backend/.env.example`, and `frontend/.env.example` for all variables.

**Minimum for local development:**
- `DATABASE_URL` — PostgreSQL connection string
- `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` — For AI chat
- `JWT_SECRET` — For authentication

## Test Results

| Workspace | Files | Tests | Status |
|-----------|-------|-------|--------|
| Backend | 19 | 260 | ✅ All passing |
| Frontend | 4 | 43 | ✅ All passing |
| Gateway | 2 | 55 | ✅ All passing |
| **Total** | **24** | **356** | ✅ |

## License

**Proprietary — All Rights Reserved.**

No permission is granted to use, copy, modify, distribute, or create derivative works from this software. See [LICENSE](./LICENSE) for full terms.

© 2026 Aryan Saxena
