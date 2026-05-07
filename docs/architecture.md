# Architecture

## Overview

Tripora is a three-tier monorepo: a Next.js frontend, a Cloudflare Worker gateway, and an Express backend. The backend follows a **modular monolith** pattern — domain logic is organized into independent modules rather than microservices, all sharing a single PostgreSQL database.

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
                              │  │ conversation  │ │
                              │  │ package       │ │
                              │  │ quote         │ │
                              │  │ payment       │ │
                              │  │ booking       │ │
                              │  │ inventory     │ │
                              │  │ documents     │ │
                              │  │ notifications │ │
                              │  │ admin-ops     │ │
                              │  │ travel-visa   │ │
                              │  │ visa (legacy) │ │
                              │  └───────────────┘ │
                              └─────────┬─────────┘
                                        │
                              ┌─────────▼─────────┐
                              │    PostgreSQL      │
                              │    28+ tables      │
                              │    9 migrations    │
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
    │                   AI Provider (OpenAI/Anthropic)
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
AI calls start_checkout  ──▶  Payment session created → checkout URL returned
          │
          ▼
User completes payment  ──▶  Webhook received /webhook/payment
          │                   │
          │                   ▼
          │              Booking created (PENDING)
          │                   │
          │                   ▼
          │              Admin confirms (CONFIRMED)
          │                   │
          │                   ├── Supplier coordination
          │                   └── Document generation (PDF → R2)
          │                   └── Email notification (Resend)
          ▼
Booking status: ACTIVE
```

### Conversation Persistence

```
Every user message + AI response is saved to the conversations table.
Conversations survive page reloads and can be shared via tokens.

Frontend:
  useStreamChat hook manages SSE connection and message state.
  On reload, loads messages from GET /conversations/:id/messages.

Backend:
  conversation module stores all messages with roles + tool_calls.
  Share tokens generate random IDs for public read-only access.
```

## Key Design Decisions

### 1. Modular Monolith over Microservices
- Single deployment unit (Docker container) simplifies operations
- Shared database with foreign keys maintains data integrity
- Module boundaries enforced at the code level via route/service separation
- Easy to extract into microservices later if needed

### 2. Gateway Pattern (Cloudflare Worker)
- JWT validation at the edge — unauthenticated requests never reach the backend
- Public endpoints (/auth/login, /auth/verify, /webhook/*) bypass auth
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
- Each tool call produces structured data that the frontend renders as a React component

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
│       ├── saved/            # Wishlist page
│       ├── notifications/    # Notification center
│       ├── login/            # Email OTP login page
│       ├── verify/           # OTP verification page
│       ├── auth/             # Auth context + ProtectedRoute wrapper
│       └── components/       # Shared components (AppShell, VisaStatusBadge, etc.)
│
├── backend/                  # Express + TypeScript API
│   └── src/
│       ├── index.ts          # Express setup: middleware, routes, error handler, shutdown
│       ├── db/               # PostgreSQL pool, query helpers, migrations, seeds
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
│       └── modules/          # Domain modules (12 total)
│           ├── auth/         # OTP login, JWT tokens
│           ├── ai-gateway/   # AI streaming + tool calling
│           ├── conversation/ # Chat persistence
│           ├── package/      # Trip package CRUD
│           ├── quote/        # Immutable pricing
│           ├── payment/      # Stripe/Razorpay
│           ├── booking/      # State machine
│           ├── inventory/    # Suppliers/services/options
│           ├── documents/    # PDF generation + R2
│           ├── notifications/# Email delivery
│           ├── admin-ops/    # Admin dashboard queries
│           ├── travel-visa/  # Visa requirement checker
│           └── visa/         # Legacy visa module
│
├── gateway/                  # Cloudflare Worker
│   └── src/index.ts          # JWT validation, routing, metadata
│
└── infra/                    # Cloudflare infrastructure configs
    ├── queues-config.toml    # Queue definitions (document gen, notifications)
    └── r2-config.toml        # R2 bucket config
```

## Module Pattern

Each backend module follows a consistent structure:

```
module-name/
├── index.ts             # Re-exports public API (routes, types)
├── module-name.routes.ts    # Express route handlers
└── module-name.service.ts   # Business logic + DB queries
```

- Routes define HTTP methods and middleware
- Services contain all business logic and database calls
- The `index.ts` barrel file exports routes for mounting in `src/index.ts`

## Database Migrations

Migrations are managed with `node-pg-migrate` (NOT raw SQL files):

```
backend/src/db/migrations/
├── 001_initial-schema.ts          # 18 core tables
├── 002_otp-codes.ts               # OTP storage
├── 003_inventory-constraints.ts   # Fix inventory relationships
├── 004_packages-trip-details.ts   # Package enhancements
├── 005_fix-quote-immutability-trigger.ts  # Quote write-once
├── 006_fix-booking-default-status.ts      # Booking defaults
├── 007_conversations.ts           # Chat persistence
├── 008_travel_visa_requirements.ts        # Visa data (4 tables)
└── 009_visa_corrections.ts        # User-submitted corrections
```

## Security Architecture

1. **Authentication:** Email OTP → JWT access/refresh tokens
2. **Gateway:** Validates JWT at the edge before requests reach backend
3. **Backend Auth:** Global `requireAuth` middleware checks `x-user-id` header
4. **Admin Auth:** `requireAdmin` middleware checks `x-admin-id` header on admin routes
5. **Public endpoints:** `/health`, `/metrics`, `/auth/login`, `/auth/verify`, `/webhook/*`
6. **Webhook security:** HMAC signature validation on payment webhooks
7. **Idempotency:** Prevents duplicate processing of payment/bookings
