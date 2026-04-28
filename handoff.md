#  AI TRAVEL PLATFORM — L4 ENGINEERING HANDOFF DOC

---

# 0. DEFINITIONS

```txt
Package = user-selected combination of services (draft state)
Quote = immutable priced snapshot of a package
Booking = confirmed transaction after payment
Service = hotel / activity / transfer
Option = specific variant (room type, activity slot)
```

---

# 1. SYSTEM ARCHITECTURE

## 1.1 Final Architecture

```txt
Client (Next.js)
    ↓
Cloudflare CDN (Pages)
    ↓
Cloudflare Worker (API Gateway)
    ↓
Core Backend (Node.js Modular Monolith)
    ↓
PostgreSQL

Async:
Cloudflare Queues → Workers

Storage:
Cloudflare R2
```

---

## 1.2 Backend Design Principle

```txt
- Modular monolith (NOT microservices)
- Domain-based modules
- Strong transactional boundaries
- Async for non-critical operations
```

---

# 2. DOMAIN MODULES (FINAL)

## 2.1 Auth

* Email OTP login
* JWT access tokens
* Refresh tokens

---

## 2.2 Inventory

* Suppliers
* Services
* Options
* Pricing
* Availability
* Policies

---

## 2.3 Package

* Draft builder
* Editable structure

---

## 2.4 Quote

* Immutable snapshot
* Expiry logic
* Pricing engine

---

## 2.5 Payment

* Session creation
* Webhook validation
* Ledger entry

---

## 2.6 Booking

* State machine
* Supplier coordination
* Manual confirmation

---

## 2.7 Documents

* Invoice
* Itinerary
* Voucher

---

## 2.8 Notifications

* Email
* SMS (optional)

---

## 2.9 Admin Ops

* Booking queue
* Failure handling
* Supplier actions

---

## 2.10 AI Gateway

* Intent parsing
* Itinerary generation
* Content enrichment

---

# 3. STATE MACHINE (STRICT)

## 3.1 States

```txt
DRAFT_PACKAGE
QUOTE_GENERATED
QUOTE_EXPIRED
PAYMENT_PENDING
PAYMENT_FAILED
PAYMENT_PAID
BOOKING_PENDING_MANUAL_CONFIRMATION
SUPPLIER_CONFIRMATION_PENDING
BOOKING_CONFIRMED
DOCUMENTS_GENERATING
DOCUMENTS_GENERATED
CUSTOMER_NOTIFIED
CANCEL_REQUESTED
CANCELLED
REFUND_PENDING
REFUNDED
FAILED
```

---

## 3.2 Transition Table

| From            | To              | Trigger       |
| --------------- | --------------- | ------------- |
| DRAFT           | QUOTE_GENERATED | quote created |
| QUOTE_GENERATED | PAYMENT_PENDING | checkout      |
| PAYMENT_PENDING | PAYMENT_PAID    | webhook       |
| PAYMENT_PAID    | BOOKING_PENDING | system        |
| BOOKING_PENDING | CONFIRMED       | admin         |
| CONFIRMED       | DOC_GEN         | system        |
| DOC_GEN         | DOC_DONE        | worker        |

---

## 3.3 Rule

```txt
- No direct state mutation
- Only transition functions allowed
- Every transition logged
```

---

# 4. DATABASE — FINAL DESIGN

## 4.1 USERS

```sql
users (
  id UUID PK,
  email TEXT UNIQUE,
  created_at TIMESTAMP
)
```

---

## 4.2 INVENTORY (NORMALIZED)

```sql
suppliers (
  id UUID PK,
  name TEXT,
  type TEXT,
  metadata JSONB
)

locations (
  id UUID PK,
  city TEXT,
  country TEXT,
  lat NUMERIC,
  lng NUMERIC
)

services (
  id UUID PK,
  supplier_id UUID,
  type TEXT,
  location_id UUID,
  name TEXT,
  metadata JSONB
)

service_options (
  id UUID PK,
  service_id UUID,
  name TEXT,
  capacity INT,
  metadata JSONB
)

service_prices (
  id UUID PK,
  option_id UUID,
  price NUMERIC,
  currency TEXT,
  valid_from DATE,
  valid_to DATE
)

service_availability (
  id UUID PK,
  option_id UUID,
  date DATE,
  available BOOLEAN
)

service_policies (
  id UUID PK,
  service_id UUID,
  cancellation_policy TEXT,
  refund_rules TEXT
)
```

---

## 4.3 PACKAGES

```sql
packages (
  id UUID PK,
  user_id UUID,
  status TEXT,
  created_at TIMESTAMP
)

package_items (
  id UUID PK,
  package_id UUID,
  option_id UUID,
  quantity INT,
  selected_date DATE
)
```

---

## 4.4 QUOTES (CRITICAL)

