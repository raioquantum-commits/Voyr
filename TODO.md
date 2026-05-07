# TODO / Roadmap

## Travel Visa Module

### Phase 5: Monetization (Not Started)
- [ ] Research eVisa provider APIs
- [ ] Implement eVisa purchase flow
- [ ] Add application tracking
- [ ] Partner with visa service providers

### Future Enhancements
- [ ] Expand passport coverage beyond 9 countries
- [ ] Expand destination coverage beyond 40 countries
- [ ] Entry requirement alerts (notify users of policy changes)
- [ ] Visa application tracking (status and deadlines)
- [ ] Multi-language support for non-English users
- [ ] Offline mode — cache visa data for offline access

## Immigration OS (docs/immigration-os-roadmap.md)

All phases planned but not started. See `docs/immigration-os-roadmap.md` for full spec.

### Phase 1: Trustworthy MVP
- F-1 OPT / STEM OPT pathway
- H-1B Specialty Occupation pathway
- Marriage-based Green Card pathway

### Phase 2: Differentiated Product
- 8-10 immigration pathways
- Risk assessment engine
- Deadline tracking and alerts
- Collaboration features

### Phase 3: Immigration Operating System
- 20+ pathways
- Source monitoring (USCIS, DHS)
- B2B dashboards
- Public API
- SOC 2 compliance

## Platform Improvements

### Security
- [ ] Remove committed .env files from git tracking (`git rm --cached backend/.env frontend/.env.local`)
- [ ] Move `JWT_SECRET` from `wrangler.toml` to `wrangler secret put`
- [ ] Add `.prettierrc` for consistent formatting

### Development Experience
- [ ] Add `docker-compose.yml` for PostgreSQL + backend
- [ ] Add CI/CD pipeline configuration
- [ ] Add API response types documentation
- [ ] Add integration test database setup documentation

### Feature Ideas
- [ ] Booking cancellation flow
- [ ] Supplier dashboard
- [ ] Customer support ticket system
- [ ] Analytics dashboard
- [ ] Mobile app (React Native)
- [ ] Social login (Google, Apple)
