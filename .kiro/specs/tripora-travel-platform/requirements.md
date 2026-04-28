# Requirements Document

## Introduction

Tripora is a full-stack AI-powered travel planning platform. Users interact with an AI chat assistant to describe their ideal trip, and the system builds a personalized itinerary, generates an immutable quote, processes payment, confirms bookings through an admin-first workflow, generates travel documents, and notifies the customer. The architecture is a Next.js frontend served via Cloudflare Pages, a Cloudflare Worker API gateway, a Node.js modular monolith backend, and a managed PostgreSQL database. Async work (documents, notifications) flows through Cloudflare Queues, and files are stored in Cloudflare R2.

## Glossary

- **Platform**: The Tripora AI Travel Platform system as a whole
- **Frontend**: The Next.js client application served via Cloudflare Pages
- **API_Gateway**: The Cloudflare Worker that routes and authenticates requests between the Frontend and the Backend
- **Backend**: The Node.js modular monolith that contains all domain modules
- **Auth_Module**: The backend module responsible for email OTP login, JWT access tokens, and refresh tokens
- **Inventory_Module**: The backend module managing suppliers, services, options, pricing, availability, and policies
- **Package_Module**: The backend module for creating and editing draft travel packages
- **Quote_Module**: The backend module that generates immutable priced snapshots of packages
- **Payment_Module**: The backend module that creates payment sessions and processes webhook-driven payment events
- **Booking_Module**: The backend module that manages the booking state machine and admin-first confirmation
- **Document_Module**: The backend module that generates invoices, itineraries, and vouchers and stores them in R2
- **Notification_Module**: The backend module that sends email (and optionally SMS) notifications to users
- **Admin_Ops_Module**: The backend module providing dashboards for pending bookings, failed payments, quote expiry, supplier status, document failures, and refund requests
- **AI_Gateway_Module**: The backend module for intent parsing, itinerary generation, content enrichment, and recommendations
- **State_Machine**: The strict finite-state automaton governing booking lifecycle transitions
- **Package**: A user-selected combination of services in draft state
- **Quote**: An immutable priced snapshot of a Package with expiry
- **Booking**: A confirmed transaction created after successful payment
- **Service**: A hotel, activity, or transfer offered by a supplier
- **Option**: A specific variant of a Service (room type, activity slot)
- **Idempotency_Key**: A unique key ensuring that retried operations produce the same result
- **User**: A person who interacts with the Platform to plan and book travel
- **Admin**: An operator who confirms bookings, handles failures, and manages supplier coordination
- **Landing_Page**: The public-facing page with hero section, destination cards, features, how-it-works steps, and CTA
- **Chat_Interface**: The authenticated page with sidebar, AI chat area, itinerary panel, and cost summary

## Requirements

### Requirement 1: Email OTP Authentication

**User Story:** As a User, I want to log in with my email and a one-time password, so that I can securely access the Platform without managing a traditional password.

#### Acceptance Criteria

1. WHEN a User submits a valid email to the login endpoint, THE Auth_Module SHALL send a six-digit OTP to that email and return a success acknowledgment
2. WHEN a User submits a valid email and correct OTP to the verify endpoint, THE Auth_Module SHALL return a JWT access token and a refresh token
3. IF a User submits an incorrect OTP, THEN THE Auth_Module SHALL return an authentication error without revealing whether the email exists
4. IF a User submits an expired OTP, THEN THE Auth_Module SHALL return an expiration error and prompt the User to request a new OTP
5. WHEN a valid refresh token is presented, THE Auth_Module SHALL issue a new JWT access token without requiring re-authentication

### Requirement 2: API Gateway Request Routing

**User Story:** As a User, I want all my requests routed through a single gateway, so that authentication and rate limiting are handled consistently.

#### Acceptance Criteria

1. WHEN the API_Gateway receives an authenticated request, THE API_Gateway SHALL validate the JWT and forward the request to the Backend
2. IF the API_Gateway receives a request with an invalid or expired JWT, THEN THE API_Gateway SHALL return a 401 Unauthorized response
3. THE API_Gateway SHALL forward unauthenticated requests only to public endpoints (login, verify OTP, landing page data)
4. WHEN the API_Gateway forwards a request, THE API_Gateway SHALL attach structured request metadata (request ID, timestamp, client IP) for observability

### Requirement 3: Inventory Management

