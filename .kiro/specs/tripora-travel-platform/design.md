# Design Document — Tripora AI Travel Platform

## Overview

Tripora is a full-stack AI-powered travel planning platform. Users interact with a conversational AI assistant to describe their ideal trip. The system builds a personalized itinerary, generates an immutable quote, processes payment via webhook-only truth, confirms bookings through an admin-first workflow, generates travel documents asynchronously, and notifies the customer.

### Key Design Decisions

| Decision | Rationale |
|---|---|
| Modular monolith (NOT microservices) | Strong transactional boundaries, simpler deployment, domain isolation via modules |
| Strict booking state machine (17 states) | Prevents invalid booking states; every transition is logged and auditable |
| Immutable quotes | Price integrity — once generated, a quote never changes |
| Webhook-only payment truth | Client-side confirmation is unreliable; the payment provider webhook is the sole source of truth |
| Admin-first booking confirmation | Supplier coordination must be verified by a human before customer notification |
| Idempotency on all critical ops | Network retries and duplicate webhooks must not produce inconsistent data |
| AI is assistive only | AI handles intent parsing, itinerary generation, and recommendations — never pricing, availability, or booking confirmation |
| Queue-based document generation | Decouples document creation from the booking confirmation path; retries with exponential backoff |

### Non-Negotiable Rules

1. Quote is immutable
2. Booking uses state machine
3. Payment only via webhook truth
4. Everything idempotent
5. Admin-first ops
6. AI is assistive only

---

## Architecture

### System Architecture Diagram

```mermaid
graph TB
    subgraph Client
        FE[Next.js Frontend]
    end

    subgraph Cloudflare Edge
        CDN[Cloudflare Pages CDN]
        GW[Cloudflare Worker<br/>API Gateway]
        Q[Cloudflare Queues]
        R2[Cloudflare R2<br/>File Storage]
    end

    subgraph Backend Runtime
        MM[Node.js Modular Monolith]
    end

    subgraph Data
        PG[(PostgreSQL)]
    end

    subgraph External
        PP[Payment Provider<br/>Razorpay / Stripe]
        AI[AI Provider<br/>OpenAI / Anthropic]
        EM[Email Provider<br/>Resend]
    end

    FE --> CDN
    CDN --> GW
    GW --> MM
    MM --> PG
    MM --> Q
    MM --> R2
    MM --> PP
    MM --> AI
    MM --> EM
    Q --> MM
    PP -->|Webhook| GW
    GW -->|Webhook| MM
```

### Request Flow

```mermaid
sequenceDiagram
    participant U as User Browser
    participant CF as Cloudflare Pages
    participant GW as API Gateway Worker
    participant BE as Backend Monolith
    participant DB as PostgreSQL

    U->>CF: GET /
    CF-->>U: Static HTML/JS

    U->>GW: POST /api/auth/login
    GW->>BE: Forward + metadata
    BE->>DB: Store OTP
    BE-->>GW: { success: true }
    GW-->>U: 200 OK

    U->>GW: POST /api/auth/verify
    GW->>BE: Forward
    BE->>DB: Validate OTP
    BE-->>GW: { access_token, refresh_token }
    GW-->>U: 200 OK + tokens

    U->>GW: POST /api/package (JWT)
    GW->>GW: Validate JWT
    GW->>BE: Forward + request metadata
    BE->>DB: INSERT package
    BE-->>GW: { package_id }
    GW-->>U: 201 Created
```

### Booking Lifecycle Flow

