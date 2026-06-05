# Architecture

## Overview

Tripora is a three-tier monorepo: a Next.js frontend, a Cloudflare Worker
gateway, and an Express backend. The backend follows a **modular monolith**
pattern — domain logic is organized into independent modules rather than
microservices, all sharing a single PostgreSQL database.

## System Architecture

```
                         ┌─────────────────────────────────────┐
                         │          Browser (User)              │
                         └──────────────┬──────────────────────┘
                                        │
                              ┌─────────▼─────────┐
                              │  Next.js 15 App    │
                              │  (Cloudflare Pages)│
                              │                    │
                              │  /api/* rewrites   │
                              │  → gateway or      │
                              │    direct backend   │
                              └─────────┬─────────┘
                                        │
                              ┌─────────▼─────────┐
                              │  Gateway Worker    │
                              │  (Cloudflare)      │
                              │                    │
                              │  • JWT validation  │
                              │  • Request routing │
                              │  • Metadata headers│
                              │  • Public endpoint │
                              │    passthrough     │
                              └─────────┬─────────┘
                                        │
                              ┌─────────▼─────────┐
                              │  Express Backend   │
                              │  (Node.js/TS)      │
                              │                    │
                              │  Global middleware: │
                              │  requireAuth       │
                              │  (x-user-id check) │
                              │                    │
                              │  ┌─── Modules ───┐ │
                              │  │ auth          │ │
                              │  │ ai-gateway    │ │
                              │  │ aviation-stack│ │
                              │  │ booking       │ │
                              │  │ conversation  │ │
                              │  │ documents     │ │
                              │  │ geoapify      │ │
                              │  │ inventory     │ │
                              │  │ makcorps      │ │
                              │  │ notifications │ │
                              │  │ package       │ │
                              │  │ payment       │ │
                              │  │ quote         │ │
                              │  │ tinyfish      │ │
                              │  │ travel-visa   │ │
                              │  │ admin-ops     │ │
                              │  │ saved-trips   │ │
                              │  └───────────────┘ │
                              └─────────┬─────────┘
                                        │
                              ┌─────────▼─────────┐
                              │    PostgreSQL      │
                              │    33 tables       │
                              │    12 migrations   │
                              └───────────────────┘
```

## Data Flow

### AI Chat Flow

```
User Message
    │
    ▼
Frontend POST /ai/stream  ───▶  Backend /ai/stream
    │                              │
    │                              ▼
    │                   AI Provider (DeepSeek default; OpenAI / Anthropic / OpenRouter)
    │                              │
    │                              ├── text_delta events ──▶ SSE stream ──▶ React Markdown
    │                              │
    │                              └── tool_calls:
    │                                  ├── create_package  ──▶ /package POST ──▶ DB
    │                                  ├── generate_quote  ──▶ /quote/generate ──▶ DB
    │                                  ├── start_checkout  ──▶ /payment/session ──▶ DB
    │                                  ├── show_visa_info  ──▶ travel-visa check
    │                                  └── (itinerary, budget, hotels, etc.)
    │                                                │
    ▼                                                ▼
ToolCallRenderer ──▶ Generative UI Cards (ItineraryCard, BudgetCard, etc.)
```

### Booking Flow

```
AI calls create_package  ──▶  Package created (DRAFT)
          │
          ▼
AI calls generate_quote  ──▶  Immutable quote with pricing (ACTIVE, 48h expiry)
          │
          ▼
AI calls start_checkout  ──▶  Payment session: checkout_url + payment_id + return_url
          │
          ▼
User completes mock checkout  ──▶  /payment/mock → POST /payment/mock/complete
          │
          ▼
/payment/return polls GET /payment/:id  ──▶  status paid
          │
          ▼
Booking auto-confirmed (BOOKING_CONFIRMED)
          │
          ├── Document generation (inline if no QUEUE_URL, else queue consumer)
          │       └── PDF upload → R2 → public r2.dev URL
          └── Email notification (Resend)
          ▼
Booking progresses through document states → CUSTOMER_NOTIFIED (happy path)
```

### Conversation Persistence

```
Every user message + AI response is saved to the conversations table.
Conversations survive page reloads and can be shared via tokens.

Frontend:
  `useStreamChat` orchestrates `useConversations`, `useStreamSSE`, and `useBooking`.
  API calls use `useApi()` → `apiFetch` / `adminFetch` from `AuthProvider` (401 refresh).
  `chat/page.tsx` loads conversations from `?id=` via `GET /conversations/:id/messages`.
  Booking tool UIs use `ToolCallRenderer` factories (e.g. `start_checkout` injects `conversation_id`).

Backend:
  `conversation` stores messages and updates `status` on booking tools (`package_created`,
  `quote_ready`, `checkout_ready`) from `ai-gateway` `executeBookingTool`.
  Share tokens enable public read-only access at `/chat/shared?token=`.
```

## Key Design Decisions

### 1. Modular Monolith over Microservices

- Single deployment unit (Docker container) simplifies operations
- Shared database with foreign keys maintains data integrity
- Module boundaries enforced at the code level via route/service separation
- Easy to extract into microservices later if needed

### 2. Gateway Pattern (Cloudflare Worker)

- JWT validation at the edge — unauthenticated requests never reach the backend
- Public endpoints (/auth/login, /auth/verify, /webhook/\*) bypass auth
- Request metadata (x-request-id, x-timestamp) attached for tracing
- Can route to different backends or implement A/B testing

### 3. State Machine for Bookings

