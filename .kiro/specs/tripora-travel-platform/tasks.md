# Implementation Plan: Tripora AI Travel Platform

## Overview

This plan implements the Tripora AI Travel Platform as a full-stack system: Next.js frontend on Cloudflare Pages, Cloudflare Worker API gateway, Node.js modular monolith backend, and managed PostgreSQL. Tasks are ordered by dependency — infrastructure and database first, then backend domain modules, then frontend, then integration and deployment. Each task builds incrementally on previous work so there is no orphaned code.

## Tasks

- [x] 1. Project scaffolding and monorepo setup
  - [x] 1.1 Initialize monorepo with workspaces for `frontend` (Next.js + Tailwind CSS), `backend` (Node.js + TypeScript), and `gateway` (Cloudflare Worker)
    - Create root `package.json` with workspaces configuration
    - Initialize `frontend/` with Next.js, Tailwind CSS (violet/slate theme), and TypeScript
    - Initialize `backend/` with Node.js, TypeScript, Express (or Fastify), and module directory structure for all 10 domain modules: `auth`, `inventory`, `package`, `quote`, `payment`, `booking`, `documents`, `notifications`, `admin-ops`, `ai-gateway`
    - Initialize `gateway/` with Cloudflare Worker (Wrangler) and TypeScript
    - Add shared `tsconfig` base and ESLint configuration
    - _Requirements: 20.1, 20.2, 20.3_

  - [x] 1.2 Set up testing frameworks
    - Configure Vitest for backend unit and integration tests
    - Configure fast-check for property-based tests in the backend
    - Configure Vitest + React Testing Library for frontend tests
    - _Requirements: 6.6, 5.7, 13.5_

- [x] 2. Database schema and migrations
  - [x] 2.1 Set up database migration tooling and create initial migration with all 22 tables
    - Install and configure a migration tool (e.g., `node-pg-migrate` or `drizzle-kit`)
    - Create the migration file containing all 22 tables from the design document: `users`, `suppliers`, `locations`, `services`, `service_options`, `service_prices`, `service_availability`, `service_policies`, `packages`, `package_items`, `quotes`, `quote_items`, `quote_events`, `payments`, `payment_events`, `bookings`, `booking_items`, `booking_events`, `documents`, `document_jobs`, `idempotency_keys`, `audit_logs`
    - All tables use UUID primary keys (`gen_random_uuid()`), UTC timestamps (`TIMESTAMP WITH TIME ZONE`), and enforce foreign key constraints as defined in the design
    - Add a database trigger on the `quotes` table to prevent UPDATE operations (defense-in-depth for immutability)
    - _Requirements: 16.1, 16.2, 16.3, 16.4_

  - [x] 2.2 Create database connection pool and query helper module
    - Implement a connection pool using `pg` (node-postgres) with environment-based configuration
    - Create a typed query helper that wraps parameterized queries
    - Export the pool and helper from a shared `db` module used by all backend modules
    - _Requirements: 16.1, 20.4_

- [x] 3. Core infrastructure services
  - [x] 3.1 Implement the Idempotency Service
    - Create `backend/src/infra/idempotency.service.ts` implementing the `IdempotencyService` interface from the design: `check(key)`, `start(key, operation, requestHash)`, `complete(key, response)`, `fail(key)`
    - Queries the `idempotency_keys` table; returns stored response for completed keys, returns 409 for in-progress keys
    - _Requirements: 13.1, 13.2, 13.3, 13.4_

  - [x] 3.2 Write property test for Idempotency Service
    - **Property 1: Idempotence — invoking the same operation twice with the same key produces the same response**
    - **Validates: Requirements 13.5**

  - [x] 3.3 Implement the State Machine Engine
    - Create `backend/src/infra/state-machine.engine.ts` implementing the `StateMachineEngine` interface from the design
    - Encode the full 17-state transition table as defined in the design document
    - Implement `transition(bookingId, fromState, toState, trigger)` — validates against the table, updates `bookings.status`, inserts a `booking_events` row, and inserts an `audit_logs` row
    - Implement `validTransitions(currentState)` and `isValidTransition(from, to)`
    - Throw `InvalidTransitionError` for disallowed transitions
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 3.4 Write property test for State Machine Engine
    - **Property 2: Reachability invariant — for all sequences of valid transitions applied to a booking, the resulting state is reachable from the initial state through the transition table**
    - **Validates: Requirements 6.6**

  - [x] 3.5 Implement the Audit Logging Service
    - Create `backend/src/infra/audit.service.ts` with a function `logAudit(actor, action, entity, entityId, metadata)` that inserts into the `audit_logs` table
    - Integrate as a cross-cutting concern callable from any module
    - _Requirements: 17.1, 17.2, 17.3_

  - [x] 3.6 Implement structured JSON logger and error handling middleware
    - Create a structured logger that emits JSON logs with request ID, timestamp, module, level, and message
    - Create Express/Fastify error handling middleware that catches errors, logs them, and returns standardized error responses
    - _Requirements: 19.1_