```mermaid
stateDiagram-v2
    [*] --> DRAFT_PACKAGE
    DRAFT_PACKAGE --> QUOTE_GENERATED: quote created
    QUOTE_GENERATED --> QUOTE_EXPIRED: valid_until passed
    QUOTE_GENERATED --> PAYMENT_PENDING: checkout initiated
    PAYMENT_PENDING --> PAYMENT_PAID: webhook success
    PAYMENT_PENDING --> PAYMENT_FAILED: webhook failure
    PAYMENT_PAID --> BOOKING_PENDING_MANUAL_CONFIRMATION: system auto
    BOOKING_PENDING_MANUAL_CONFIRMATION --> SUPPLIER_CONFIRMATION_PENDING: admin action
    BOOKING_PENDING_MANUAL_CONFIRMATION --> BOOKING_CONFIRMED: admin confirms
    BOOKING_PENDING_MANUAL_CONFIRMATION --> CANCEL_REQUESTED: admin rejects
    SUPPLIER_CONFIRMATION_PENDING --> BOOKING_CONFIRMED: supplier confirms
    BOOKING_CONFIRMED --> DOCUMENTS_GENERATING: system auto
    DOCUMENTS_GENERATING --> DOCUMENTS_GENERATED: worker completes
    DOCUMENTS_GENERATING --> FAILED: max retries exceeded
    DOCUMENTS_GENERATED --> CUSTOMER_NOTIFIED: notification sent
    CANCEL_REQUESTED --> CANCELLED: cancellation processed
    CANCEL_REQUESTED --> REFUND_PENDING: refund initiated
    REFUND_PENDING --> REFUNDED: refund completed
    PAYMENT_FAILED --> [*]
    CUSTOMER_NOTIFIED --> [*]
    REFUNDED --> [*]
    FAILED --> [*]
    CANCELLED --> [*]
```

---

## Components and Interfaces

### Module Dependency Diagram

```mermaid
graph LR
    subgraph Frontend
        LP[Landing Page]
        CI[Chat Interface]
    end

    subgraph API Gateway
        GW[Cloudflare Worker]
    end

    subgraph Backend Modules
        AUTH[Auth]
        INV[Inventory]
        PKG[Package]
        QT[Quote]
        PAY[Payment]
        BK[Booking]
        DOC[Documents]
        NTF[Notifications]
        ADM[Admin Ops]
        AIG[AI Gateway]
    end

    LP --> GW
    CI --> GW
    GW --> AUTH
    GW --> PKG
    GW --> QT
    GW --> PAY
    GW --> BK
    GW --> ADM
    GW --> AIG

    PKG --> INV
    QT --> PKG
    QT --> INV
    PAY --> QT
    BK --> PAY
    BK --> QT
    DOC --> BK
    NTF --> DOC
    ADM --> BK
    ADM --> PAY
    ADM --> QT
    ADM --> DOC
    AIG --> INV
```

### Module Interfaces

#### Auth Module

```typescript
// POST /auth/login
interface LoginRequest {
  email: string;
}
interface LoginResponse {
  success: boolean;
  message: string;
}

// POST /auth/verify
interface VerifyRequest {
  email: string;
  otp: string;
}
interface VerifyResponse {
  access_token: string;
  refresh_token: string;
}

// POST /auth/refresh
interface RefreshRequest {
  refresh_token: string;
}
interface RefreshResponse {
  access_token: string;
}

// Internal
interface AuthService {
  sendOtp(email: string): Promise<LoginResponse>;
  verifyOtp(email: string, otp: string): Promise<VerifyResponse>;
  refreshToken(refreshToken: string): Promise<RefreshResponse>;
  validateJwt(token: string): Promise<JwtPayload>;
}
```

#### Inventory Module

```typescript
interface InventoryService {
  // Suppliers
  createSupplier(data: CreateSupplierDto): Promise<Supplier>;
  getSupplier(id: string): Promise<Supplier>;
  listSuppliers(filters: SupplierFilters): Promise<Supplier[]>;

  // Services
  createService(data: CreateServiceDto): Promise<Service>;
  getService(id: string): Promise<Service>;
  listServices(filters: ServiceFilters): Promise<Service[]>;

  // Options
  createOption(data: CreateOptionDto): Promise<ServiceOption>;
  getOption(id: string): Promise<ServiceOption>;
  listOptions(serviceId: string): Promise<ServiceOption[]>;

  // Pricing
  setPrice(data: SetPriceDto): Promise<ServicePrice>;
  getPrice(optionId: string, date: Date): Promise<ServicePrice | null>;

  // Availability
  setAvailability(data: SetAvailabilityDto): Promise<ServiceAvailability>;
  checkAvailability(optionId: string, date: Date): Promise<boolean>;

  // Policies
  setPolicy(data: SetPolicyDto): Promise<ServicePolicy>;
  getPolicy(serviceId: string): Promise<ServicePolicy>;

  // Locations
  createLocation(data: CreateLocationDto): Promise<Location>;
  listLocations(filters: LocationFilters): Promise<Location[]>;
}
```

#### Package Module