- 17 discrete states (DRAFT → PENDING → CONFIRMED → ACTIVE → ...)
- Validated transitions prevent illegal state changes
- Idempotency keys prevent duplicate operations
- Property-based tests verify state machine invariants

### 4. Immutable Quotes

- Quotes are write-once: a database trigger prevents updates
- Quotes expire after 48 hours (checked on read)
- Fresh pricing must regenerate a new quote

### 5. SSE + Tool Calling for AI

- Server-Sent Events stream tokens to the frontend in real-time
- Tool calls are executed server-side (not delegated to the client)
- Each tool call produces structured data that the frontend renders as a React
  component

### 6. Idempotency Layer

- Prevents double charges, duplicate bookings, and duplicate document generation
- Idempotency keys stored in a dedicated table with expiry
- Property-based tests ensure correctness under concurrent access

## Folder Structure Explained

```
tripora/
├── frontend/                 # Next.js 15 App Router — user-facing UI
│   └── src/app/
│       ├── page.tsx          # Landing page
│       ├── layout.tsx        # Root layout + font loading + AuthProvider
│       ├── chat/             # AI chat page + generative UI components
│       ├── travel-visa/      # Visa checker pages (main, detail, admin, compare)
│       ├── trips/            # Trip list page
│       ├── bookings/         # Booking list page
│       ├── saved/            # Wishlist persistence via backend API
│       ├── notifications/    # Notification center
│       ├── login/            # Email OTP login page
│       ├── verify/           # OTP verification page
│       ├── auth/             # AuthProvider (apiFetch, adminFetch), ProtectedRoute
│       ├── admin/ops/        # Admin operations dashboard
│       ├── payment/return/   # Post-checkout status polling
│       ├── hooks/            # useAdminList, etc.
│       └── lib/              # api-url, payment-pending, format-time, conversation-status
│
├── backend/                  # Express + TypeScript API
│   └── src/
│       ├── index.ts          # Express setup: middleware, routes, error handler, shutdown
│       ├── db/               # PostgreSQL pool, migrations (12), seeds, verify-db
│       ├── infra/            # Cross-cutting concerns
│       │   ├── auth.middleware.ts     # requireAuth + requireAdmin
│       │   ├── idempotency.service.ts # Deduplication with property tests
│       │   ├── state-machine.engine.ts # 17-state booking lifecycle
│       │   ├── retry.ts               # Exponential backoff
│       │   ├── audit.service.ts       # Actor/action/entity logging
│       │   ├── metrics.service.ts     # Prometheus-style counters/histograms
│       │   ├── alerting.service.ts    # Slack webhook alerts
│       │   ├── error-handler.ts       # AppError hierarchy
│       │   ├── logger.ts              # Structured JSON logger
│       │   ├── request-context.middleware.ts # AsyncLocalStorage
│       │   └── validation.ts          # Request validation helpers
│       └── modules/          # Domain modules (17 total)
│           ├── admin-ops/    # Admin dashboard queries
│           ├── ai-gateway/   # AI streaming + tool calling
│           ├── auth/         # OTP login, JWT tokens
│           ├── aviation-stack/# Airport data lookup
│           ├── booking/      # State machine
│           ├── conversation/ # Chat persistence
│           ├── documents/    # PDF generation + R2
│           ├── geoapify/     # Geocoding services
│           ├── inventory/    # Suppliers/services/options
│           ├── makcorps/     # Hotel pricing data
│           ├── notifications/# Email delivery
│           ├── package/      # Trip package CRUD
│           ├── payment/      # Mock + Razorpay webhook paths
│           ├── quote/        # Immutable pricing
│           ├── saved-trips/  # Wishlist persistence
│           ├── tinyfish/     # Third-party API abstraction
│           └── travel-visa/  # Visa requirement checker
│
├── gateway/                  # Cloudflare Worker
│   └── src/index.ts          # JWT validation, routing, metadata
│
└── infra/                    # Cloudflare infrastructure configs
    ├── queues-config.toml    # Queue definitions (document gen, notifications)
    └── r2-config.toml        # R2 bucket config
```

## Module Pattern

Each backend module follows a consistent structure using **Dependency
Injection**:

```
module-name/
├── index.ts                 # Re-exports public API (routes, types), wires up dependencies
├── module-name.routes.ts    # Express route handlers, accepts injected service/callbacks
└── module-name.service.ts   # Business logic + DB queries, exports a factory function
```

- Services are created via factory functions (e.g.,
  `createBookingService({ callbacks })`), accepting external module dependencies
  via injected callbacks.
- Routes define HTTP methods and middleware, and receive the instantiated
  service.
- The `index.ts` barrel file constructs the module by wiring it up and passing
  necessary cross-module callbacks (e.g., payment webhook handlers triggering
  booking logic, booking confirm triggering document generation). This decoupled
  approach completely avoids circular dependencies.

## Security Architecture

1. **Authentication:** Email OTP → JWT access/refresh tokens (Google route
   optional, UI not shipped)
2. **Gateway:** Validates JWT at the edge; forwards `x-user-id` and
   `x-user-email`
3. **Backend Auth:** Global `requireAuth` middleware checks `x-user-id`
4. **Admin Auth:** `requireAdmin` checks `ADMIN_EMAILS` / `ADMIN_USER_IDS` from
   JWT-derived headers; `GET /admin/access` for UI gating
5. **Public endpoints:** `/health`, `/metrics`, `/auth/login`, `/auth/verify`,
   `/auth/refresh`, `/webhook/*` (gateway public list)
6. **Webhook security:** HMAC on payment webhooks (live Razorpay) or mock
   webhook secret
7. **Idempotency:** Prevents duplicate payments, bookings, and document jobs
