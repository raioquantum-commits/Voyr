# QUESTIONS.md

## Project Understanding Summary

Tripora is a full-stack AI-powered travel planning platform. Users interact with a conversational AI assistant to describe trips, the system builds personalized itineraries, generates immutable quotes, processes payments via webhook-only truth, confirms bookings through an admin-first workflow, generates travel documents asynchronously, and notifies customers.

**Stack:** Next.js frontend (Cloudflare Pages), Cloudflare Worker API gateway, Node.js modular monolith backend (Express), PostgreSQL, Cloudflare Queues, Cloudflare R2.

**Critical flows:** Email OTP auth, AI chat to itinerary, package creation, immutable quote generation, payment session and webhook processing, admin booking confirmation, document generation, email notification.

**Maturity assessment:** The backend domain modules, state machine, idempotency layer, and infrastructure services are well-structured and thoroughly designed. The frontend has a landing page, login/verify flow, and a chat interface with static/hardcoded data. The gateway is functional with good test coverage. Several areas appear incomplete or carry hidden assumptions that need clarification.

**High-risk areas identified:** Authentication and authorization boundaries, payment webhook security, quote immutability vs. expiry mutation, race conditions in idempotency, missing backend auth middleware, admin endpoint exposure, SQL injection surface in inventory filters, hardcoded frontend data, ENV.txt with plaintext API keys committed, and several missing integration points between frontend and backend.

---

## How to Answer

The project owner should answer each question directly and mark whether the item is:

- **verified** - intended behavior, no change needed
- **partial** - partially addressed, needs follow-up
- **blocked** - cannot address now due to external dependency
- **deferred** - acknowledged, will address later
- **out-of-scope** - not relevant to current phase
- **caveat** - accepted with known limitation

---

## Questions

### 1. Security

#### Q1. Plaintext API keys committed in ENV.txt

- **Where:** `ENV.txt` (root)
- **Why this matters:** The file contains what appear to be real API keys for Geoapify and Aviationstack in plaintext. If this repository is or becomes public, these keys are compromised. Even in private repos, secrets should not be in version control.
- **Question:** Are the keys in `ENV.txt` real production credentials? Should this file be removed from version control and added to `.gitignore`?

#### Q2. No authentication middleware on the backend

- **Where:** `backend/src/index.ts` (route registration, lines 34-44)
- **Why this matters:** The API gateway validates JWTs and forwards `x-user-id` / `x-user-email` headers, but the backend Express app has no middleware that verifies these headers or enforces authentication. Any direct request to the backend (bypassing the gateway) would be fully unauthenticated. In production, if the backend port is exposed, all endpoints are open.
- **Question:** Is the backend intended to be network-isolated behind the gateway with no direct access? If so, is there a plan to enforce this at the infrastructure level? Should the backend also validate the JWT or at least verify a shared secret from the gateway?

#### Q3. Admin endpoints have no authorization checks

- **Where:** `backend/src/modules/admin-ops/admin-ops.routes.ts`, `backend/src/modules/booking/booking.routes.ts`
- **Why this matters:** Admin dashboard endpoints (`GET /admin/*`) and admin actions (`POST /booking/confirm`, `POST /booking/reject`) have no role-based access control. The booking routes accept `x-admin-id` from a header, but there is no verification that the caller is actually an admin. Any authenticated user could confirm or reject bookings.
- **Question:** How will admin vs. user roles be distinguished? Is there a plan for RBAC, or is admin access controlled purely at the network/gateway level?

#### Q4. Webhook signature validation silently passes when secret is not configured

- **Where:** `backend/src/modules/payment/payment.service.ts`, `validateSignature` method
- **Why this matters:** If `PAYMENT_WEBHOOK_SECRET` is empty or not set, `validateSignature` returns `true` for any signature. This means in any environment where the secret is misconfigured, anyone can forge payment webhooks and mark payments as paid.
- **Question:** Should signature validation fail closed (reject) when the secret is not configured, rather than fail open (accept)?

#### Q5. JWT secret has a hardcoded fallback in the auth service

- **Where:** `backend/src/modules/auth/auth.service.ts`, line `const JWT_SECRET = process.env.JWT_SECRET || 'dev-jwt-secret-change-in-production'`
- **Why this matters:** If `JWT_SECRET` is not set in production, the app silently falls back to a known, guessable secret. This would allow anyone to forge valid JWTs.
- **Question:** Should the auth service throw a startup error if `JWT_SECRET` is not set in production (`NODE_ENV=production`)?

#### Q6. OTP is logged in plaintext in development mode

- **Where:** `backend/src/modules/auth/auth.service.ts`, `sendOtpEmail` function
- **Why this matters:** In dev/test mode, the OTP is logged as `[DEV] OTP for ${email}: ${otp}`. If structured logs are shipped to a log aggregation service in staging or pre-production, OTPs could be exposed.
- **Question:** Is this acceptable for all non-production environments, or should OTP logging be restricted to `NODE_ENV=development` only (not `test` or `staging`)?

#### Q7. Refresh tokens are not stored or revocable

- **Where:** `backend/src/modules/auth/auth.service.ts`, `refreshToken` method
- **Why this matters:** Refresh tokens are stateless JWTs. There is no token revocation mechanism. If a refresh token is compromised, it remains valid for 7 days with no way to invalidate it. There is also no refresh token rotation.
- **Question:** Is stateless refresh acceptable for the current phase? Is there a plan for a token revocation list or refresh token rotation?