**User Story:** As an Admin, I want to manage suppliers, services, options, pricing, availability, and policies, so that the Platform has accurate travel inventory for Users to choose from.

#### Acceptance Criteria

1. THE Inventory_Module SHALL store suppliers with a unique identifier, name, type, and metadata
2. THE Inventory_Module SHALL store services linked to a supplier and a location, with a type, name, and metadata
3. THE Inventory_Module SHALL store service options linked to a service, each with a name, capacity, and metadata
4. THE Inventory_Module SHALL store service prices linked to an option, each with a price, currency, valid-from date, and valid-to date
5. THE Inventory_Module SHALL store service availability linked to an option, each with a date and an available flag
6. THE Inventory_Module SHALL store service policies linked to a service, each with a cancellation policy and refund rules
7. THE Inventory_Module SHALL store locations with a unique identifier, city, country, latitude, and longitude

### Requirement 4: Package Creation and Editing

**User Story:** As a User, I want to build a draft travel package by selecting services, so that I can customize my trip before committing to a price.

#### Acceptance Criteria

1. WHEN a User creates a new package with a destination, number of nights, and number of people, THE Package_Module SHALL create a Package in DRAFT status and return the Package identifier
2. WHEN a User adds a service option to a Package, THE Package_Module SHALL create a package item linking the option, quantity, and selected date to the Package
3. WHEN a User removes a service option from a Package, THE Package_Module SHALL delete the corresponding package item
4. WHILE a Package is in DRAFT status, THE Package_Module SHALL allow edits to the package items
5. IF a User attempts to edit a Package that is not in DRAFT status, THEN THE Package_Module SHALL reject the edit and return a status conflict error

### Requirement 5: Immutable Quote Generation

**User Story:** As a User, I want to generate a priced quote for my package, so that I know the exact cost before paying.

#### Acceptance Criteria

1. WHEN a User requests a quote for a valid Package, THE Quote_Module SHALL create an immutable Quote containing base amount, tax amount, markup amount, fee amount, discount amount, final amount, currency, and a valid-until timestamp
2. THE Quote_Module SHALL snapshot each service option's details into quote items as JSONB so that price changes do not affect the Quote
3. THE Quote_Module SHALL record a quote event for every Quote creation
4. IF a User requests a quote for a Package that has no items, THEN THE Quote_Module SHALL return a validation error
5. WHEN the valid-until timestamp of a Quote passes, THE Quote_Module SHALL transition the Quote status to EXPIRED
6. THE Quote_Module SHALL enforce immutability: no field of a Quote record SHALL be updated after creation
7. FOR ALL valid Quote objects, serializing a Quote to JSON then deserializing back to a Quote object SHALL produce an equivalent object (round-trip property)

### Requirement 6: State Machine for Booking Lifecycle

**User Story:** As a platform operator, I want all bookings to follow a strict state machine, so that no booking reaches an invalid state.

#### Acceptance Criteria

1. THE State_Machine SHALL support the following states: DRAFT_PACKAGE, QUOTE_GENERATED, QUOTE_EXPIRED, PAYMENT_PENDING, PAYMENT_FAILED, PAYMENT_PAID, BOOKING_PENDING_MANUAL_CONFIRMATION, SUPPLIER_CONFIRMATION_PENDING, BOOKING_CONFIRMED, DOCUMENTS_GENERATING, DOCUMENTS_GENERATED, CUSTOMER_NOTIFIED, CANCEL_REQUESTED, CANCELLED, REFUND_PENDING, REFUNDED, FAILED
2. THE State_Machine SHALL only allow transitions defined in the transition table: DRAFT to QUOTE_GENERATED, QUOTE_GENERATED to PAYMENT_PENDING, PAYMENT_PENDING to PAYMENT_PAID, PAYMENT_PAID to BOOKING_PENDING, BOOKING_PENDING to CONFIRMED, CONFIRMED to DOCUMENTS_GENERATING, DOCUMENTS_GENERATING to DOCUMENTS_GENERATED
3. IF a transition is attempted that is not in the transition table, THEN THE State_Machine SHALL reject the transition and return an invalid-transition error
4. WHEN a transition occurs, THE State_Machine SHALL log the transition as an event with the booking identifier, previous state, new state, trigger, and timestamp
5. THE State_Machine SHALL enforce that state changes occur only through transition functions, not through direct database updates
6. FOR ALL sequences of valid transitions applied to a booking, THE State_Machine SHALL produce a state that is reachable from the initial state through the transition table (reachability invariant)

