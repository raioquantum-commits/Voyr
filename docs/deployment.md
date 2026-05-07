# Deployment Guide

## Architecture Overview

```
┌──────────────┐     ┌───────────────┐     ┌───────────────┐
│  Cloudflare   │     │  Cloudflare    │     │  Container    │
│  Pages        │────▶│  Worker        │────▶│  Orchestration│
│  (Frontend)   │     │  (Gateway)     │     │  (Backend)    │
│               │     │                │     │               │
│  *.pages.dev  │     │  *.workers.dev │     │  fly.io / ECS │
└──────────────┘     └───────────────┘     └───────┬───────┘
                                                    │
                                           ┌────────▼────────┐
                                           │  Managed         │
                                           │  PostgreSQL      │
                                           │  (RDS / Cloud    │
                                           │   SQL / Neon)    │
                                           └─────────────────┘
```

## Prerequisites

- Cloudflare account (for Pages, Workers, R2, Queues)
- PostgreSQL provider (RDS, Cloud SQL, Neon, etc.)
- OpenAI / Anthropic API key
- Stripe / Razorpay account
- Resend API key (email)

## 1. Backend Deployment

### Option A: Container (Recommended)

The backend includes a production `Dockerfile`:

```dockerfile
# Multi-stage build: node:20-alpine
# Health check, non-root user, tsc compilation
```

**Build and deploy:**

```bash
cd backend

# Build image
docker build -t tripora-backend .

# Test locally
docker run -p 3001:3001 \
  -e DATABASE_URL=postgresql://... \
  -e JWT_SECRET=... \
  -e AI_PROVIDER=openai \
  -e OPENAI_API_KEY=... \
  tripora-backend

# Deploy to your container platform
# Examples:
docker push <registry>/tripora-backend:latest
fly deploy          # fly.io
ecs deploy          # AWS ECS
```

### Option B: Direct Node.js

```bash
cd backend
npm ci --production
npm run build

# Run with process manager (pm2, systemd)
node dist/index.js
```

### Required Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Production PostgreSQL URL (use connection pooling) |
| `JWT_SECRET` | Strong random secret (64+ chars) |
| `NODE_ENV` | `production` |
| `CORS_ORIGIN` | Frontend URL (e.g., `https://tripora.pages.dev`) |
| `AI_PROVIDER` | `openai` or `anthropic` |
| `OPENAI_API_KEY` | Production API key |
| `PAYMENT_PROVIDER` | `stripe` or `razorpay` |
| `STRIPE_SECRET_KEY` | Live Stripe key |
| `PAYMENT_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `RESEND_API_KEY` | Production Resend key |
| `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | R2 credentials |
| `FRONTEND_URL` | Frontend URL (for share links) |

## 2. Gateway Deployment (Cloudflare Worker)

```bash
cd gateway

# Set secrets (not in wrangler.toml!)
npx wrangler secret put JWT_SECRET
npx wrangler secret put BACKEND_ORIGIN

# Deploy
npm run deploy
```

**`wrangler.toml`** configures the worker name, environment variables for dev, and routes. For production, use `wrangler secret put` for sensitive values and `[env.production]` blocks.

## 3. Frontend Deployment (Cloudflare Pages)

```bash
cd frontend

# Build
npm run build

# The output in .next/ can be deployed to:
# - Cloudflare Pages (via wrangler.toml or dashboard)
# - Vercel
# - Any static/dynamic hosting

# Deploy via Wrangler
npx wrangler pages deploy .next

# Or connect your git repo to Cloudflare Pages dashboard
# Build command: npm run build
# Output directory: .next
```

### Frontend Environment Variables

| Variable | Value |
|----------|-------|
| `NEXT_PUBLIC_API_URL` | Gateway URL (e.g., `https://gateway.tripora.workers.dev`) |
| `NEXT_PUBLIC_APP_URL` | Frontend URL (e.g., `https://tripora.pages.dev`) |
| `BACKEND_URL` | (Dev only) Direct backend URL |

## 4. Cloudflare R2 & Queues

### R2 Bucket

Deploy the bucket configuration:

```bash
# infra/r2-config.toml defines the bucket
npx wrangler r2 bucket create tripora-documents
```

### Queues

Create the queues defined in `infra/queues-config.toml`:

```bash
npx wrangler queues create tripora-document-generation
npx wrangler queues create tripora-notifications
```

## 5. Database (Production)

- Use a managed PostgreSQL provider (RDS, Cloud SQL, Neon, Supabase)
- Enable connection pooling (PgBouncer, Supabase pooler)
- Run migrations on deploy:

```bash
cd backend
DATABASE_URL=postgresql://... npm run migrate:up
```

- Set up automated backups
- Monitor connection count (max: 20 pool connections default)

## 6. CI/CD Pipeline (Recommended)

```yaml
# .github/workflows/deploy.yml (example)
name: Deploy

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: npm test

  deploy-backend:
    needs: test
    # ... build and push Docker image

  deploy-gateway:
    needs: test
    # ... wrangler deploy

  deploy-frontend:
    needs: test
    # ... wrangler pages deploy
```

## 7. Environment-Specific Configs

### Development
```env
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/tripora
CORS_ORIGIN=http://localhost:3000
```

### Staging
```env
NODE_ENV=production
DATABASE_URL=postgresql://.../tripora_staging
CORS_ORIGIN=https://staging.tripora.pages.dev
```

### Production
```env
NODE_ENV=production
DATABASE_URL=postgresql://.../tripora_production?sslmode=require
CORS_ORIGIN=https://tripora.com
```

## 8. Monitoring

- **Health checks:** `GET /health` (database connectivity)
- **Metrics:** `GET /metrics` (request latency, event counts)
- **Alerting:** Slack webhook via `ALERT_WEBHOOK_URL` env var
- **Logs:** Structured JSON output at configurable `LOG_LEVEL`
- **Graceful shutdown:** SIGTERM/SIGINT handling for clean pool closing

## 9. Security Checklist

- [ ] Use strong `JWT_SECRET` (64+ random characters)
- [ ] Set production Stripe/Razorpay webhook secrets
- [ ] Enable SSL/TLS on database connections
- [ ] Restrict CORS origin to your frontend domain
- [ ] Use `wrangler secret put` — never commit secrets to git
- [ ] Remove committed `.env` files from git tracking
- [ ] Set up database access restrictions (IP allowlist)
- [ ] Enable rate limiting on auth endpoints
- [ ] Rotate API keys periodically