- [x] 4. Checkpoint — Verify infrastructure
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Auth Module
  - [x] 5.1 Implement Auth Service (OTP send, verify, JWT issue, refresh)
    - Create `backend/src/modules/auth/auth.service.ts` implementing the `AuthService` interface
    - `sendOtp(email)`: generate a 6-digit OTP, store it in the `users` table (or a separate OTP store with expiry), send via email provider (Resend), return success acknowledgment
    - `verifyOtp(email, otp)`: validate OTP, return JWT access token + refresh token on success; return generic auth error on failure (do not reveal email existence)
    - `refreshToken(refreshToken)`: validate refresh token, issue new access token
    - `validateJwt(token)`: decode and verify JWT, return payload
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

  - [x] 5.2 Create Auth routes
    - `POST /auth/login` — calls `sendOtp`
    - `POST /auth/verify` — calls `verifyOtp`
    - `POST /auth/refresh` — calls `refreshToken`
    - Add input validation (email format, OTP format)
    - _Requirements: 1.1, 1.2, 1.5_

  - [x] 5.3 Write unit tests for Auth Service
    - Test OTP generation and verification flow
    - Test expired OTP rejection
    - Test incorrect OTP returns generic error
    - Test JWT issuance and refresh
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 6. API Gateway (Cloudflare Worker)
  - [x] 6.1 Implement the Cloudflare Worker API Gateway
    - Create `gateway/src/index.ts` implementing the `GatewayMiddleware` interface
    - `isPublicEndpoint(path)`: allow `/auth/login`, `/auth/verify`, `/landing`, `/webhook/payment` without JWT
    - `validateJwt(request)`: extract and verify JWT from Authorization header
    - `attachMetadata(request)`: add `x-request-id` (UUID), `x-timestamp`, `x-client-ip` headers
    - `routeRequest(request)`: forward to backend origin with metadata; return 401 for invalid/expired JWT on protected routes
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 6.2 Write unit tests for API Gateway
    - Test JWT validation (valid, expired, missing)
    - Test public endpoint bypass
    - Test metadata attachment
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 7. Inventory Module
  - [x] 7.1 Implement Inventory Service and routes
    - Create `backend/src/modules/inventory/inventory.service.ts` implementing the `InventoryService` interface
    - CRUD operations for suppliers, services, options, pricing, availability, policies, and locations
    - All queries use parameterized SQL against the inventory tables
    - Create routes: `POST/GET /suppliers`, `POST/GET /services`, `POST/GET /options`, `POST /prices`, `POST /availability`, `POST /policies`, `POST/GET /locations`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

  - [x] 7.2 Write unit tests for Inventory Service
    - Test supplier CRUD
    - Test service-option-price chain creation
    - Test availability check
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

- [x] 8. Package Module
  - [x] 8.1 Implement Package Service and routes
    - Create `backend/src/modules/package/package.service.ts` implementing the `PackageService` interface
    - `createPackage(userId, data)`: insert into `packages` with DRAFT status
    - `addItem(packageId, data)`: insert into `package_items` (only if package is DRAFT)
    - `removeItem(packageId, itemId)`: delete from `package_items` (only if package is DRAFT)
    - Reject edits if package status is not DRAFT (return status conflict error)
    - Create routes: `POST /package`, `POST /package/:id/items`, `DELETE /package/:id/items/:itemId`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 8.2 Write unit tests for Package Service
    - Test package creation in DRAFT status
    - Test adding/removing items
    - Test rejection of edits on non-DRAFT packages
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 9. Quote Module
  - [x] 9.1 Implement Quote Service and routes
    - Create `backend/src/modules/quote/quote.service.ts` implementing the `QuoteService` interface
    - `generateQuote(data)`: validate package has items (return validation error if empty), calculate base/tax/markup/fee/discount/final amounts, insert into `quotes` and `quote_items` (JSONB snapshots of service options), insert `quote_events` row, trigger state machine transition to QUOTE_GENERATED
    - `getQuote(quoteId)`: fetch quote by ID
    - `checkExpiry(quoteId)`: if `valid_until` has passed, transition status to EXPIRED
    - `serializeQuote` / `deserializeQuote`: JSON round-trip methods
    - Enforce immutability: no update methods on quotes; the DB trigger provides defense-in-depth
    - Create routes: `POST /quote/generate`, `GET /quote/:id`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [x] 9.2 Write property test for Quote round-trip consistency
    - **Property 3: Round-trip consistency — serializing a Quote to JSON then deserializing back produces an equivalent object**
    - **Validates: Requirements 5.7**

  - [x] 9.3 Write unit tests for Quote Service
    - Test quote generation with valid package
    - Test validation error for empty package
    - Test expiry transition
    - Test immutability enforcement (no updates allowed)
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