```typescript
// POST /package
interface CreatePackageRequest {
  destination: string;
  nights: number;
  people: number;
}
interface CreatePackageResponse {
  package_id: string;
}

interface PackageService {
  createPackage(userId: string, data: CreatePackageRequest): Promise<CreatePackageResponse>;
  addItem(packageId: string, data: AddItemDto): Promise<PackageItem>;
  removeItem(packageId: string, itemId: string): Promise<void>;
  getPackage(packageId: string): Promise<Package>;
  getPackageItems(packageId: string): Promise<PackageItem[]>;
}
```

#### Quote Module

```typescript
// POST /quote/generate
interface GenerateQuoteRequest {
  package_id: string;
}
interface GenerateQuoteResponse {
  quote_id: string;
  final_amount: number;
  valid_until: string; // ISO 8601
}

interface QuoteService {
  generateQuote(data: GenerateQuoteRequest): Promise<GenerateQuoteResponse>;
  getQuote(quoteId: string): Promise<Quote>;
  checkExpiry(quoteId: string): Promise<boolean>;
  serializeQuote(quote: Quote): string;
  deserializeQuote(json: string): Quote;
}

interface Quote {
  id: string;
  package_id: string;
  currency: string;
  base_amount: number;
  tax_amount: number;
  markup_amount: number;
  fee_amount: number;
  discount_amount: number;
  final_amount: number;
  valid_until: Date;
  status: 'ACTIVE' | 'EXPIRED';
  created_at: Date;
}
```

#### Payment Module

```typescript
// POST /payment/session
interface CreatePaymentSessionRequest {
  quote_id: string;
}
interface CreatePaymentSessionResponse {
  checkout_url: string;
}

// POST /webhook/payment
interface PaymentWebhookHeaders {
  'x-signature': string;
}

interface PaymentService {
  createSession(data: CreatePaymentSessionRequest, idempotencyKey: string): Promise<CreatePaymentSessionResponse>;
  processWebhook(signature: string, payload: unknown, idempotencyKey: string): Promise<void>;
  getPayment(paymentId: string): Promise<Payment>;
  validateSignature(signature: string, payload: unknown): boolean;
}
```

#### Booking Module

```typescript
// POST /booking/confirm (Admin)
interface ConfirmBookingRequest {
  booking_id: string;
}

interface BookingService {
  createBooking(quoteId: string, idempotencyKey: string): Promise<Booking>;
  confirmBooking(bookingId: string, adminId: string): Promise<Booking>;
  rejectBooking(bookingId: string, adminId: string, reason: string): Promise<Booking>;
  getBooking(bookingId: string): Promise<Booking>;
  transition(bookingId: string, toState: BookingState, trigger: string): Promise<Booking>;
}

type BookingState =
  | 'DRAFT_PACKAGE'
  | 'QUOTE_GENERATED'
  | 'QUOTE_EXPIRED'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_FAILED'
  | 'PAYMENT_PAID'
  | 'BOOKING_PENDING_MANUAL_CONFIRMATION'
  | 'SUPPLIER_CONFIRMATION_PENDING'
  | 'BOOKING_CONFIRMED'
  | 'DOCUMENTS_GENERATING'
  | 'DOCUMENTS_GENERATED'
  | 'CUSTOMER_NOTIFIED'
  | 'CANCEL_REQUESTED'
  | 'CANCELLED'
  | 'REFUND_PENDING'
  | 'REFUNDED'
  | 'FAILED';
```

#### Document Module

```typescript
interface DocumentService {
  enqueueGeneration(bookingId: string, idempotencyKey: string): Promise<void>;
  generateDocuments(bookingId: string): Promise<DocumentResult[]>;
  uploadToR2(document: Buffer, key: string): Promise<string>; // returns URL
  getDocuments(bookingId: string): Promise<Document[]>;
}

interface DocumentResult {
  type: 'invoice' | 'itinerary' | 'voucher';
  file_url: string;
  status: 'generated' | 'failed';
}
```

#### Notification Module

```typescript
interface NotificationService {
  sendBookingDocuments(bookingId: string, userId: string, idempotencyKey: string): Promise<void>;
  sendEmail(to: string, subject: string, body: string, attachments: string[]): Promise<void>;
}
```

#### Admin Ops Module