#### Q8. No rate limiting on OTP endpoints

- **Where:** `backend/src/modules/auth/auth.routes.ts` (POST /auth/login, POST /auth/verify)
- **Why this matters:** While there is a 5-attempt limit per OTP code, there is no rate limit on requesting new OTPs. An attacker could spam `POST /auth/login` to flood a user's inbox or exhaust the Resend email quota. The gateway design mentions rate limiting but no implementation exists.
- **Question:** Is rate limiting planned at the gateway level, the backend level, or both? What are the intended limits?

#### Q9. Document URLs may be publicly accessible

- **Where:** `backend/src/modules/documents/document.service.ts`, `infra/r2-config.toml`
- **Why this matters:** The R2 config says public access is disabled and mentions signed URLs or worker proxy, but the document service stores and returns plain URLs (`R2_PUBLIC_URL/key`). The notification email includes these URLs as direct links. If R2 public access is truly disabled, these links would be broken.
- **Question:** Are document URLs intended to be signed/temporary, or served through a worker proxy? How will the user actually download their documents?

#### Q10. No CORS configuration on the backend

- **Where:** `backend/src/index.ts`
- **Why this matters:** The Express app has no CORS middleware. If the frontend ever calls the backend directly (not through the gateway), requests would be blocked by browsers. Even through the gateway, the gateway worker would need to handle CORS headers for the browser.
- **Question:** Is CORS handled entirely at the Cloudflare gateway/Pages level? Is there a reason the backend omits it?


### 2. Architecture & Boundaries

#### Q11. Gateway and backend use different JWT implementations

- **Where:** `gateway/src/index.ts` (Web Crypto API HS256), `backend/src/modules/auth/auth.service.ts` (jsonwebtoken library)
- **Why this matters:** The gateway validates JWTs using the Web Crypto API, while the backend signs and validates JWTs using the `jsonwebtoken` npm package. These are two independent implementations of HS256 verification. Any subtle difference in encoding, padding, or clock handling could cause tokens that pass gateway validation to fail backend validation or vice versa.
- **Question:** Has cross-implementation JWT compatibility been tested end-to-end? Is there a risk of drift between the two implementations?

#### Q12. Backend creates booking records during payment session creation, bypassing the state machine

- **Where:** `backend/src/modules/payment/payment.service.ts`, `createSession` method (lines ~150-175)
- **Why this matters:** When no booking exists for a quote, `createSession` directly inserts a booking with status `PAYMENT_PENDING` and manually inserts a booking event, bypassing the state machine engine entirely. The state machine's optimistic locking and transition validation are not used. This creates a path where bookings can be created without going through the validated transition table.
- **Question:** Is this intentional because the booking doesn't exist yet (so there's no "from" state to transition from)? Should the state machine support an "initial state" creation path?

#### Q13. Quote immutability trigger conflicts with quote expiry logic

- **Where:** `backend/src/db/migrations/001_initial-schema.ts` (immutability trigger), `backend/src/modules/quote/quote.service.ts` (`checkExpiry` method)
- **Why this matters:** The database has a trigger that prevents ALL UPDATE operations on the `quotes` table. However, `checkExpiry` runs `UPDATE quotes SET status = 'EXPIRED' WHERE id = $1 AND status = 'ACTIVE'`. This UPDATE would be blocked by the trigger, meaning quote expiry cannot work as implemented.
- **Question:** Is the immutability trigger intended to block status transitions too, or should it allow status changes from ACTIVE to EXPIRED? This appears to be a bug.

#### Q14. The `packages` table was created without `destination`, `nights`, `people` columns in the initial migration

- **Where:** `backend/src/db/migrations/001_initial-schema.ts` vs `backend/src/db/migrations/004_packages-trip-details.ts`
- **Why this matters:** The initial migration creates `packages` with only `id`, `user_id`, `status`, `created_at`. The `destination`, `nights`, and `people` columns are added in migration 004. The package service and routes assume these columns exist. If migrations are run in order this works, but it means the initial schema was incomplete relative to the design.
- **Question:** Is this just an incremental development artifact, or does it indicate the schema was designed after the service code?

#### Q15. Dual mounting of payment routes creates ambiguous webhook paths

- **Where:** `backend/src/index.ts`, lines `app.use('/payment', paymentRoutes)` and `app.use('/webhook', paymentRoutes)`
- **Why this matters:** The payment router is mounted at both `/payment` and `/webhook`. This means the webhook endpoint is accessible at both `POST /payment/webhook` and `POST /webhook/webhook`. The payment session endpoint is also accessible at `POST /webhook/session`, which is semantically wrong. The gateway's public endpoint list includes `/webhook/payment`, but the actual route would be `/webhook/webhook` given the router defines `router.post('/webhook', ...)`.
- **Question:** Is the webhook accessible at the path the gateway expects (`/webhook/payment`)? This looks like a routing mismatch that would cause webhooks to 404.

#### Q16. No shared contract between gateway and backend

- **Where:** `gateway/src/index.ts`, `backend/src/index.ts`
- **Why this matters:** The gateway forwards requests to the backend by rewriting the URL path. There is no shared route definition, OpenAPI spec, or contract test ensuring the gateway's expected paths match the backend's actual routes. If either side changes a path, the other won't know.
- **Question:** Is there a plan for contract testing or a shared route manifest between the gateway and backend?