- [x] 10. Payment Module
  - [x] 10.1 Implement Payment Service and routes
    - Create `backend/src/modules/payment/payment.service.ts` implementing the `PaymentService` interface
    - `createSession(data, idempotencyKey)`: check idempotency, validate quote is active and not expired, create payment record, call payment provider API (Razorpay/Stripe) to generate checkout URL, complete idempotency, trigger state machine transition to PAYMENT_PENDING
    - `processWebhook(signature, payload, idempotencyKey)`: validate webhook signature (return 400 if invalid), check idempotency, update payment status to PAID or FAILED, insert `payment_events` row with full provider payload, trigger state machine transition
    - `validateSignature(signature, payload)`: verify HMAC signature from payment provider
    - Create routes: `POST /payment/session`, `POST /webhook/payment`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8_

  - [x] 10.2 Write unit tests for Payment Service
    - Test session creation with idempotency
    - Test webhook signature validation (valid and invalid)
    - Test duplicate webhook handling via idempotency
    - Test payment status transitions (PAID, FAILED)
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8_

- [x] 11. Checkpoint — Verify core backend modules
  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Booking Module
  - [x] 12.1 Implement Booking Service and routes
    - Create `backend/src/modules/booking/booking.service.ts` implementing the `BookingService` interface
    - `createBooking(quoteId, idempotencyKey)`: check idempotency, snapshot all quote items into `booking_items`, insert booking with BOOKING_PENDING_MANUAL_CONFIRMATION status, insert `booking_events` row, insert audit log
    - `confirmBooking(bookingId, adminId)`: transition to BOOKING_CONFIRMED via state machine, insert booking event and audit log, trigger document generation enqueue
    - `rejectBooking(bookingId, adminId, reason)`: transition to CANCEL_REQUESTED, initiate refund flow
    - Wire: on PAYMENT_PAID webhook → auto-create booking
    - Create routes: `POST /booking/confirm` (admin), `POST /booking/reject` (admin), `GET /booking/:id`
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [x] 12.2 Write unit tests for Booking Service
    - Test booking creation from paid quote with idempotency
    - Test admin confirmation flow
    - Test admin rejection triggers cancel/refund
    - Test duplicate booking prevention via idempotency
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 13. Document Module
  - [x] 13.1 Implement Document Service with queue-based generation and R2 upload
    - Create `backend/src/modules/documents/document.service.ts` implementing the `DocumentService` interface
    - `enqueueGeneration(bookingId, idempotencyKey)`: check idempotency, insert `document_jobs` row, publish message to Cloudflare Queue
    - `generateDocuments(bookingId)`: generate invoice PDF, itinerary PDF, and voucher documents for the booking
    - `uploadToR2(document, key)`: upload generated file to Cloudflare R2, return the file URL
    - Queue consumer: on message, call `generateDocuments`, upload to R2, store URLs in `documents` table, transition booking to DOCUMENTS_GENERATED
    - Retry: up to 5 attempts with exponential backoff; move to dead-letter queue on max retries, transition to FAILED
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

  - [x] 13.2 Write unit tests for Document Service
    - Test enqueue with idempotency
    - Test document generation and R2 upload
    - Test retry logic and dead-letter queue fallback
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [x] 14. Notification Module
  - [x] 14.1 Implement Notification Service
    - Create `backend/src/modules/notifications/notification.service.ts` implementing the `NotificationService` interface
    - `sendBookingDocuments(bookingId, userId, idempotencyKey)`: check idempotency, fetch document URLs, send email via Resend with document links, transition booking to CUSTOMER_NOTIFIED
    - Retry: up to 3 attempts with exponential backoff
    - Wire: trigger on DOCUMENTS_GENERATED state
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

  - [x] 14.2 Write unit tests for Notification Service
    - Test email sending with idempotency
    - Test retry on failure
    - Test state transition to CUSTOMER_NOTIFIED
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [x] 15. AI Gateway Module
  - [x] 15.1 Implement AI Gateway Service and routes
    - Create `backend/src/modules/ai-gateway/ai-gateway.service.ts` implementing the `AIGatewayService` interface
    - `parseIntent(message, conversationHistory)`: call AI provider (OpenAI/Anthropic) to extract `TripIntent` (destination, dates, nights, people, budget, preferences, travel_style)
    - `generateItinerary(intent)`: call AI provider to produce a structured `Itinerary` with day-by-day activities, highlights, estimated budget, and trip type
    - `enrichContent(destination)`: call AI for destination descriptions and images
    - `getRecommendations(preferences)`: call AI for personalized suggestions
    - AI is assistive only — never used for pricing, availability, or booking confirmation
    - Create routes: `POST /ai/chat`, `POST /ai/itinerary`, `POST /ai/enrich`
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [x] 15.2 Write unit tests for AI Gateway Service
    - Test intent parsing returns structured TripIntent
    - Test itinerary generation returns valid Itinerary structure
    - Test AI is not called for pricing or booking operations
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [x] 16. Admin Ops Module
  - [x] 16.1 Implement Admin Ops Service and routes
    - Create `backend/src/modules/admin-ops/admin-ops.service.ts` implementing the `AdminOpsService` interface
    - `getPendingBookings()`: query bookings with status BOOKING_PENDING_MANUAL_CONFIRMATION
    - `getFailedPayments()`: query payments with status FAILED
    - `getExpiredQuotes()`: query quotes with status EXPIRED
    - `getSupplierPending()`: query bookings with status SUPPLIER_CONFIRMATION_PENDING
    - `getDocumentFailures()`: query document_jobs with failed status
    - `getRefundRequests()`: query bookings with status REFUND_PENDING
    - Create routes: `GET /admin/pending-bookings`, `GET /admin/failed-payments`, `GET /admin/expired-quotes`, `GET /admin/supplier-pending`, `GET /admin/document-failures`, `GET /admin/refund-requests`
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_

  - [x] 16.2 Write unit tests for Admin Ops Service
    - Test each dashboard query returns correct filtered results
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_

