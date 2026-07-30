# Retro Pressa — Full Service Audit for GPT Improvement

**Product:** «Мир в день вашего рождения» / Retro Pressa Birthday World  
**Repo path:** `/Users/danielpishchalkin/Documents/retro-pressa-birthday`  
**Audit date:** 2026-07-30  
**Purpose of this document:** Give another GPT/agent enough context to enhance and improve the service without rediscovering the codebase from scratch.

---

## 0. How to use this document in GPT

Paste or upload this file and ask GPT to:

1. Prioritize P0/P1 improvements.
2. Propose concrete code changes with file paths.
3. Improve research quality, UX hook, lead conversion, and Timeweb readiness.
4. Keep the product principles: **no invented historical facts**, source labels, exactness levels, Russian-first UI, newspaper aesthetic.

Do **not** rewrite history of already-pushed commits. Prefer minimal diffs.

---

## 1. Product identity

### What it is
A full-stack web service that:

1. Collects recipient birth data + gift context.
2. Researches the world around that birthday date.
3. Generates a personal newspaper-style web page.
4. Gates the full story behind a lead form.
5. Qualifies the lead and offers an original newspaper / gift CTA.
6. Sends lead to CRM webhook / Telegram and stores it for admin.

### Business goals
- Detect gift intent and urgency.
- Capture contact + consent.
- Show value of birthday-day newspaper.
- Transfer warm/hot leads to managers.
- Upsell: original newspaper, magazine, song, family edition.

### Brand / UX
- Brand: **Retro Pressa**
- Working titles: «Мир в день вашего рождения», «Каким был мир, когда вы родились»
- Visual: warm paper `#F4EEDF`, ink `#191714`, accent burgundy `#7A1E25`
- Style: modern European newspaper, mobile-first, no fake scarcity / fake reviews / casino SaaS look

---

## 2. Stack

| Layer | Choice | Version notes |
|---|---|---|
| Framework | Next.js App Router | `16.2.12` |
| UI | React + Tailwind 4 | React `19.2.4` |
| Language | TypeScript strict | `^5` |
| Forms/validation | React Hook Form + Zod 4 | |
| DB | PostgreSQL + Prisma | Prisma `6.19.2` |
| Auth admin | jose JWT cookie + argon2 | |
| Storage | S3-compatible + sharp | optional |
| Tests | Vitest + Playwright | |
| Deploy | Docker standalone Next | Node 22 alpine |

---

## 3. Architecture map

```text
Browser
  /                 Landing
  /create           Wizard (birth data → gift questions → generation)
  /story/[slug]     Preview / full story / gift CTA
  /admin/*          Admin UI

API
  POST /api/stories
  GET  /api/stories/:slug
  POST /api/stories/:slug/lead
  POST /api/stories/:slug/gift-request
  POST /api/upload
  GET  /api/locations/search
  GET  /api/health
  /api/admin/*

Server core
  src/server/services/story-generator.ts   orchestration
  src/lib/providers/*                      external + curated data
  src/lib/ai/*                             LLM + safe templates
  src/lib/lead-scoring/*                   score 0–100
  src/lib/webhooks/*                       CRM + Telegram + jobs
  src/lib/auth/*                           admin session + rate limit
  prisma/*                                 schema, migration, seed
```

### Generation data flow
1. Validate `createStorySchema`.
2. Geocode city.
3. `Promise.allSettled` providers:
   - Wikipedia On This Day (events + births) — **primary**
   - Wikidata (events/people/sport/music) — secondary
   - TMDB movies or decade seed
   - Open-Meteo weather if year >= 1940
   - Curated prices/music from Postgres
4. Filter junk facts, dedupe, limit by category.
5. LLM styles headline/subtitle/atmosphere using only provided facts; fallback templates if LLM fails/unavailable.
6. Persist Lead + Recipient + Story + Facts.
7. Return preview payload.

### Lead flow
1. Preview shows real research + locked remaining blocks.
2. Contact form with personal-data consent.
3. Story status → `ready`, `isPublic=true`.
4. Score lead, webhook + Telegram, store manager summary.

---

## 4. Database models

- `Lead` — contact, consents, UTM, score, temperature, status, delivery, gift interest
- `Recipient` — name, birthDate, country/city, coords, relationship, occasion, reactions, urgency
- `Story` — slug, status, generatedContent JSON, sourcePayload JSON, tokens, coverImageUrl
- `Fact` — category/title/summary/exactness/source/confidence/sortOrder/isHidden
- `CuratedEntry` — editorial facts/prices/music (`isApproved`, `isTestData`)
- `ApiCache` — provider cache
- `WebhookJob` — failed outbound jobs
- `StoryEvent` — product analytics events

---

## 5. Key files

### User UI
- `src/app/page.tsx` + `src/components/landing/LandingView.tsx`
- `src/components/wizard/CreateWizard.tsx`
- `src/components/story/StoryView.tsx`
- `src/components/story/StoryResearch.tsx` — infographic/timeline/dossier UI
- `src/app/globals.css` — newspaper tokens + infographic styles

