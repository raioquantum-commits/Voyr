# Backend on Railway

Express backend runs on [Railway](https://railway.com) via Docker
(`docker/backend.Dockerfile` + root `railway.toml`).

## One-time setup

1. Install CLI and log in: `npm i -g @railway/cli` → `railway login`
2. Link project (already done if `railway status` shows `tripora-backend`):
   ```bash
   railway link
   ```
3. Push env from `backend/.env`:
   ```powershell
   .\scripts\railway-sync-env.ps1
   ```
4. Generate public URL:
   ```bash
   railway domain --service tripora-backend
   ```
   Example: `https://tripora-backend-production.up.railway.app`

## Database (Supabase)

Run once from your machine (not on Railway):

```powershell
cd backend
npm run migrate:up
npx tsx src/db/run-seed.ts
node scripts/verify-db.mjs
```

On Windows, direct Supabase host (`db.*.supabase.co`) is IPv6-only —
`npm run migrate:up` handles DNS + SSL.

## Deploy backend

When Railway is healthy:

```bash
railway up --service tripora-backend
```

Verify:

```bash
curl https://tripora-backend-production.up.railway.app/health
```

## Wire Cloudflare gateway

Unset `CLOUDFLARE_API_TOKEN` if it is R2-only (use `npx wrangler login`
instead):

```powershell
cd gateway
Remove-Item Env:CLOUDFLARE_API_TOKEN -ErrorAction SilentlyContinue
npx wrangler secret put JWT_SECRET
npx wrangler deploy
```

`BACKEND_ORIGIN` is set in `gateway/wrangler.toml` (Railway URL). Local dev uses
`gateway/.dev.vars` → `http://localhost:3001`.

Update Railway vars after Pages is live:

```bash
railway variable set FRONTEND_URL=https://tripora-frontend.pages.dev --service tripora-backend
railway variable set CORS_ORIGIN=https://tripora-frontend.pages.dev --service tripora-backend
```

## Troubleshooting

| Issue                            | Fix                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------- |
| `ENOTFOUND db.*.supabase.co`     | Use `npm run migrate:up` (IPv6-first) or Supabase **session pooler** URL     |
| Railway upload 500               | Retry later; use GitHub autodeploy: `railway service source connect`         |
| Next.js CVE blocks build         | Keep `next@15.1.11+` in `frontend/package.json`                              |
| Gateway auth error with token    | `Remove-Item Env:CLOUDFLARE_API_TOKEN` then `wrangler login`                 |
| `BACKEND_ORIGIN` secret conflict | Use `[vars]` in `gateway/wrangler.toml` (Railway URL); `.dev.vars` for local |