- [x] 17. Checkpoint — Verify all backend modules
  - Ensure all tests pass, ask the user if questions arise.

- [x] 18. Frontend — Landing Page
  - [x] 18.1 Implement the Landing Page matching the provided JSX design
    - Create `frontend/src/app/page.tsx` (or equivalent Next.js route) implementing the Landing Page
    - Replicate the exact structure from `tripora_landing_page_frontend.jsx`: sticky header with Tripora logo, nav links (Destinations, Experiences, Packages, About Us, Support), currency selector, Log in / Sign up buttons
    - Hero section with background image, headline ("Your Dream Trip, Designed by AI"), subheadline, trip creation form (destination, dates, travelers, budget), "Create My Trip" CTA
    - Features section with 4 cards: AI-Powered Itineraries, Best Price Guarantee, Secure Payments, 24/7 Support
    - Destinations section with cards for Bali, Maldives, Dubai, Switzerland (image, name, starting price)
    - How-it-works section with 4 numbered steps
    - CTA section with "Ready to plan your next adventure?" and two buttons
    - Implement the inline `Icon` component (SVG paths) exactly as in the JSX reference — no external icon library
    - Use Tailwind CSS with violet/slate color scheme matching the JSX
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7_

  - [x] 18.2 Write unit tests for Landing Page
    - Test all sections render (header, hero, features, destinations, how-it-works, CTA)
    - Test navigation links and buttons are present
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7_

- [x] 19. Frontend — Chat Interface
  - [x] 19.1 Implement the Chat Interface matching the provided JSX design
    - Create `frontend/src/app/chat/page.tsx` (or equivalent route) implementing the Chat Interface
    - Replicate the exact structure from `tripora_chat_interface_frontend.jsx`:
    - Left sidebar: Tripora logo, "New Trip" button (violet-600), navigation (Chat, My Trips, Bookings, Saved, Notifications with badge), recent chats list with thumbnails, "Refer & Earn" card, user profile section
    - Header: trip name with edit icon, trip details (travelers, nights, budget), Share/Export/Book This Trip buttons
    - Chat area: AI messages left-aligned (white bg, sparkles avatar), user messages right-aligned (violet-50 bg), inline trip summary card (image, title, highlights, estimated budget, trip type), quick-action suggestion buttons
    - Message input bar: attachment icon, text input, microphone icon, send button (violet-600 circle)
    - Right panel: Itinerary/Trip Details tabs, day-by-day itinerary with images, estimated cost summary with line items and total
    - Use the same inline `Icon` component with SVG paths — no external icon library
    - Use Tailwind CSS with violet/slate color scheme matching the JSX
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6, 15.7, 15.8_

  - [x] 19.2 Wire Chat Interface to AI Gateway API
    - Connect the message input to `POST /ai/chat` via the API gateway
    - Parse AI responses and render itinerary cards, suggestion buttons, and cost summaries dynamically
    - Maintain conversation history in component state
    - Handle loading states and error display
    - _Requirements: 11.1, 11.2, 11.5, 15.3, 15.4, 15.5_

  - [x] 19.3 Write unit tests for Chat Interface
    - Test sidebar renders with all navigation items
    - Test chat messages render with correct alignment
    - Test trip summary card renders inline
    - Test message input and send button are present
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6, 15.7, 15.8_