#### Q17. Cloudflare Queue integration is simulated, not real

- **Where:** `backend/src/modules/documents/document.service.ts` (queue client), `infra/queues-config.toml`
- **Why this matters:** The queue client falls back to logging when `QUEUE_URL` is not set. The document service's `processQueueMessage` uses `setTimeout` for retry backoff, which would not survive process restarts. The actual Cloudflare Queue binding (which uses Worker bindings, not HTTP) is not implemented.
- **Question:** Is the queue integration planned for a future phase? How will the Cloudflare Queue consumer Worker be wired to the backend's `processQueueMessage`?

#### Q18. Metrics are in-memory and lost on restart

- **Where:** `backend/src/infra/metrics.service.ts`
- **Why this matters:** All metrics (latency, payment rates, booking rates) are stored in-memory with a sliding window. A process restart loses all metrics. In a multi-instance deployment, each instance has its own isolated metrics.
- **Question:** Is this acceptable for the current phase? Is there a plan to integrate with an external metrics service (Prometheus, Datadog)?

### 3. Data & Persistence

#### Q19. SQL injection risk in inventory service filter queries

- **Where:** `backend/src/modules/inventory/inventory.service.ts`, `listSuppliers`, `listServices`, `listLocations`
- **Why this matters:** The filter query builder constructs WHERE clauses using `conditions.push('type = ${params.length}')`. This uses JavaScript template literals, not SQL parameterized placeholders. The string `${params.length}` evaluates to a number like `1`, producing `type = 1` instead of `type = $1`. This means the query sends `type = 1` as literal SQL, not a parameterized value. The actual filter value is pushed to `params` but never referenced by the query.
- **Question:** Have these filter queries been tested against a real database? The parameterization appears broken — the `$` placeholder syntax requires `$1` in the SQL string, but the template literal produces the number `1` without the dollar sign.

#### Q20. No database indexes beyond primary keys and unique constraints

- **Where:** `backend/src/db/migrations/001_initial-schema.ts`
- **Why this matters:** There are no indexes on foreign key columns (`supplier_id`, `location_id`, `service_id`, `option_id`, `package_id`, `quote_id`, `booking_id`), status columns, or date columns. Queries that filter by `bookings.status`, `payments.status`, `document_jobs.status`, or join on foreign keys will perform full table scans as data grows.
- **Question:** Is index creation planned for a future migration? Which queries are expected to be performance-critical?

#### Q21. No TTL or cleanup for idempotency keys

- **Where:** `backend/src/infra/idempotency.service.ts`, `backend/src/db/migrations/001_initial-schema.ts`
- **Why this matters:** Idempotency keys are never deleted. Over time, the `idempotency_keys` table will grow unboundedly. Old completed/failed keys serve no purpose after a reasonable window (e.g., 24-48 hours).
- **Question:** Is there a plan for periodic cleanup of old idempotency keys? What retention period is appropriate?

#### Q22. No TTL or cleanup for expired OTP codes

- **Where:** `backend/src/modules/auth/auth.service.ts`, `backend/src/db/migrations/002_otp-codes.ts`
- **Why this matters:** OTP codes are deleted on successful verification, but failed/expired OTPs remain in the `otp_codes` table forever. Since the table uses `email` as the primary key with upsert, this is bounded by unique emails, but stale records accumulate.
- **Question:** Is periodic cleanup of expired OTP records planned?

#### Q23. Audit logs table will grow unboundedly

- **Where:** `backend/src/infra/audit.service.ts`, `backend/src/db/migrations/001_initial-schema.ts`
- **Why this matters:** Every state transition, quote generation, payment event, and document operation inserts an audit log. There is no partitioning, archival, or retention policy. This table will become the largest in the database.
- **Question:** Is there a retention policy or archival strategy for audit logs? Should the table be partitioned by date?

#### Q24. The `bookings` table has no `user_id` column

- **Where:** `backend/src/db/migrations/001_initial-schema.ts`
- **Why this matters:** Bookings reference `quote_id` but not `user_id`. To find a user's bookings, you must join through `bookings → quotes → packages → users`. This makes user-scoped queries (e.g., "show my bookings") expensive and fragile.
- **Question:** Is the indirect relationship intentional, or should `user_id` be denormalized onto the `bookings` table?

#### Q25. The `payments` table has no `user_id` column

- **Where:** `backend/src/db/migrations/001_initial-schema.ts`
- **Why this matters:** Same as Q24 — finding a user's payments requires joining through `payments → quotes → packages → users`.
- **Question:** Should `user_id` be denormalized onto the `payments` table for query efficiency?

#### Q26. No `updated_at` timestamps on mutable tables

