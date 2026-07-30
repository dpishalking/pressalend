# Staging Release Checklist — Retro Pressa Birthday World

## Required environment variables

- `DATABASE_URL`
- `AUTH_SECRET` (≥ 32 characters)
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH` (argon2 hash from `node scripts/hash-admin-password.mjs`)
- `NEXT_PUBLIC_APP_URL` (public HTTPS origin, no trailing slash)
- Optional providers: `LLM_*`, `TMDB_API_KEY`, `S3_*`, `CRM_WEBHOOK_*`, `TELEGRAM_*`, analytics IDs

Never commit `.env`. Use `.env.example` as the template.

## Database

```bash
npx prisma migrate deploy
npm run db:seed   # curated fixtures only; skip if staging already has data
```

Confirm backup of staging Postgres before migrate.

## Admin bootstrap

1. Set `ADMIN_EMAIL` + `ADMIN_PASSWORD_HASH`.
2. Open `/admin/login`.
3. Verify dashboard funnel loads for the last 30 days.

## Smoke tests

### S3 upload

1. Configure `S3_*` and `S3_PUBLIC_URL`.
2. On `/create`, upload JPEG/PNG/WebP < 10MB.
3. Confirm object appears as re-encoded `.webp`.
4. Reject SVG/HTML disguised as image (upload returns unavailable / 4xx).

### CRM webhook

1. Set `CRM_WEBHOOK_URL` (+ secret if used).
2. Submit lead and gift request.
3. Check `/admin/webhook-jobs` for success/retry.

### Telegram

1. Set `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`.
2. Submit a lead; confirm notification without raw access tokens in text.

### Private access

1. Create a story; keep `accessToken`.
2. `GET /api/stories/:slug` without token → 404.
3. Wrong token → 404.
4. Correct `?access=` → owner payload.
5. Confirm browser URL is scrubbed of `access` after load.

### Public share + revoke

1. Save contact, publish share.
2. Open `?share=` in a fresh browser/profile.
3. Assert no full birthDate, city, phone, email, private answers, invite tokens.
4. Revoke share; old link → 404.

### Contribution

1. Owner creates invite.
2. Open `/contribute/:token` anonymously.
3. Submit memory → pending.
4. Approve/reject as owner.
5. Confirm contribution token cannot load private story API.

### LLM fallback

1. Unset or break `LLM_API_KEY`.
2. Generate a story; templates still produce headline/subtitle.

### Provider failure

1. Temporarily block Wikipedia/Wikidata (or use offline network).
2. Generation still returns a story; empty chapters show honest missing reasons.

## Privacy / SEO / cookies

- [ ] HTTPS only on staging
- [ ] Admin session cookie: Secure, HttpOnly, SameSite
- [ ] `/story/*` remains `noindex` (robots + page meta)
- [ ] `NEXT_PUBLIC_APP_URL` matches public origin
- [ ] Healthcheck: `GET /api/health` → `{ status, database, webhookQueue }` without secrets

## Log inspection

- [ ] No access/share/invite tokens in app logs
- [ ] No raw phone/email in StoryEvent payloads
- [ ] Error responses do not echo tokens

## Rollback

1. Redeploy previous image/tag (e.g. previous `v0.9.0-rc*`).
2. If a migration must be reversed, restore DB from pre-deploy backup.
3. Re-run `/api/health` and private-access smoke tests.

## Final commands before promote

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright test
```