### Requirement 7: Payment Processing

**User Story:** As a User, I want to pay for my quote securely, so that my booking can be confirmed.

#### Acceptance Criteria

1. WHEN a User requests a payment session for a valid, non-expired Quote, THE Payment_Module SHALL create a payment record, generate a checkout URL from the payment provider, and return the checkout URL
2. THE Payment_Module SHALL use an Idempotency_Key for payment session creation so that retried requests produce the same checkout URL
3. WHEN the payment provider sends a webhook, THE Payment_Module SHALL validate the webhook signature before processing
4. IF the webhook signature is invalid, THEN THE Payment_Module SHALL reject the webhook and return a 400 error
5. WHEN a valid payment webhook indicates success, THE Payment_Module SHALL update the payment status to PAID and record the payment event with the full provider payload
6. WHEN a valid payment webhook indicates failure, THE Payment_Module SHALL update the payment status to FAILED and record the payment event
7. THE Payment_Module SHALL treat the webhook as the sole source of truth for payment status; the Platform SHALL NOT rely on client-side payment confirmation
8. THE Payment_Module SHALL use an Idempotency_Key for webhook processing so that duplicate webhooks produce the same result

### Requirement 8: Booking Confirmation (Admin-First)

**User Story:** As an Admin, I want to manually confirm bookings after payment, so that supplier coordination is verified before the customer is notified.

#### Acceptance Criteria

1. WHEN a payment is marked as PAID, THE Booking_Module SHALL create a Booking in BOOKING_PENDING_MANUAL_CONFIRMATION status with a snapshot of all quote items
2. WHILE a Booking is in BOOKING_PENDING_MANUAL_CONFIRMATION status, THE Admin_Ops_Module SHALL display the Booking in the pending bookings dashboard
3. WHEN an Admin confirms a Booking, THE Booking_Module SHALL transition the Booking to BOOKING_CONFIRMED status and record a booking event
4. IF an Admin rejects a Booking, THEN THE Booking_Module SHALL transition the Booking to CANCEL_REQUESTED status and initiate the refund flow
5. THE Booking_Module SHALL use an Idempotency_Key for booking creation so that retried payment webhooks do not create duplicate bookings

### Requirement 9: Document Generation

**User Story:** As a User, I want to receive my invoice, itinerary, and vouchers after booking confirmation, so that I have all travel documents ready.

#### Acceptance Criteria

1. WHEN a Booking is confirmed, THE Document_Module SHALL enqueue a document generation job via Cloudflare Queues
2. WHEN a document generation job is processed, THE Document_Module SHALL generate an invoice, an itinerary, and voucher documents for the Booking
3. WHEN documents are generated, THE Document_Module SHALL upload the documents to Cloudflare R2 and store the file URLs in the documents table
4. WHEN all documents for a Booking are generated and stored, THE Document_Module SHALL transition the Booking to DOCUMENTS_GENERATED status
5. IF a document generation job fails, THEN THE Document_Module SHALL retry up to five times with exponential backoff before moving the job to a dead-letter queue
6. THE Document_Module SHALL use an Idempotency_Key for document generation so that retried jobs do not create duplicate documents

### Requirement 10: Notification Delivery

**User Story:** As a User, I want to be notified by email when my documents are ready, so that I can download them promptly.

#### Acceptance Criteria

1. WHEN a Booking reaches DOCUMENTS_GENERATED status, THE Notification_Module SHALL send an email to the User with links to the generated documents
2. WHEN the notification email is sent successfully, THE Notification_Module SHALL transition the Booking to CUSTOMER_NOTIFIED status
3. IF the notification email fails to send, THEN THE Notification_Module SHALL retry up to three times with exponential backoff
4. THE Notification_Module SHALL use an Idempotency_Key for notification delivery so that retried sends do not produce duplicate emails

### Requirement 11: AI-Assisted Trip Planning

**User Story:** As a User, I want to chat with an AI assistant to describe my ideal trip, so that I receive a personalized itinerary without manual research.

#### Acceptance Criteria

