# TODO / Active Tasks

> Future feature plans have been moved to [ROADMAP.md](./ROADMAP.md).
> This file only tracks **active** work items.

## Setup & Infrastructure

### CI/CD Auto-Deploy
- [ ] Create Cloudflare API token (permissions: Workers Edit, Pages Edit, Queues Edit)
- [ ] Set GitHub secrets:
  - `gh secret set CLOUDFLARE_API_TOKEN`
  - `gh secret set CLOUDFLARE_ACCOUNT_ID --body "1732d38cbfe42ff49a2eb48325cbead7"`
  - `gh secret set JWT_SECRET --body "<your-jwt-secret>"`
  - `gh secret set BACKEND_ORIGIN --body "https://backend.tripora.com"`
- [ ] Push to main → CI auto-deploys gateway + frontend to Cloudflare

### R2 Buckets (requires Cloudflare paid plan)
- [ ] Enable R2 in Cloudflare Dashboard
- [ ] Configure document storage buckets

### Development Experience
- [ ] Add `docker-compose.yml` for PostgreSQL + backend
- [ ] Add API response types documentation
- [ ] Add integration test database setup documentation

### Completed
- [x] Remove committed .env files from git tracking
- [x] Move JWT_SECRET from wrangler.toml to wrangler secret put
- [x] Set up .prettierrc for consistent formatting
- [x] CI/CD pipeline configured in .github/workflows/ci.yml
