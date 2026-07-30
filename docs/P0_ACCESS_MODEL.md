# P0 Access Model

## Private preview / owner access
- `Story.slug` — opaque random id (not name/date). Used in `/story/[slug]`.
- `Story.publicToken` — **private access token** (capability). Returned only on create.
- Owner opens: `/story/{slug}?access={accessToken}`
- API: `GET /api/stories/{slug}?access=...` or header `X-Story-Access`
- Without access token, private stories return **404**.

## Public share (explicit)
- `Story.shareToken` — created only when user publishes.
- `Story.isPublic` — true only after publish; **not** auto-set on lead submit.
- Public URL: `/story/{slug}?share={shareToken}`
- Public API returns redacted payload (no full birthDate, city, contact).
- Revoke: clears `shareToken`, sets `isPublic=false`.

## Delete
- `DELETE /api/stories/{slug}` body: `{ "token": "<deleteToken>" }` only.
- No query-string token. Rate limited. Constant-time compare.
