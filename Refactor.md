## Tier 1 — Do these before launch (non-negotiable)

**1. Rate limiting on AI endpoints** This is your biggest risk. One user running
a script against `/ai/stream` can rack up hundreds of dollars in
OpenAI/Anthropic costs overnight. Implement per-user and per-IP limits at the
Cloudflare Worker level — it's the right place since it's already your gateway.
Set hard limits: e.g. 20 AI requests/user/hour.

**2. Move `saved` from localStorage to database** A single `saved_trips` table
with `user_id` + `conversation_id`. This is probably a 2-hour fix that will save
you from a class of support tickets ("my saved trips disappeared"). localStorage
in a DB-backed app is a design inconsistency that users will notice.

**3. Caching for static-ish data** Visa requirements, airport data, destination
details — these don't change by the minute. Add Cloudflare Cache rules (or even
`Cache-Control` headers) on these endpoints. This directly reduces your
`makcorps` and `geoapify` API costs, which will otherwise scale linearly with
your 50k visitors.

**4. Structured logging + error tracking (Sentry)** You have "metrics +
alerting" but that's vague. Before launch you need to _know_ when something
breaks, not discover it from a user complaint. Sentry takes an afternoon to set
up and covers both your Next.js frontend and Express backend. Add structured
JSON logs (use `pino` — it's already Fastify's logger but works anywhere) so
logs are queryable.

---

## Tier 2 — Do these in the first month post-launch

**5. Switch to one payment provider** Unless you have confirmed international
users at launch, drop Stripe and go Razorpay-only. You'll eliminate one webhook
handler, one HMAC validator, one test suite, one failure mode. You can add
Stripe back when you actually have non-Indian customers. Dual providers are a
maintenance tax you're paying with no current benefit.

**6. Add Google / Apple OAuth** Your current email OTP works but it's a
conversion killer for a product where impulse matters. Someone lands on your
site excited about a trip to Goa — they hit an OTP screen and have to open their
email. Google one-click OAuth takes a session from 3 steps to 1. Clerk (which
you're presumably using) makes this a configuration toggle, not code.

**7. AI cost guardrails** Beyond rate limiting, add token budgets per
conversation. Long conversations with heavy tool calling can burn thousands of
tokens per session. Set a max context window you'll send to the model, summarize
old messages rather than sending full history, and log cost-per-conversation so
you can see which usage patterns are expensive.

**8. Conversation archival strategy** Not urgent today but needs a decision now
before data accumulates. Decide on a retention policy — e.g. archive
conversations older than 6 months to cold storage, keep only bookings in hot DB.
GPT's estimate of 6M messages/year is realistic. PostgreSQL handles it fine but
you want a plan before you're doing emergency cleanup.

---

**AI response caching.** For common queries — "visa requirements for India to
Thailand", "best time to visit Bali" — the AI is generating identical or
near-identical responses for different users. A semantic cache (even a simple
one: hash the normalized prompt, cache the response for 24h) can cut your AI
costs by 20-40% for a travel product where questions repeat heavily. `GPTCache`
or a simple Redis + embedding similarity check works here.

---

## The actual priority order

1. Rate limiting on AI ← do this today
2. Sentry + structured logging ← do this today
3. Caching for visa/destination/airport data ← this week
4. localStorage → DB for saved trips ← this week
5. Single payment provider ← before launch
6. Google OAuth ← before launch
7. AI token budgets + cost logging ← before launch
8. Conversation archival plan ← first month
9. AI response caching ← first month
10. Everything else ← when you feel the pain