### Research providers
- `src/lib/providers/wikipedia-onthisday-provider.ts` — best current source
- `src/lib/providers/wikidata-provider.ts` — filtered SPARQL
- `src/lib/providers/movie-provider.ts` — TMDB or decade seeds
- `src/lib/providers/music-fallback.ts` — era music fallback
- `src/lib/providers/weather-provider.ts`
- `src/lib/providers/geocoding-provider.ts`
- `src/lib/providers/curated-provider.ts`
- `src/lib/providers/cache.ts`

### Business logic
- `src/server/services/story-generator.ts`
- `src/lib/lead-scoring/score.ts`
- `src/lib/gifts/recommend.ts`
- `src/lib/ai/llm-provider.ts`, `templates.ts`, `system-prompt.ts`
- `src/lib/validation/schemas.ts`

### Admin
- `src/app/admin/**`
- `src/components/admin/**`
- `src/middleware.ts`

### Ops
- `Dockerfile`, `docker-compose.yml`, `.env.example`, `README.md`
- `prisma/schema.prisma`, `prisma/seed.ts`
- `tests/unit/**`, `tests/e2e/**`

---

## 6. Current quality status (verified)

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm test` | 28/28 pass |
| `npm run lint` | 0 errors, 1 RHF warning |
| `npm run build` | Pass |
| Local run | Works with Docker Postgres + `npm run dev` |
| Full Docker app build | Risky on low Docker disk; prefer managed DB + Node/Docker on Timeweb |

---

## 7. What works well

1. End-to-end MVP product loop exists and runs.
2. Research no longer depends only on weak Wikidata; Wikipedia On This Day is wired.
3. Facts carry `exactness`, source name/url, confidence.
4. LLM cannot invent facts by design; numeric hallucination check exists.
5. Graceful degradation if providers/LLM/S3/TMDB missing.
6. Lead scoring + webhook + Telegram + admin panel exist.
7. Story page now has research dossier, timeline, era snapshot, stronger visual hook.
8. Docker/Prisma/Timeweb instructions prepared.

---

## 8. Critical gaps and bugs (prioritized)

### P0 — fix before real users / Timeweb production

1. **PII in anonymous preview by predictable slug**
   - Slug like `aleksandr-15-06-1966` exposes identity pattern.
   - `GET /api/stories/:slug` returns name/birthDate/city before lead unlock.
   - Files: `src/lib/slug.ts`, `src/server/services/story-generator.ts`, `src/app/api/stories/[slug]/route.ts`, `src/components/story/StoryView.tsx`
   - Fix direction: opaque preview tokens / session-bound preview; public share URL only after unlock; minimize PII in anonymous responses.

2. **S3 env mismatch**
   - `.env.example` uses `S3_ACCESS_KEY` / `S3_SECRET_KEY`
   - `src/lib/storage/s3.ts` expects `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY`
   - Upload will never enable with documented vars.

3. **Gift request data loss**
   - `submitGiftRequest` accepts occasionDate/contactMethod/comment but persists mostly delivery country/city.
   - File: `src/server/services/story-generator.ts` (+ maybe Prisma fields)

4. **Delete token via query string**
   - Can leak via logs/referrers. Prefer body-only + rate limit.

### P1 — conversion / research / reliability

5. **Research depth still uneven**
   - Movies/music often editorial decade fallback without TMDB key.
   - Country-specific events weak.
   - Need richer curated corpus for RU/BY/KZ/DE/IL/etc. and better ranking near birth year.

6. **Webhook jobs have no worker**
   - Failed jobs stored; retry only manual in admin.
   - Need cron/worker with backoff on `nextAttemptAt`.

7. **In-memory rate limit**
   - Resets on restart, not multi-instance safe.
   - Need Redis or equivalent for production.

8. **Admin “regenerate” is weak**
   - Regenerates template texts, not facts/LLM research.

9. **E2E tests drift**
   - Locators/CTA text may not match current UI.
   - Happy path should be updated and optionally unmocked against local API.

10. **SEO URL env inconsistency**
    - Layout uses `NEXT_PUBLIC_APP_URL`
    - robots/sitemap may use `NEXT_PUBLIC_SITE_URL`

### P2 — polish

11. Healthcheck should verify DB.
12. Dashboard aggregates only first page of records.
13. i18n architecture exists, UI is Russian-only.
14. No dynamic OG image for story pages.
15. Compose exposes Postgres `5432` with default credentials (dev-only risk).
16. CSP allows `unsafe-inline` / `unsafe-eval` (Next/GTM compromise).
17. Add `prefers-reduced-motion` for animations.
18. Modal accessibility (focus trap / Escape).

---

## 9. Product improvement opportunities (high value)

### A. Make research feel irresistible
- Rank facts by proximity to birth year + emotional relevance.
- Show “why this matters for this person” transitions without inventing facts.
- Add “Then vs Now” cards using only safe computed values (age, decade) + sourced prices if approved.
- Add weather visual strip and price comparison bars when data exists.
- Add “same birthday club” people cards with photos when Wikimedia allows.

### B. Conversion
- Keep showing strong value before lead gate (already improved).
- A/B headline/CTA copy.
- Progress of research completeness meter.
- Soft urgency based on real occasion date, never fake scarcity.

### C. Gift engine
- Persist full gift request.
- Better product recommendation using occasion/urgency/relationship/reactions.
- Manager-ready summary already exists; enrich with story URL + top facts.

### D. Editorial CMS
- Expand approved curated prices/music/history by country-year.
- Never show `isTestData` / unapproved in production.
- Admin bulk import CSV for prices.

### E. Ops
- Timeweb managed Postgres.
- One-command deploy docs already in README; add release checklist.
- Monitoring: health with DB, error tracking, webhook lag alert.

---

## 10. Non-negotiable product rules

1. AI must not invent historical facts, names, dates, prices, hits.
2. Every fact needs source + exactness (`exact_day|same_month|same_year|era`).
3. Prefer fewer true cards over filler.
4. No fake timers, fake reviews, artificial scarcity.
5. Public story pages should be `noindex` by default.
6. Do not log raw phone/email.
7. Minimal diffs; no unrelated refactors.
8. Russian UI copy; English only in code identifiers/commits.

---

## 11. Environment variables

### Required production
```env
DATABASE_URL=
NEXT_PUBLIC_APP_URL=
AUTH_SECRET=
ADMIN_EMAIL=
ADMIN_PASSWORD_HASH=
```

### Optional
```env
LLM_BASE_URL=
LLM_API_KEY=
LLM_MODEL=
TMDB_API_KEY=
S3_ENDPOINT=
S3_REGION=
S3_BUCKET=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_PUBLIC_URL=
CRM_WEBHOOK_URL=
CRM_WEBHOOK_SECRET=
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
NEXT_PUBLIC_GTM_ID=
NEXT_PUBLIC_GA_MEASUREMENT_ID=
NEXT_PUBLIC_METRIKA_ID=
PROVIDER_CONTACT_EMAIL=
```

Admin hash command:
```bash
node scripts/hash-admin-password.mjs 'strong-password'
```

---

## 12. Local run

```bash
cd /Users/danielpishchalkin/Documents/retro-pressa-birthday
cp .env.example .env
# fill required vars
docker compose up -d db
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Open:
- App: http://localhost:3000
- Create: http://localhost:3000/create
- Admin: http://localhost:3000/admin/login