1. WHEN a User sends a message in the Chat_Interface, THE AI_Gateway_Module SHALL parse the User's intent (destination, dates, budget, preferences)
2. WHEN the AI_Gateway_Module has sufficient intent data, THE AI_Gateway_Module SHALL generate a personalized itinerary with day-by-day activities, estimated costs, and highlights
3. THE AI_Gateway_Module SHALL use the AI only for intent parsing, itinerary generation, content enrichment, and recommendations
4. THE AI_Gateway_Module SHALL NOT use the AI for pricing decisions, availability checks, or booking confirmations
5. WHEN the AI_Gateway_Module generates an itinerary, THE AI_Gateway_Module SHALL present it in the Chat_Interface with a trip summary card showing destination, duration, travelers, highlights, estimated budget, and trip type

### Requirement 12: Admin Operations Dashboard

**User Story:** As an Admin, I want a dashboard showing pending bookings, failed payments, expired quotes, supplier status, document failures, and refund requests, so that I can manage operations efficiently.

#### Acceptance Criteria

1. THE Admin_Ops_Module SHALL provide a view of all bookings in BOOKING_PENDING_MANUAL_CONFIRMATION status
2. THE Admin_Ops_Module SHALL provide a view of all payments in FAILED status
3. THE Admin_Ops_Module SHALL provide a view of all quotes in EXPIRED status
4. THE Admin_Ops_Module SHALL provide a view of all bookings in SUPPLIER_CONFIRMATION_PENDING status
5. THE Admin_Ops_Module SHALL provide a view of all document generation jobs in failed status
6. THE Admin_Ops_Module SHALL provide a view of all bookings in REFUND_PENDING status

### Requirement 13: Idempotency Across Critical Operations

**User Story:** As a platform operator, I want all critical operations to be idempotent, so that retries caused by network failures or duplicate events do not produce inconsistent data.

#### Acceptance Criteria

1. THE Backend SHALL maintain an idempotency_keys table with key, operation, request hash, response, status, and created-at fields
2. WHEN a critical operation (payment session, webhook processing, booking creation, document generation, notification delivery) is invoked, THE Backend SHALL check the idempotency_keys table for an existing entry with the same key
3. IF an idempotency key already exists with a completed status, THEN THE Backend SHALL return the stored response without re-executing the operation
4. IF an idempotency key exists with an in-progress status, THEN THE Backend SHALL return a 409 Conflict response
5. FOR ALL critical operations, invoking the same operation twice with the same Idempotency_Key SHALL produce the same response (idempotence property)

### Requirement 14: Landing Page UI

**User Story:** As a visitor, I want to see an attractive landing page with destination cards, features, how-it-works steps, and a call-to-action, so that I understand the Platform's value and can start planning a trip.

#### Acceptance Criteria

1. THE Landing_Page SHALL display a sticky header with the Tripora logo, navigation links (Destinations, Experiences, Packages, About Us, Support), currency selector, Log in button, and Sign up button
2. THE Landing_Page SHALL display a hero section with a background image, headline ("Your Dream Trip, Designed by AI"), subheadline, and a trip creation form with fields for destination, dates, travelers, and budget
3. THE Landing_Page SHALL display a features section with four cards: AI-Powered Itineraries, Best Price Guarantee, Secure Payments, and 24/7 Support
4. THE Landing_Page SHALL display a destinations section with cards for Bali, Maldives, Dubai, and Switzerland, each showing an image, name, and starting price
5. THE Landing_Page SHALL display a how-it-works section with four numbered steps: Tell Us Your Preferences, AI Builds Your Itinerary, Review & Book, and Pack Your Bags
6. THE Landing_Page SHALL display a CTA section with the headline "Ready to plan your next adventure?" and buttons for "Start Planning with AI" and "Explore Packages"
7. THE Landing_Page SHALL use Tailwind CSS with the violet/slate color scheme matching the provided JSX design

### Requirement 15: Chat Interface UI

**User Story:** As an authenticated User, I want a chat interface with a sidebar, AI chat area, itinerary panel, and cost summary, so that I can plan my trip conversationally and see the results in real time.

#### Acceptance Criteria