- [x] 20. Frontend — Auth Pages
  - [x] 20.1 Implement Login and OTP Verification pages
    - Create `frontend/src/app/login/page.tsx` with email input form, calls `POST /auth/login`
    - Create `frontend/src/app/verify/page.tsx` with OTP input (6 digits), calls `POST /auth/verify`
    - Store JWT access token and refresh token (httpOnly cookie or secure storage)
    - Implement auth context/provider for protected route access
    - Redirect to chat interface on successful authentication
    - Use Tailwind CSS with violet/slate color scheme consistent with the rest of the app
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

  - [x] 20.2 Write unit tests for Auth Pages
    - Test login form submission
    - Test OTP verification flow
    - Test error display for invalid OTP
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 21. Checkpoint — Verify frontend
  - Ensure all tests pass, ask the user if questions arise.

- [x] 22. Retry and error handling wiring
  - [x] 22.1 Implement retry utilities and dead-letter queue handling
    - Create `backend/src/infra/retry.ts` with a generic retry-with-exponential-backoff utility
    - Wire retry logic into: payment webhook delivery, external API calls (3 retries), Cloudflare Queue consumers (5 retries)
    - Implement dead-letter queue consumer that surfaces failures to Admin Ops dashboards
    - _Requirements: 18.1, 18.2, 18.3, 18.4_

- [x] 23. Observability
  - [x] 23.1 Implement metrics tracking and alerting
    - Add request latency tracking middleware (measure and log per-request duration)
    - Add payment success rate metric (count PAID vs FAILED payment events)
    - Add booking success rate metric (count CONFIRMED vs FAILED bookings)
    - Implement alert triggers: webhook processing failure, booking stuck in pending beyond threshold, queue backlog exceeding threshold
    - Alerts can be log-based initially, with hooks for external alerting services
    - _Requirements: 19.2, 19.3, 19.4, 19.5_

- [x] 24. Integration testing
  - [x] 24.1 Write integration tests for the full booking lifecycle
    - Test the complete happy path: create package → add items → generate quote → create payment session → simulate webhook success → verify booking created in PENDING status → admin confirm → verify documents enqueued → verify notification triggered
    - Test quote expiry flow: generate quote → wait/simulate expiry → verify EXPIRED status
    - Test payment failure flow: create session → simulate webhook failure → verify PAYMENT_FAILED status
    - Test admin rejection flow: booking pending → admin reject → verify CANCEL_REQUESTED and refund initiation
    - Test idempotency across all critical operations (duplicate webhooks, duplicate booking creation)
    - _Requirements: 6.1, 6.2, 7.1, 7.5, 7.6, 7.7, 8.1, 8.3, 8.4, 9.1, 10.1, 13.5_

  - [x] 24.2 Write integration tests for API Gateway routing
    - Test authenticated request forwarding with valid JWT
    - Test 401 response for invalid/expired JWT
    - Test public endpoint access without JWT
    - Test request metadata attachment (request ID, timestamp, client IP)
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 25. Deployment configuration
  - [x] 25.1 Create deployment configuration files
    - Create `frontend/wrangler.toml` or Cloudflare Pages configuration for frontend deployment
    - Create `gateway/wrangler.toml` for Cloudflare Worker API gateway deployment
    - Create `backend/Dockerfile` for container deployment (Railway / AWS / Fly)
    - Create Cloudflare R2 bucket configuration for document storage
    - Create Cloudflare Queue configuration for async job processing
    - Add environment variable templates (`.env.example`) for all services with placeholders for: database URL, JWT secret, payment provider keys, AI provider keys, email provider keys, R2 credentials, queue bindings
    - _Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6_

- [x] 26. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones
- Property tests validate universal correctness properties (idempotence, state machine reachability, quote round-trip)
- The inline `Icon` component in both frontend pages uses raw SVG paths — no external icon library (lucide-react, heroicons, etc.)
- The frontend must exactly match the provided JSX reference files for Landing Page and Chat Interface
- All backend modules follow the interfaces defined in the design document
- TypeScript is used throughout (frontend, backend, gateway)