```typescript
interface AdminOpsService {
  getPendingBookings(): Promise<Booking[]>;
  getFailedPayments(): Promise<Payment[]>;
  getExpiredQuotes(): Promise<Quote[]>;
  getSupplierPending(): Promise<Booking[]>;
  getDocumentFailures(): Promise<DocumentJob[]>;
  getRefundRequests(): Promise<Booking[]>;
}
```

#### AI Gateway Module

```typescript
interface AIGatewayService {
  parseIntent(message: string, conversationHistory: ChatMessage[]): Promise<TripIntent>;
  generateItinerary(intent: TripIntent): Promise<Itinerary>;
  enrichContent(destination: string): Promise<ContentEnrichment>;
  getRecommendations(preferences: UserPreferences): Promise<Recommendation[]>;
}

interface TripIntent {
  destination: string | null;
  dates: { start: string; end: string } | null;
  nights: number | null;
  people: number | null;
  budget: { min: number; max: number; currency: string } | null;
  preferences: string[];
  travel_style: string[];
}

interface Itinerary {
  destination: string;
  duration: { nights: number; days: number };
  travelers: number;
  highlights: string[];
  estimated_budget: number;
  trip_type: string[];
  days: ItineraryDay[];
}

interface ItineraryDay {
  day_number: number;
  title: string;
  description: string;
  activities: Activity[];
  image_url: string;
}
```

#### API Gateway (Cloudflare Worker)

```typescript
interface GatewayMiddleware {
  validateJwt(request: Request): Promise<JwtPayload | null>;
  attachMetadata(request: Request): Request; // adds request_id, timestamp, client_ip
  routeRequest(request: Request): Promise<Response>;
  isPublicEndpoint(path: string): boolean;
}

// Public endpoints (no JWT required):
// POST /auth/login
// POST /auth/verify
// GET /landing (static data)
// POST /webhook/payment (signature-validated instead)
```

#### Idempotency Service (Cross-Cutting)

```typescript
interface IdempotencyService {
  check(key: string): Promise<IdempotencyRecord | null>;
  start(key: string, operation: string, requestHash: string): Promise<void>;
  complete(key: string, response: unknown): Promise<void>;
  fail(key: string): Promise<void>;
}

interface IdempotencyRecord {
  key: string;
  operation: string;
  request_hash: string;
  response: unknown;
  status: 'in_progress' | 'completed' | 'failed';
  created_at: Date;
}
```

#### State Machine Engine

```typescript
// Transition table — the single source of truth for allowed transitions
const TRANSITION_TABLE: Record<BookingState, { to: BookingState; trigger: string }[]> = {
  DRAFT_PACKAGE: [
    { to: 'QUOTE_GENERATED', trigger: 'quote_created' },
  ],
  QUOTE_GENERATED: [
    { to: 'QUOTE_EXPIRED', trigger: 'expiry_check' },
    { to: 'PAYMENT_PENDING', trigger: 'checkout_initiated' },
  ],
  QUOTE_EXPIRED: [],
  PAYMENT_PENDING: [
    { to: 'PAYMENT_PAID', trigger: 'webhook_success' },
    { to: 'PAYMENT_FAILED', trigger: 'webhook_failure' },
  ],
  PAYMENT_FAILED: [],
  PAYMENT_PAID: [
    { to: 'BOOKING_PENDING_MANUAL_CONFIRMATION', trigger: 'system_auto' },
  ],
  BOOKING_PENDING_MANUAL_CONFIRMATION: [
    { to: 'SUPPLIER_CONFIRMATION_PENDING', trigger: 'admin_forward' },
    { to: 'BOOKING_CONFIRMED', trigger: 'admin_confirm' },
    { to: 'CANCEL_REQUESTED', trigger: 'admin_reject' },
  ],
  SUPPLIER_CONFIRMATION_PENDING: [
    { to: 'BOOKING_CONFIRMED', trigger: 'supplier_confirm' },
  ],
  BOOKING_CONFIRMED: [
    { to: 'DOCUMENTS_GENERATING', trigger: 'system_auto' },
  ],
  DOCUMENTS_GENERATING: [
    { to: 'DOCUMENTS_GENERATED', trigger: 'worker_complete' },
    { to: 'FAILED', trigger: 'max_retries_exceeded' },
  ],
  DOCUMENTS_GENERATED: [
    { to: 'CUSTOMER_NOTIFIED', trigger: 'notification_sent' },
  ],
  CUSTOMER_NOTIFIED: [],
  CANCEL_REQUESTED: [
    { to: 'CANCELLED', trigger: 'cancellation_processed' },
    { to: 'REFUND_PENDING', trigger: 'refund_initiated' },
  ],
  CANCELLED: [],
  REFUND_PENDING: [
    { to: 'REFUNDED', trigger: 'refund_completed' },
  ],
  REFUNDED: [],
  FAILED: [],
};

interface StateMachineEngine {
  /**
   * Attempts a state transition. Returns the new state on success.
   * Throws InvalidTransitionError if the transition is not in the table.
   * Logs every transition as a booking_event.
   */
  transition(bookingId: string, fromState: BookingState, toState: BookingState, trigger: string): Promise<BookingState>;

  /**
   * Returns all valid next states from the current state.
   */
  validTransitions(currentState: BookingState): { to: BookingState; trigger: string }[];

  /**
   * Validates whether a transition from → to is allowed.
   */
  isValidTransition(from: BookingState, to: BookingState): boolean;
}
```

