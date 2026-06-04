# Development Setup

## Prerequisites

- **Node.js** ≥ 20.0.0
- **npm** ≥ 10
- **PostgreSQL** 15+ (local install or Docker)
- **Git**
- (Optional) **Cloudflare account** for gateway/frontend deployment

## Quick Start (3 minutes)

```bash
# Clone
git clone https://github.com/AryanSaxenaa/Tripora-Travel-Ops.git
cd Tripora-Travel-Ops

# Install all workspace dependencies
npm install

# Set up environment files
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
cp gateway/.env.example gateway/.env

# Edit backend/.env — at minimum set:
#   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/tripora
#   JWT_SECRET=your-secret-here
#   OPENAI_API_KEY=sk-... (or use Anthropic)
```

## Database Setup

### Option A: Local PostgreSQL

```bash
# macOS (Homebrew)
brew install postgresql@16
brew services start postgresql@16
createdb tripora

# Linux
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo -u postgres createdb tripora

# Windows
# Download from https://www.postgresql.org/download/windows/
# Or use Docker (recommended for Windows)
```

### Option B: Docker (Recommended for non-macOS)

```bash
docker run -d \
  --name tripora-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=tripora \
  -p 5432:5432 \
  postgres:16-alpine
```

### Run Migrations

```bash
cd backend
npm run migrate:up
```

This applies all 11 migrations, creating 28+ tables.

### (Optional) Seed Visa Data

```bash
cd backend
npx tsx src/db/seed-travel-visa.ts
```

## Environment Variables Reference

### Root `.env`

| Variable            | Required | Default  | Description                  |
| ------------------- | -------- | -------- | ---------------------------- |
| `DATABASE_URL`      | Yes      | —        | PostgreSQL connection string |
| `JWT_SECRET`        | Yes      | —        | Token signing secret         |
| `AI_PROVIDER`       | Yes      | `openai` | `openai` or `anthropic`      |
| `OPENAI_API_KEY`    | One of   | —        | OpenAI API key               |
| `ANTHROPIC_API_KEY` | One of   | —        | Anthropic API key            |
| `PAYMENT_PROVIDER`  | Yes      | `stripe` | `stripe` or `razorpay`       |
| `RESEND_API_KEY`    | Yes      | —        | Email delivery key           |

See `backend/.env.example` for the full backend reference.

### Frontend `.env.local`

| Variable                       | Required         | Description                                                    |
| ------------------------------ | ---------------- | -------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`          | Yes              | Backend or gateway base URL (e.g. `http://localhost:3001`)     |
| `NEXT_PUBLIC_APP_URL`          | Yes              | Public app URL for metadata (e.g. `http://localhost:3000`)     |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | For Google login | Must match backend Google client ID                            |
| `NEXT_PUBLIC_MAPBOX_TOKEN`     | For TripMap      | Mapbox token; map shows placeholder if empty                   |
| `NEXT_PUBLIC_ADMIN_ID`         | Dev admin UI     | Sent as `x-admin-id` on visa/ops admin pages (default `admin`) |

### API client (frontend)

Authenticated requests use `useApi()` from `auth/context.tsx` (`apiFetch` /
`adminFetch`). The provider wires token refresh on `401`; do not use the removed
module-level `lib/api.ts` pattern.

## Running the Project

### Development Mode

```bash
# Terminal 1 — Backend (Express on :3001)
npm run dev:backend

# Terminal 2 — Frontend (Next.js on :3000)
npm run dev:frontend

# Terminal 3 — Gateway (Wrangler on :8787, optional)
npm run dev:gateway
```

The frontend auto-reloads on changes. The backend uses `tsx watch` for hot
reload.

### Production Build

```bash
npm run build
```

This builds:

- **Frontend:** `next build` → `.next/`
- **Backend:** `tsc` → `backend/dist/`
- **Gateway:** `wrangler build` → `dist/`

## Running Tests

```bash
# All workspaces
npm test

# Individual workspaces
npm run test --workspace=backend
npm run test --workspace=frontend
npm run test --workspace=gateway

# With coverage
npx vitest run --coverage --workspace=backend
```

**Note:** Travel-visa integration tests require a running PostgreSQL with seeded
data.

## Common Issues

### PostgreSQL connection refused

Ensure PostgreSQL is running. Check `DATABASE_URL` in `backend/.env`.

### Migration fails

Ensure database exists: `createdb tripora`.

### AI stream not responding

Verify `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` is set and `AI_PROVIDER` matches.

### CORS errors

Ensure `CORS_ORIGIN` in `backend/.env` matches your frontend URL
(`http://localhost:3000`).

### Gateway auth fails

Ensure `JWT_SECRET` in `gateway/.env` matches `backend/.env`.

## Useful Commands

```bash
# Create a new migration
cd backend
npm run migrate:create -- --name add-new-feature

# Revert last migration
npm run migrate:down

# Check migration status
npx node-pg-migrate status

# Rebuild workspaces
npm run build --workspaces

# Format check (if prettier is configured)
npm run lint --workspaces
```
