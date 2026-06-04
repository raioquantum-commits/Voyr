# Tripora Deployment — Handoff Document

Last updated: June 4, 2026.

## Completed (infrastructure)

- **Cloudflare Auth**: OAuth login for Workers/Pages deploys
- **Gateway Worker**: e.g. `https://tripora-gateway.<account>.workers.dev` →
  routes to backend
- **Frontend**: Cloudflare Pages static export (`output: 'export'` in
  `next.config.ts`)
- **Queues**: `tripora-document-generation`, `tripora-notifications` (+ DLQs)
- **CI** (`.github/workflows/ci.yml`): monorepo install, tests, deploy hooks
- **Share links**: `/chat/shared?token=` (query param for static export)

## Completed (product — recent)

- **Admin ops UI**: `/admin/ops` → `GET /admin/*` queues; confirm/reject only on
  pending manual bookings
- **Payment return**: `/payment/return` + `return_url` on
  `POST /payment/session`
- **Visa admin**: `/travel-visa/admin` with PUT/DELETE/PATCH wired to admin APIs
- **Auth client**: `useApi()` from `AuthProvider` (no global `lib/api` handler)
- **Chat**: Mapbox TripMap, guest banner, Google OAuth, conversation status
  labels

## Pending / ops

1. **R2 buckets** — enable in Cloudflare if document storage is needed in prod
2. **Secrets in CI** — Cloudflare API token + GitHub secrets for auto-deploy
3. **Production env** — set `FRONTEND_URL`, `PAYMENT_WEBHOOK_SECRET`,
   `JWT_SECRET`, `REDIS_URL`, AI keys
4. **Admin security** — `NEXT_PUBLIC_ADMIN_ID` is dev-only; replace with real
   admin auth before prod

## Key paths

| Area               | Path                                                                       |
| ------------------ | -------------------------------------------------------------------------- |
| Frontend env       | `frontend/.env.example` → `.env.local`                                     |
| Backend env        | `backend/.env.example` → `.env`                                            |
| Admin ops page     | `frontend/src/app/admin/ops/`                                              |
| Payment return     | `frontend/src/app/payment/return/`                                         |
| API client         | `frontend/src/app/auth/context.tsx` (`useApi`)                             |
| Payment return URL | `backend/src/modules/payment/payment.service.ts` (`buildPaymentReturnUrl`) |

## Docs index

| Doc                                  | Purpose               |
| ------------------------------------ | --------------------- |
| [README.md](../README.md)            | Overview, quick start |
| [setup.md](./setup.md)               | Local dev setup       |
| [api.md](./api.md)                   | REST reference        |
| [architecture.md](./architecture.md) | System design         |
| [deployment.md](./deployment.md)     | Production deploy     |
