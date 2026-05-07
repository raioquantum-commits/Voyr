# Changelog

All notable changes to Tripora are documented here.

## [Unreleased]

### Planned
- Travel Visa Phase 5: Monetization (eVisa purchase flow, application tracking)
- Immigration OS phases (see [TODO.md](./TODO.md))

## [2026-05-07]

### Refactor
- Comprehensive codebase cleanup — removed dead code, stale types, unused CSS
- `bd4150e` — refactor: comprehensive codebase cleanup

### Features
- Complete travel visa Phases 2-4: Data population (331 requirements, 9 passports), AI chat integration, admin panel, comparison view, correction system, automated data refresh
- `3f114b9` — feat: complete travel visa Phases 2-4

## [2026-04-29]

### Features
- Landing page trip creation form fully interactive with When/Travelers pickers
- Polished animations throughout the entire UI (fade-in, slide-up, bounce-in, shimmer, float)
- All pages upgraded from static placeholders to dynamic with auth guards
- World-class chat redesign with SSE streaming, generative UI, and booking flow
- Shared AppShell sidebar across all inner pages
- My Trips, Bookings, Saved, Notifications pages
- Phosphor Bold icons replacing all previous icon sets

### Fixes
- Redesigned When and Travelers pickers to match form design language

### Refactor
- Removed dead code from legacy two-step AI flow
- Full UI audit: consistency, dead buttons, footer improvements

### Chores
- Removed dead code — stale files, unused types, unused CSS
- Rewrote README and updated all .env.example files

## [2026-04-28]

### Initial Release
- Initial commit: Tripora AI Travel Platform with core chat, booking flow, and infrastructure
- `4bcfa93` — Initial commit: Tripora AI Travel Platform