Checks:
```bash
npm run lint
npm run typecheck
npm test
npm run build
```

---

## 13. Suggested GPT work plan

Ask GPT to implement in this order:

### Sprint 1 — Trust & correctness
1. Fix S3 env names and document them.
2. Persist full gift-request fields.
3. Harden story access model (no predictable public PII preview).
4. Fix delete-token leakage.

### Sprint 2 — Research wow
1. Better ranking/selection of Wikipedia/Wikidata facts.
2. Richer movie/music fallback corpus by year+region.
3. Weather + prices visual blocks when data exists.
4. Completeness meter and “research chapters” UX.

### Sprint 3 — Growth ops
1. Webhook worker/retry.
2. Shared rate limit.
3. Real E2E against local stack.
4. Timeweb production checklist automation (`/api/health` + DB).

### Sprint 4 — Conversion
1. Stronger commercial block experiments.
2. Better lead summary for managers.
3. Examples gallery tied to real product SKUs.

---

## 14. Acceptance criteria for “improved version”

A future improved version is successful when:

1. New story for date like `1990-06-15` shows multiple real sourced events/people and useful movie/music cards.
2. Anonymous visitors cannot scrape private birth details via slug guessing.
3. Lead + gift request store all submitted fields.
4. Failed CRM/Telegram jobs auto-retry.
5. Upload works with documented S3 env vars.
6. `typecheck`, `test`, `build` pass.
7. Page still feels like a special newspaper research edition, not a SaaS dashboard.
8. No invented historical claims.

---

## 15. Prompt starter for GPT

```text
You are improving the Retro Pressa birthday research web app.
Read docs/GPT_FULL_AUDIT.md as source of truth.
Implement Sprint 1 first with minimal diffs.
Respect non-negotiable product rules.
After changes, run typecheck/tests/build and report what changed.
```

---

## 16. Honest maturity rating

| Area | Score (0–10) | Comment |
|---|---:|---|
| Product MVP loop | 7 | Works end-to-end |
| Research quality | 6 | Much better after Wikipedia; still uneven |
| Visual hook | 7 | Dossier/timeline added |
| Lead/CRM | 6 | Works; gift fields incomplete; no worker |
| Security/privacy | 4 | Preview PII/slug risk is serious |
| Admin | 6 | Usable MVP |
| Tests | 5 | Good unit base; E2E fragile |
| Timeweb readiness | 6 | Architecturally ready after P0 |

**Bottom line:** Strong MVP foundation. Not yet “set and forget” production until P0 privacy/S3/gift persistence are fixed and research corpus is deepened.
