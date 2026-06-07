# Domain docs

**Layout:** Single-context

**Files:**

| Path                         | Purpose                                       |
| ---------------------------- | --------------------------------------------- |
| `docs/architecture.md`       | System architecture, broker model, data flow  |
| `docs/api.md`                | Complete API reference                        |
| `docs/setup.md`              | Local dev, env vars, `useApi()` client        |
| `docs/deployment.md`         | Production deploy (Railway + CF Pages/Worker) |
| `docs/railway-deploy.md`     | Railway backend deploy and troubleshooting    |
| `docs/tier-c-deploy.md`      | Tier C checklist (mock payments)              |
| `docs/handoff.md`            | Current deploy status and URLs                |
| `docs/travel-visa/design.md` | Visa module data model and frontend routes    |

---

## Core domain

| Term                | Meaning                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------- |
| **Broker**          | Voyr buys supply (curated admin / future Riya) and sells to customer with margin            |
| **Curated listing** | Admin-owned inventory in `curated_listings`; shown first in chat as Voyr Pick               |
| **plan_data**       | JSON on `conversations` — selections, live supply cache, customer segment                   |
| **Supply source**   | Origin of a line: `curated`, `makcorps`, `geoapify`, `aviation_stack`, `riya_connect`, …    |
| **Margin rule**     | Admin config in `provider_margin_rules` — B2C/B2B markup by provider/destination            |
| **Fulfillment**     | Post-payment ledger row in `booking_fulfillments` — what Voyr owes supplier                 |
| **Quote snapshot**  | Immutable `quote_items.service_snapshot` with sell/cost/margin when broker metadata present |

## Chat flow vocabulary

| Term                   | Meaning                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------ |
| **BrokerContext**      | Server-built LLM context: profile, plan summary, recent turns, rolling summary       |
| **Broker flow router** | Deterministic path: follow-up cards or full plan cards before LLM                    |
| **Display tool**       | SSE `tool_call` that renders a card (`show_hotel_options`, `show_ticket_options`, …) |
| **Selection**          | User tap → `POST /conversations/:id/plan/select` → updates `plan_data`               |

## Booking pipeline states

Conversation `status` progresses: `planning` → `package_created` → `quote_ready`
→ `checkout_ready` (set by AI booking tools).

Booking state machine (separate): `PAYMENT_PAID` → `BOOKING_CONFIRMED` →
document states → `CUSTOMER_NOTIFIED`.

---

## Consumer rules

1. **docs/architecture.md** — read before editing unfamiliar modules. Contains
   broker model, system layout, and design intent.
2. **docs/api.md** — read when adding or modifying API endpoints to maintain
   documentation.
3. If a module introduces new domain concepts, update this file and
   `docs/architecture.md`.
4. Never commit secrets — use `.env` files (gitignored) and env examples with
   placeholders only.

---