---

## Data Models

### Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ packages : creates
    users ||--o{ audit_logs : generates

    suppliers ||--o{ services : provides
    locations ||--o{ services : hosts
    services ||--o{ service_options : has
    services ||--o{ service_policies : governed_by
    service_options ||--o{ service_prices : priced_at
    service_options ||--o{ service_availability : available_on
    service_options ||--o{ package_items : selected_in

    packages ||--o{ package_items : contains
    packages ||--o{ quotes : priced_as

    quotes ||--o{ quote_items : snapshots
    quotes ||--o{ quote_events : logs
    quotes ||--o{ payments : paid_via

    payments ||--o{ payment_events : logs

    quotes ||--o{ bookings : confirmed_as
    bookings ||--o{ booking_items : contains
    bookings ||--o{ booking_events : logs
    bookings ||--o{ documents : generates
    bookings ||--o{ document_jobs : triggers

    users {
        uuid id PK
        text email UK
        timestamp created_at
    }

    suppliers {
        uuid id PK
        text name
        text type
        jsonb metadata
    }

    locations {
        uuid id PK
        text city
        text country
        numeric lat
        numeric lng
    }

    services {
        uuid id PK
        uuid supplier_id FK
        uuid location_id FK
        text type
        text name
        jsonb metadata
    }

    service_options {
        uuid id PK
        uuid service_id FK
        text name
        int capacity
        jsonb metadata
    }

    service_prices {
        uuid id PK
        uuid option_id FK
        numeric price
        text currency
        date valid_from
        date valid_to
    }

    service_availability {
        uuid id PK
        uuid option_id FK
        date date
        boolean available
    }

    service_policies {
        uuid id PK
        uuid service_id FK
        text cancellation_policy
        text refund_rules
    }

    packages {
        uuid id PK
        uuid user_id FK
        text status
        timestamp created_at
    }

    package_items {
        uuid id PK
        uuid package_id FK
        uuid option_id FK
        int quantity
        date selected_date
    }

    quotes {
        uuid id PK
        uuid package_id FK
        text currency
        numeric base_amount
        numeric tax_amount
        numeric markup_amount
        numeric fee_amount
        numeric discount_amount
        numeric final_amount
        timestamp valid_until
        text status
        timestamp created_at
    }

    quote_items {
        uuid id PK
        uuid quote_id FK
        jsonb service_snapshot
    }

    quote_events {
        uuid id PK
        uuid quote_id FK
        text event
        timestamp created_at
    }

    payments {
        uuid id PK
        uuid quote_id FK
        text provider
        text provider_ref
        numeric amount
        text status
        timestamp created_at
    }

    payment_events {
        uuid id PK
        uuid payment_id FK
        jsonb payload
    }

    bookings {
        uuid id PK
        uuid quote_id FK
        text status
        timestamp created_at
    }

    booking_items {
        uuid id PK
        uuid booking_id FK
        jsonb snapshot
    }

    booking_events {
        uuid id PK
        uuid booking_id FK
        text event
        timestamp created_at
    }

    documents {
        uuid id PK
        uuid booking_id FK
        text type
        text file_url
        text status
    }

    document_jobs {
        uuid id PK
        uuid booking_id FK
        text status
    }

    idempotency_keys {
        text key PK
        text operation
        text request_hash
        jsonb response
        text status
        timestamp created_at
    }

    audit_logs {
        uuid id PK
        text actor
        text action
        text entity
        uuid entity_id
        jsonb metadata
        timestamp created_at
    }
```

### Database Schema (22 Tables)

All tables use UUID primary keys, UTC timestamps, and enforce foreign key constraints as specified in the handoff document. The complete SQL schema:

```sql
-- Users
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Inventory
CREATE TABLE suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'
);

CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city TEXT NOT NULL,
  country TEXT NOT NULL,
  lat NUMERIC NOT NULL,
  lng NUMERIC NOT NULL
);

CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID NOT NULL REFERENCES suppliers(id),
  location_id UUID NOT NULL REFERENCES locations(id),
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'
);

CREATE TABLE service_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID NOT NULL REFERENCES services(id),
  name TEXT NOT NULL,
  capacity INT NOT NULL,
  metadata JSONB DEFAULT '{}'
);

CREATE TABLE service_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  option_id UUID NOT NULL REFERENCES service_options(id),
  price NUMERIC NOT NULL,
  currency TEXT NOT NULL,
  valid_from DATE NOT NULL,
  valid_to DATE NOT NULL
);

CREATE TABLE service_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  option_id UUID NOT NULL REFERENCES service_options(id),
  date DATE NOT NULL,
  available BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE service_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID NOT NULL REFERENCES services(id),
  cancellation_policy TEXT NOT NULL,
  refund_rules TEXT NOT NULL
);

-- Packages
CREATE TABLE packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE package_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID NOT NULL REFERENCES packages(id),
  option_id UUID NOT NULL REFERENCES service_options(id),
  quantity INT NOT NULL,
  selected_date DATE NOT NULL
);

-- Quotes
CREATE TABLE quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID NOT NULL REFERENCES packages(id),
  currency TEXT NOT NULL,
  base_amount NUMERIC NOT NULL,
  tax_amount NUMERIC NOT NULL,
  markup_amount NUMERIC NOT NULL,
  fee_amount NUMERIC NOT NULL,
  discount_amount NUMERIC NOT NULL,
  final_amount NUMERIC NOT NULL,
  valid_until TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE quote_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID NOT NULL REFERENCES quotes(id),
  service_snapshot JSONB NOT NULL
);

CREATE TABLE quote_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID NOT NULL REFERENCES quotes(id),
  event TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Payments
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID NOT NULL REFERENCES quotes(id),
  provider TEXT NOT NULL,
  provider_ref TEXT,
  amount NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES payments(id),
  payload JSONB NOT NULL
);

-- Bookings
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID NOT NULL REFERENCES quotes(id),
  status TEXT NOT NULL DEFAULT 'BOOKING_PENDING_MANUAL_CONFIRMATION',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE booking_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  snapshot JSONB NOT NULL
);

CREATE TABLE booking_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  event TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Documents
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  type TEXT NOT NULL,
  file_url TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING'
);

CREATE TABLE document_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  status TEXT NOT NULL DEFAULT 'QUEUED'
);

-- Idempotency
CREATE TABLE idempotency_keys (
  key TEXT PRIMARY KEY,
  operation TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  response JSONB,
  status TEXT NOT NULL DEFAULT 'in_progress',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Audit
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id UUID,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
```

### Key Data Integrity Rules

1. **Quote immutability**: No UPDATE statements are ever issued against the `quotes` table. Once a row is inserted, it is read-only. The application layer enforces this; a database trigger can provide defense-in-depth.
2. **State machine enforcement**: The `bookings.status` column is only updated through the `StateMachineEngine.transition()` function, which validates against the transition table before issuing the UPDATE.
3. **Idempotency**: Before any critical operation, the idempotency_keys table is checked. If a completed entry exists, the stored response is returned. If an in-progress entry exists, a 409 Conflict is returned.
4. **Foreign key cascade**: Deletes are restricted (not cascaded) to prevent accidental data loss. Soft deletes are preferred where applicable.
5. **UTC timestamps**: All `TIMESTAMP WITH TIME ZONE` columns store UTC values. The application layer converts to user-local time for display only.