```sql
quotes (
  id UUID PK,
  package_id UUID,
  currency TEXT,
  base_amount NUMERIC,
  tax_amount NUMERIC,
  markup_amount NUMERIC,
  fee_amount NUMERIC,
  discount_amount NUMERIC,
  final_amount NUMERIC,
  valid_until TIMESTAMP,
  status TEXT,
  created_at TIMESTAMP
)

quote_items (
  id UUID PK,
  quote_id UUID,
  service_snapshot JSONB
)

quote_events (
  id UUID PK,
  quote_id UUID,
  event TEXT,
  created_at TIMESTAMP
)
```

---

## 4.5 PAYMENTS

```sql
payments (
  id UUID PK,
  quote_id UUID,
  provider TEXT,
  provider_ref TEXT,
  amount NUMERIC,
  status TEXT,
  created_at TIMESTAMP
)

payment_events (
  id UUID PK,
  payment_id UUID,
  payload JSONB
)
```

---

## 4.6 BOOKINGS

```sql
bookings (
  id UUID PK,
  quote_id UUID,
  status TEXT,
  created_at TIMESTAMP
)

booking_items (
  id UUID PK,
  booking_id UUID,
  snapshot JSONB
)

booking_events (
  id UUID PK,
  booking_id UUID,
  event TEXT,
  created_at TIMESTAMP
)
```

---

## 4.7 DOCUMENTS

```sql
documents (
  id UUID PK,
  booking_id UUID,
  type TEXT,
  file_url TEXT,
  status TEXT
)

document_jobs (
  id UUID PK,
  booking_id UUID,
  status TEXT
)
```

---

## 4.8 IDEMPOTENCY

```sql
idempotency_keys (
  key TEXT PK,
  operation TEXT,
  request_hash TEXT,
  response JSONB,
  status TEXT,
  created_at TIMESTAMP
)
```

---

## 4.9 AUDIT

```sql
audit_logs (
  id UUID PK,
  actor TEXT,
  action TEXT,
  entity TEXT,
  entity_id UUID,
  metadata JSONB,
  created_at TIMESTAMP
)
```

---

# 5. API CONTRACT (L4 LEVEL)

## 5.1 AUTH

```http
POST /auth/login
BODY:
{
  "email": "user@email.com"
}

POST /auth/verify
{
  "email": "...",
  "otp": "123456"
}

RESPONSE:
{
  "access_token": "...",
  "refresh_token": "..."
}
```

---

## 5.2 PACKAGE

```http
POST /package
{
  "destination": "Bali",
  "nights": 5,
  "people": 2
}
```

---

## 5.3 QUOTE

```http
POST /quote/generate
{
  "package_id": "uuid"
}

RESPONSE:
{
  "quote_id": "...",
  "final_amount": 82000,
  "valid_until": "timestamp"
}
```

---

## 5.4 PAYMENT

```http
POST /payment/session
{
  "quote_id": "uuid"
}

RESPONSE:
{
  "checkout_url": "..."
}
```

---

## 5.5 WEBHOOK

```http
POST /webhook/payment

HEADERS:
x-signature

BODY:
provider payload
```

---

## 5.6 BOOKING

```http
POST /booking/confirm
{
  "quote_id": "uuid"
}
```

---

# 6. PAYMENT FLOW (REAL)

```txt
1. Create payment session
2. Redirect user
3. Receive webhook
4. Validate signature
5. Check idempotency
6. Update payment
7. Create booking
```

---

# 7. BOOKING FLOW

```txt
Payment success
→ Create booking
→ Insert booking items snapshot
→ Set status: PENDING_CONFIRMATION
→ Admin resolves
→ Confirm
```

---

# 8. DOCUMENT SYSTEM

```txt
Trigger: booking confirmed

Queue job:
→ generate invoice
→ generate itinerary
→ upload to R2
→ update DB
→ notify user
```

---

# 9. IDEMPOTENCY RULES

Required for:

```txt
payment/session
webhook
booking/create
document/generate
notifications
```

---

# 10. RETRY STRATEGY

```txt
Webhook retry: exponential backoff
External API retry: 3 attempts
Queue retry: max 5
Dead-letter queue after failure
```

---

# 11. ADMIN OPS

Required dashboards:

```txt
Pending bookings
Failed payments
Quote expiry
Supplier pending
Document failures
Refund requests
```

---

# 12. AI USAGE

Allowed:

```txt
intent parsing
itinerary generation
SEO content
recommendations
```

Forbidden:

```txt
pricing
availability
booking confirmation
```

---

# 13. DEPLOYMENT

```txt
Frontend → Cloudflare Pages
Workers → API Gateway
Backend → container (Railway / AWS / Fly)
DB → managed Postgres
```

---

# 14. OBSERVABILITY

```txt
Logs: structured JSON
Metrics:
  - request latency
  - payment success rate
  - booking success rate

Alerts:
  - webhook failure
  - booking stuck
  - queue backlog
```

---

# 15. NON-NEGOTIABLE RULES

```txt
1. Quote is immutable
2. Booking uses state machine
3. Payment only via webhook truth
4. Everything idempotent
5. Admin-first ops
6. AI is assistive only
```

---