- **Where:** `backend/src/db/migrations/001_initial-schema.ts`
- **Why this matters:** Tables like `bookings`, `payments`, `packages`, `document_jobs` have `created_at` but no `updated_at`. When a booking transitions state or a payment status changes, there is no record of when the row was last modified (the event tables capture this, but the row itself doesn't).
- **Question:** Is the absence of `updated_at` intentional because event sourcing via the events tables is the primary audit mechanism?


### 4. API Design

#### Q27. No pagination on any list endpoint

- **Where:** `backend/src/modules/inventory/inventory.routes.ts`, `backend/src/modules/admin-ops/admin-ops.routes.ts`
- **Why this matters:** All list endpoints (`GET /suppliers`, `GET /services`, `GET /admin/pending-bookings`, `GET /admin/failed-payments`, etc.) return all matching rows with no limit, offset, or cursor-based pagination. As data grows, these responses will become unbounded.
- **Question:** Is pagination planned? What is the expected data volume for inventory items and admin dashboard queries?

#### Q28. No user-scoping on package, quote, and booking read endpoints

- **Where:** `backend/src/modules/package/package.routes.ts` (GET /package/:id), `backend/src/modules/quote/quote.routes.ts` (GET /quote/:id), `backend/src/modules/booking/booking.routes.ts` (GET /booking/:id)
- **Why this matters:** Any authenticated user can read any package, quote, or booking by ID. There is no check that the requesting user owns the resource. User A could read User B's booking details, including pricing and service snapshots.
- **Question:** Is resource-level authorization (ownership checks) planned? Should these endpoints verify that the `x-user-id` matches the resource owner?

#### Q29. No endpoint for users to list their own packages, quotes, or bookings

- **Where:** `backend/src/modules/package/package.routes.ts`, `backend/src/modules/quote/quote.routes.ts`, `backend/src/modules/booking/booking.routes.ts`
- **Why this matters:** There is no `GET /package?user_id=...` or `GET /my/bookings` endpoint. The frontend chat interface would need to know specific IDs to fetch resources. There is no way for a user to discover their own packages or bookings.
- **Question:** How does the frontend retrieve the current user's packages and bookings? Are list-by-user endpoints planned?

#### Q30. Quote generation does not check availability

- **Where:** `backend/src/modules/quote/quote.service.ts`, `generateQuote` method
- **Why this matters:** When generating a quote, the service fetches pricing but does not check `service_availability` for the selected dates. A quote could be generated for dates when the service is unavailable, leading to a booking that cannot be fulfilled.
- **Question:** Should quote generation validate availability, or is availability checking deferred to the admin confirmation step?

#### Q31. Quote generation does not check capacity

- **Where:** `backend/src/modules/quote/quote.service.ts`, `getPackageItemsWithPricing`
- **Why this matters:** The query fetches `capacity` from `service_options` but never validates that the requested `quantity` does not exceed capacity. A user could book 10 rooms when only 2 are available.
- **Question:** Should capacity validation happen at quote generation, package item addition, or admin confirmation?

#### Q32. The `/documents/process` endpoint is publicly accessible

- **Where:** `backend/src/modules/documents/document.routes.ts` (POST /documents/process)
- **Why this matters:** This endpoint is the queue consumer entry point. In production, it should only be called by the Cloudflare Queue consumer binding. Currently, any authenticated user could call it to trigger document generation for any booking.
- **Question:** How will this endpoint be secured in production? Should it require a shared secret or be restricted to internal callers only?

#### Q33. The `/notifications/send-documents` endpoint accepts arbitrary user_id

- **Where:** `backend/src/modules/notifications/notification.routes.ts`
- **Why this matters:** The endpoint accepts `user_id` in the request body. There is no validation that the caller is authorized to trigger notifications for that user. An attacker could trigger email sends to any user.
- **Question:** Should this endpoint be restricted to internal/system callers only, similar to the document processing endpoint?

### 5. Product & Intended Behavior

#### Q34. Frontend chat interface uses entirely hardcoded/static data

- **Where:** `frontend/src/app/chat/page.tsx`
- **Why this matters:** The chat page has hardcoded recent chats, itinerary days, cost items, user profile ("Ananya Sharma", "Premium Member"), and trip details. The AI chat integration calls `POST /ai/chat` and `POST /ai/itinerary` but the sidebar, itinerary panel, and cost summary are static. The "Book This Trip" button has no handler.
- **Question:** What is the current state of frontend-backend integration? Is the chat page a design prototype, or is it expected to be functional? What is the priority for wiring up real data?

#### Q35. No "My Trips", "Bookings", "Saved", or "Notifications" pages exist

- **Where:** `frontend/src/app/` (only pages: `/`, `/login`, `/verify`, `/chat`)
- **Why this matters:** The chat sidebar has navigation links for "My Trips", "Bookings", "Saved", and "Notifications", but none of these pages exist. Clicking them would result in 404s.
- **Question:** Are these pages planned for a future phase? Should the navigation links be hidden or disabled until the pages exist?

#### Q36. No route protection on the frontend chat page

- **Where:** `frontend/src/app/chat/page.tsx`
- **Why this matters:** The chat page does not check authentication state. An unauthenticated user can navigate directly to `/chat` and see the full interface (with static data). The `useAuth` hook is not used on this page.
- **Question:** Should the chat page redirect unauthenticated users to `/login`?

#### Q37. The landing page trip creation form does not submit anywhere

- **Where:** `frontend/src/app/page.tsx`
- **Why this matters:** The hero section has a form with destination, dates, travelers, and budget fields, plus a "Plan My Trip" button. The button has no `onClick` handler or form submission logic. It is purely visual.
- **Question:** Is this intentional for the current phase? What should happen when a user fills out the form and clicks "Plan My Trip"?

#### Q38. Hardcoded user profile in chat sidebar

- **Where:** `frontend/src/app/chat/page.tsx` (static data: "Ananya Sharma", "Premium Member")
- **Why this matters:** The user profile section shows a hardcoded name and membership tier. There is no concept of user profiles or membership tiers in the backend schema.
- **Question:** Is the "Premium Member" concept part of the product roadmap? Should the user profile display the authenticated user's email instead?

#### Q39. No mechanism for the AI to create packages or add items

- **Where:** `frontend/src/app/chat/page.tsx`, `backend/src/modules/ai-gateway/ai-gateway.service.ts`
- **Why this matters:** The AI gateway parses intent and generates itineraries, but there is no integration between the AI output and the package/quote flow. The AI generates an itinerary with activities, but these are not mapped to actual inventory services/options. There is no path from "AI suggests a trip" to "a package with real service options is created."
- **Question:** How is the AI itinerary intended to connect to the inventory and package system? Is there a planned step where AI suggestions are mapped to real services?

#### Q40. Currency is hardcoded to INR

- **Where:** `backend/src/modules/quote/quote.service.ts` (default currency `'INR'`), `frontend/src/app/chat/page.tsx` (prices shown as `₹`)
- **Why this matters:** The quote service defaults to INR if no currency is found. The frontend displays all prices in rupees. The design mentions Razorpay as the primary payment provider (India-focused). Multi-currency support is not present.
- **Question:** Is INR-only intentional for the initial market? Is multi-currency support planned?


### 6. Error Handling & Resilience

#### Q41. Booking confirmation swallows document generation failures

- **Where:** `backend/src/modules/booking/booking.service.ts`, `confirmBooking` method (try/catch around document generation)
- **Why this matters:** If the state machine transition to `DOCUMENTS_GENERATING` or the document job insertion fails, the error is caught and logged but the booking is still returned as confirmed. The caller receives a success response, but documents may never be generated. There is no mechanism to retry or alert the admin.
- **Question:** Should document generation failure during confirmation be surfaced to the admin? Should the booking status reflect that documents are not yet generating?

#### Q42. Booking rejection swallows refund initiation failures

- **Where:** `backend/src/modules/booking/booking.service.ts`, `rejectBooking` method (try/catch around refund flow)
- **Why this matters:** If the transition to `REFUND_PENDING` fails, the booking remains in `CANCEL_REQUESTED` state. The admin receives a success response for the rejection, but the refund is not initiated. There is no retry mechanism.
- **Question:** Should refund initiation failure be surfaced to the admin? Should there be a separate admin action to manually initiate refunds for stuck cancellations?

#### Q43. Payment webhook swallows booking creation failures

- **Where:** `backend/src/modules/payment/payment.service.ts`, `processWebhook` method (try/catch around `bookingService.createBooking`)
- **Why this matters:** If auto-creating the booking after a successful payment fails, the webhook still returns 200 (success). The payment is marked as PAID, but the booking may not be created. The idempotency key is completed, so retrying the webhook won't help.
- **Question:** If booking creation fails after payment success, how is this recovered? Should the webhook return a failure status to trigger a retry from the payment provider?

#### Q44. Idempotency check-then-insert is not atomic

- **Where:** `backend/src/infra/idempotency.service.ts`, `start` method
- **Why this matters:** The `start` method first SELECTs to check for an existing key, then INSERTs if not found. Between the SELECT and INSERT, another concurrent request with the same key could also pass the check and attempt to insert, causing a unique constraint violation (or worse, a duplicate operation if there is no unique constraint on the key column — though the key is the PK, so it would throw).
- **Question:** Should the idempotency `start` use `INSERT ... ON CONFLICT` to make the check-and-insert atomic? The current two-step approach has a race window.

#### Q45. Document generation retry uses in-process setTimeout

- **Where:** `backend/src/modules/documents/document.service.ts`, `processQueueMessage` method
- **Why this matters:** When a document generation job fails and retries remain, the service calls `await new Promise(resolve => setTimeout(resolve, backoffMs))` before re-enqueuing. This blocks the current request/worker for the backoff duration. If the process restarts during the sleep, the retry is lost.
- **Question:** Should retry scheduling be delegated entirely to the queue's visibility timeout mechanism rather than using in-process delays?

#### Q46. No circuit breaker for external API calls

- **Where:** `backend/src/modules/ai-gateway/ai-gateway.service.ts`, `backend/src/modules/payment/payment.service.ts`
- **Why this matters:** External API calls (OpenAI, Anthropic, Resend, payment provider) use retry with exponential backoff, but there is no circuit breaker. If an external service is down, every request will attempt 3 retries with delays, degrading the entire system's response time.
- **Question:** Is a circuit breaker pattern planned for external service calls? What is the expected behavior when the AI provider is unavailable?

### 7. Testing & QA

#### Q47. Integration test for admin rejection tests mock calls, not actual service behavior

- **Where:** `backend/src/integration/booking-lifecycle.integration.test.ts`, Scenario 4
- **Why this matters:** The admin rejection test directly calls `mockStateMachineTransition` and `mockLogAudit` instead of calling the actual `rejectBooking` service method. It verifies that the mocks were called with expected arguments, but since the test itself made those calls, it is testing its own setup rather than the service's behavior.
- **Question:** Should Scenario 4 be rewritten to call the actual `rejectBooking` method (with appropriate mocks for the database layer)?

#### Q48. No unit tests for the booking service

- **Where:** `backend/src/modules/booking/` (no `booking.service.test.ts` file)
- **Why this matters:** The booking service contains critical business logic (booking creation, admin confirmation, admin rejection, refund initiation) but has no dedicated unit tests. The integration test covers some paths but with heavily mocked dependencies.
- **Question:** Is the absence of booking service unit tests intentional, or is it a gap to be filled?

#### Q49. Frontend tests only verify static rendering, not interactions

- **Where:** `frontend/src/app/chat/page.test.tsx`, `frontend/src/app/login/page.test.tsx`, `frontend/src/app/verify/page.test.tsx`
- **Why this matters:** Frontend tests check that static text and elements are rendered, but do not test user interactions (typing, submitting forms, OTP input, chat message sending, error states). The login and verify pages have complex interaction flows that are untested.
- **Question:** Is interaction testing planned? Should the frontend tests cover form submission, error display, and navigation flows?

#### Q50. No test for the quote immutability trigger

- **Where:** `backend/src/db/migrations/001_initial-schema.ts`
- **Why this matters:** The database trigger that prevents UPDATE on quotes is a critical defense-in-depth mechanism, but there is no integration test that verifies it works against a real database. The property test for quote round-trip tests serialization, not database immutability.
- **Question:** Should there be a database-level integration test that attempts to UPDATE a quote and verifies the trigger raises an exception?

#### Q51. No test coverage for the dead-letter queue consumer

- **Where:** `backend/src/infra/retry.ts`, `createDeadLetterQueueConsumer`
- **Why this matters:** The DLQ consumer handles permanently failed operations (documents, notifications, payments) and surfaces them to admin dashboards. It has no test coverage.
- **Question:** Should the DLQ consumer have unit tests verifying that failures are correctly surfaced to the appropriate tables?

#### Q52. Property tests use mocked database, not real state transitions

- **Where:** `backend/src/infra/state-machine.property.test.ts`, `backend/src/infra/idempotency.property.test.ts`
- **Why this matters:** Property-based tests validate the state machine transition table and idempotency logic in isolation with mocked database calls. They do not test the actual database interactions (optimistic locking, concurrent access).
- **Question:** Is this level of isolation sufficient, or should property tests run against a test database to validate real concurrency behavior?

### 8. Performance

#### Q53. Quote generation performs N+1 queries for quote items

- **Where:** `backend/src/modules/quote/quote.service.ts`, `generateQuote` method
- **Why this matters:** Inside the transaction, each quote item is inserted with a separate `INSERT INTO quote_items` query in a loop. For a package with 10 items, this is 10 individual INSERT statements. A batch INSERT would be more efficient.
- **Question:** Is the N+1 insert pattern acceptable for the expected package size, or should it be optimized to a batch insert?

#### Q54. Booking item snapshot also performs N+1 queries

- **Where:** `backend/src/modules/booking/booking.service.ts`, `snapshotQuoteItems` helper and `createBooking` method
- **Why this matters:** Same pattern as Q53 — each booking item is inserted individually in a loop within a transaction.
- **Question:** Same as Q53 — is batch insertion warranted?

#### Q55. Admin dashboard queries have no result limits

- **Where:** `backend/src/modules/admin-ops/admin-ops.service.ts`
- **Why this matters:** All admin queries (`getPendingBookings`, `getFailedPayments`, etc.) return all matching rows. If there are thousands of failed payments or pending bookings, the response could be very large and slow.
- **Question:** Should admin dashboard queries have default limits or pagination?

#### Q56. Alerting service runs periodic database queries on a fixed interval

- **Where:** `backend/src/infra/alerting.service.ts`, `startPeriodicChecks`
- **Why this matters:** The alerting service runs `checkStuckBookings` and `checkQueueBacklog` every 60 seconds. These queries scan the `bookings` and `document_jobs` tables. Without indexes on `status` and `created_at`, these become full table scans every minute.
- **Question:** Are these queries expected to be lightweight, or should they be optimized with indexes? Should the check interval be configurable per environment?

### 9. Observability

#### Q57. No request ID propagation from gateway to backend logs

- **Where:** `backend/src/infra/logger.ts`, `backend/src/index.ts`
- **Why this matters:** The gateway attaches `x-request-id` to forwarded requests, but the backend logger does not automatically extract this header. Each module creates its own logger without a request ID. The error handler extracts `x-request-id` for error logs, but normal request logs do not include it.
- **Question:** Should there be middleware that extracts `x-request-id` from the request and makes it available to all loggers for the duration of that request (e.g., via AsyncLocalStorage)?

#### Q58. Metrics service is not integrated with payment or booking services

- **Where:** `backend/src/infra/metrics.service.ts`
- **Why this matters:** The metrics service has methods `recordPaymentEvent` and `recordBookingEvent`, but neither the payment service nor the booking service calls them. Payment and booking metrics are never recorded.
- **Question:** Should the payment webhook handler call `recordPaymentEvent` and the booking confirmation/rejection call `recordBookingEvent`?

#### Q59. Alert webhook URL is configured but never used

- **Where:** `backend/.env.example` (`ALERT_WEBHOOK_URL`), `backend/src/infra/alerting.service.ts`
- **Why this matters:** The env example includes `ALERT_WEBHOOK_URL` (Slack webhook), but the alerting service only emits structured logs. There is no HTTP call to the webhook URL. The `registerHandler` hook exists but is never wired to a Slack/webhook handler.
- **Question:** Is the Slack webhook integration planned? Should the alerting service include a default webhook handler?

### 10. Code Quality & Duplication

#### Q60. Icon component is duplicated across four frontend files

- **Where:** `frontend/src/app/page.tsx`, `frontend/src/app/login/page.tsx`, `frontend/src/app/verify/page.tsx`, `frontend/src/app/chat/page.tsx`
- **Why this matters:** Each page defines its own `Icon` component with inline SVG paths. The implementations are similar but not identical (different icon sets per page). This is significant duplication that makes icon changes error-prone.
- **Question:** Should the Icon component be extracted to a shared component? Is there a reason for keeping icons inline per page?

#### Q61. Validation helper functions are duplicated across all route files

- **Where:** All `*.routes.ts` files in `backend/src/modules/`
- **Why this matters:** `requireString`, `requirePositiveInt`, `requireDate`, and similar validation helpers are copy-pasted into every route file. Changes to validation logic must be replicated across 10+ files.
- **Question:** Should validation helpers be extracted to a shared utility module?

#### Q62. Service factory functions are called at module scope in route files

- **Where:** All `*.routes.ts` files (e.g., `const paymentService = createPaymentService()`)
- **Why this matters:** Each route file calls `createXxxService()` at module load time, creating singleton service instances. This means services (and their dependencies like idempotency service, state machine) are instantiated eagerly. This makes testing harder and creates hidden coupling.
- **Question:** Is eager service instantiation intentional? Should services be created per-request or use dependency injection?

#### Q63. Multiple `Booking` type definitions across modules

- **Where:** `backend/src/modules/booking/booking.service.ts`, `backend/src/modules/admin-ops/admin-ops.service.ts`, `backend/src/modules/payment/payment.service.ts`
- **Why this matters:** Each module defines its own `Booking` interface with slightly different fields. The booking service's `Booking` has `status: BookingState`, while admin-ops has `status: string`. There is no shared type definition.
- **Question:** Should there be a shared types module for cross-cutting domain types like `Booking`, `Payment`, `Quote`?


### 11. Possible Bugs

#### Q64. Inventory filter queries produce broken SQL

- **Where:** `backend/src/modules/inventory/inventory.service.ts`, `listSuppliers`, `listServices`, `listLocations`
- **Why this matters:** The filter builder uses JavaScript template literals: `conditions.push(\`type = ${params.length}\`)`. When `params.length` is `1`, this produces the SQL string `type = 1` (a literal number comparison), not `type = $1` (a parameterized placeholder). The filter value is pushed to `params` but the query never references it with `$N` syntax. This means all filter queries are broken — they compare columns to literal integers instead of the provided filter values.
- **Question:** Can you confirm this is a bug? The correct code should be `conditions.push(\`type = $${params.length}\`)` (with escaped dollar sign to produce `$1` in the SQL).

#### Q65. Quote immutability trigger blocks quote expiry updates

- **Where:** `backend/src/db/migrations/001_initial-schema.ts` (trigger), `backend/src/modules/quote/quote.service.ts` (`checkExpiry`)
- **Why this matters:** As noted in Q13, the trigger prevents ALL updates on the quotes table, but `checkExpiry` attempts to UPDATE the status to EXPIRED. This would raise a PostgreSQL exception at runtime. Quote expiry is non-functional as implemented.
- **Question:** Is this a known issue? The trigger should either be removed, or modified to allow status transitions (e.g., only prevent updates to amount/currency fields).

#### Q66. Payment service references `PAYMENT_PROVIDER` and `PAYMENT_WEBHOOK_SECRET` env vars, but `.env.example` uses different names

- **Where:** `backend/src/modules/payment/payment.service.ts` (`PAYMENT_PROVIDER`, `PAYMENT_WEBHOOK_SECRET`, `PAYMENT_CHECKOUT_BASE_URL`), `backend/.env.example` (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`)
- **Why this matters:** The payment service reads `PAYMENT_PROVIDER`, `PAYMENT_WEBHOOK_SECRET`, and `PAYMENT_CHECKOUT_BASE_URL` from environment variables, but the `.env.example` file defines `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`. A developer following the `.env.example` would not set the variables the code actually reads.
- **Question:** Which variable names are canonical? Should the code or the `.env.example` be updated to match?

#### Q67. The `bookings` table default status doesn't match the payment flow

- **Where:** `backend/src/db/migrations/001_initial-schema.ts` (default: `BOOKING_PENDING_MANUAL_CONFIRMATION`), `backend/src/modules/payment/payment.service.ts` (inserts with `PAYMENT_PENDING`)
- **Why this matters:** The migration sets the default booking status to `BOOKING_PENDING_MANUAL_CONFIRMATION`, but the payment service explicitly inserts bookings with `PAYMENT_PENDING`. If any code path relies on the default, it would create bookings in the wrong initial state.
- **Question:** Should the default be `PAYMENT_PENDING` to match the actual first state in the payment flow, or is the default only used for direct admin-created bookings?

#### Q68. `timingSafeEqual` will throw if signature lengths don't match

- **Where:** `backend/src/modules/payment/payment.service.ts`, `validateSignature` method
- **Why this matters:** `crypto.timingSafeEqual` throws a `RangeError` if the two buffers have different lengths. If the incoming signature has a different length than the expected HMAC (e.g., it's not a valid hex string, or is truncated), the function will throw an unhandled error instead of returning false.
- **Question:** Should the signature validation catch length mismatches and return false instead of throwing?

#### Q69. The `checkExpiry` on quote GET creates a double-query

- **Where:** `backend/src/modules/quote/quote.routes.ts` (GET /quote/:id)
- **Why this matters:** The route first calls `checkExpiry(quoteId)` which queries the quote, then calls `getQuote(quoteId)` which queries the quote again. This is two database round-trips for every quote read.
- **Question:** Should `checkExpiry` return the quote object to avoid the redundant second query?

### 12. Missing Decisions / Open Design Gaps

#### Q70. No user profile or account management

- **Where:** Database schema, backend modules
- **Why this matters:** The `users` table has only `id`, `email`, `created_at`. There is no name, phone, address, or preferences. The frontend shows "Ananya Sharma" and "Premium Member" as hardcoded values. Travel bookings typically require passenger details (name, passport, etc.).
- **Question:** When and how will user profile data be collected? Is there a plan for a profile module?

#### Q71. No mechanism for the actual refund execution

- **Where:** `backend/src/modules/booking/booking.service.ts`
- **Why this matters:** The rejection flow transitions bookings to `REFUND_PENDING`, but there is no service or endpoint that actually processes the refund with the payment provider (Razorpay/Stripe refund API). The state machine has `REFUND_PENDING → REFUNDED`, but nothing triggers that transition.
- **Question:** Is refund processing planned? Will it be a manual admin action or an automated integration with the payment provider's refund API?

#### Q72. No supplier confirmation workflow implementation

- **Where:** State machine (`BOOKING_PENDING_MANUAL_CONFIRMATION → SUPPLIER_CONFIRMATION_PENDING → BOOKING_CONFIRMED`)
- **Why this matters:** The state machine defines a `SUPPLIER_CONFIRMATION_PENDING` state with an `admin_forward` trigger, but there is no endpoint or service method to forward a booking to a supplier or to record supplier confirmation. The booking routes only have confirm and reject.
- **Question:** How will the supplier confirmation flow work? Is it a manual process tracked outside the system, or will there be API endpoints for it?

#### Q73. No cancellation flow initiated by the user

- **Where:** State machine, booking routes
- **Why this matters:** The state machine supports `CANCEL_REQUESTED` but it can only be triggered by admin rejection. There is no endpoint for a user to request cancellation of their own booking.
- **Question:** Can users cancel their own bookings? If so, from which states and through which endpoint?

#### Q74. No search or discovery endpoints for the frontend

- **Where:** Backend modules
- **Why this matters:** The frontend landing page shows destination cards and a search form, but there are no backend endpoints for searching destinations, browsing services by location, or discovering available packages. The inventory module has CRUD but no search/browse API.
- **Question:** How will users discover available destinations and services? Is there a planned search/browse API?

#### Q75. No webhook retry mechanism from the payment provider side

- **Where:** `backend/src/modules/payment/payment.service.ts`
- **Why this matters:** The design states "webhook-only payment truth," but if the webhook endpoint returns an error (e.g., database is down), the payment provider needs to retry. The current implementation returns 200 on success and lets errors propagate as 500s. There is no documentation of expected retry behavior from Razorpay/Stripe.
- **Question:** Is the payment provider configured to retry failed webhook deliveries? What is the expected retry schedule?

#### Q76. No graceful shutdown for the alerting service interval

- **Where:** `backend/src/index.ts`
- **Why this matters:** The alerting service starts periodic checks with `setInterval`, but the graceful shutdown handler (`SIGTERM`, `SIGINT`) in `index.ts` calls `pool.end()` but does not call `alerting.stopPeriodicChecks()`. The interval could fire after the database pool is closed, causing errors.
- **Question:** Should the shutdown handler stop the alerting service's periodic checks before closing the database pool?

#### Q77. No health check for database connectivity

- **Where:** `backend/src/index.ts` (GET /health)
- **Why this matters:** The health endpoint returns `{ status: 'ok' }` unconditionally. It does not check database connectivity. A deployment could report healthy while the database is unreachable.
- **Question:** Should the health check verify database connectivity (e.g., `SELECT 1`)?

#### Q78. Geoapify and Aviationstack APIs referenced in ENV.txt but not used anywhere

- **Where:** `ENV.txt`
- **Why this matters:** The file contains API keys for Geoapify (places) and Aviationstack (flights), but neither service is referenced in any backend module, frontend code, or configuration file.
- **Question:** Are these APIs planned for future integration (e.g., location search, flight pricing)? Should the keys be removed from version control regardless?

---

## Suggested Answer Tags

Use these tags consistently when answering:

| Tag | Meaning |
|---|---|
| `verified` | Intended behavior, no change needed |
| `partial` | Partially addressed, needs follow-up |
| `blocked` | Cannot address now due to external dependency |
| `deferred` | Acknowledged, will address later |
| `out-of-scope` | Not relevant to current phase |
| `caveat` | Accepted with known limitation |