1. THE Chat_Interface SHALL display a left sidebar with the Tripora logo, New Trip button, navigation (Chat, My Trips, Bookings, Saved, Notifications), recent chats list, Refer & Earn card, and user profile section
2. THE Chat_Interface SHALL display a header with the trip name, edit icon, trip details (travelers, nights, budget), and action buttons (Share, Export, Book This Trip)
3. THE Chat_Interface SHALL display an AI chat area where User messages appear right-aligned in violet and AI messages appear left-aligned in white with a sparkles avatar
4. THE Chat_Interface SHALL display AI-generated trip summary cards inline in the chat with an image, title, highlights, estimated budget, and trip type
5. THE Chat_Interface SHALL display quick-action suggestion buttons below AI responses (e.g., "Show full itinerary", "Change budget", "More adventure", "Add spa experience")
6. THE Chat_Interface SHALL display a message input bar with attachment, microphone, and send controls
7. THE Chat_Interface SHALL display a right panel with an itinerary tab showing day-by-day overview with images and an estimated cost summary with line items and total
8. THE Chat_Interface SHALL use Tailwind CSS with the violet/slate color scheme matching the provided JSX design

### Requirement 16: Database Schema

**User Story:** As a platform operator, I want a normalized PostgreSQL schema covering all domain entities, so that data integrity is maintained across the Platform.

#### Acceptance Criteria

1. THE Backend SHALL create and maintain PostgreSQL tables for: users, suppliers, locations, services, service_options, service_prices, service_availability, service_policies, packages, package_items, quotes, quote_items, quote_events, payments, payment_events, bookings, booking_items, booking_events, documents, document_jobs, idempotency_keys, and audit_logs
2. THE Backend SHALL use UUID primary keys for all tables
3. THE Backend SHALL enforce foreign key constraints between related tables (services to suppliers, services to locations, options to services, prices to options, availability to options, policies to services, package_items to packages, package_items to options, quotes to packages, quote_items to quotes, payments to quotes, bookings to quotes, booking_items to bookings, documents to bookings, document_jobs to bookings)
4. THE Backend SHALL store all timestamps in UTC

### Requirement 17: Audit Logging

**User Story:** As a platform operator, I want every significant action logged in an audit trail, so that I can investigate issues and maintain compliance.

#### Acceptance Criteria

1. WHEN a state transition occurs, THE Backend SHALL insert an audit log entry with the actor, action, entity type, entity identifier, metadata, and timestamp
2. WHEN a critical operation is performed (payment, booking, document generation), THE Backend SHALL insert an audit log entry
3. THE Backend SHALL store audit logs in the audit_logs table with UUID primary keys

### Requirement 18: Retry and Error Handling Strategy

**User Story:** As a platform operator, I want consistent retry and error handling across all async operations, so that transient failures are recovered automatically and persistent failures are surfaced.

#### Acceptance Criteria

1. WHEN a payment webhook delivery fails, THE Backend SHALL retry with exponential backoff
2. WHEN an external API call fails, THE Backend SHALL retry up to three times before recording a failure
3. WHEN a Cloudflare Queue job fails, THE Backend SHALL retry up to five times before moving the job to a dead-letter queue
4. WHEN a job is moved to a dead-letter queue, THE Admin_Ops_Module SHALL surface the failure in the appropriate dashboard

### Requirement 19: Observability

**User Story:** As a platform operator, I want structured logging, metrics, and alerts, so that I can monitor system health and respond to incidents quickly.

#### Acceptance Criteria

1. THE Backend SHALL emit structured JSON logs for every request and response
2. THE Backend SHALL track metrics for request latency, payment success rate, and booking success rate
3. WHEN a webhook processing failure occurs, THE Backend SHALL trigger an alert
4. WHEN a booking is stuck in a pending state beyond a configured threshold, THE Backend SHALL trigger an alert
5. WHEN a Cloudflare Queue backlog exceeds a configured threshold, THE Backend SHALL trigger an alert

### Requirement 20: Deployment Architecture

**User Story:** As a platform operator, I want the Platform deployed across Cloudflare Pages, Cloudflare Workers, a container runtime, and managed PostgreSQL, so that the system is scalable and maintainable.

#### Acceptance Criteria

1. THE Frontend SHALL be deployed to Cloudflare Pages
2. THE API_Gateway SHALL be deployed as a Cloudflare Worker
3. THE Backend SHALL be deployed as a container on a container runtime (Railway, AWS, or Fly)
4. THE Backend SHALL connect to a managed PostgreSQL instance
5. THE Document_Module SHALL store generated files in Cloudflare R2
6. THE Backend SHALL use Cloudflare Queues for async job processing (document generation, notifications)
