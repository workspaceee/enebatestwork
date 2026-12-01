# Security & dependency check: 30 Nov 2026

## 1. Dependency audit

| Tool | Before | After | Notes |
|---|---|---|---|
| `composer audit` (marketplace) | 0 advisories | 0 advisories | `composer outdated --direct`: all direct deps up to date (Laravel 13.44.1, Sanctum 4.5.0) |
| `yarn audit` (frontend) | **34** (11 high, 15 moderate, 8 low) across 1,584 packages | **0** across ~100 packages | Every advisory came from unused template packages: `react-scripts`/webpack-dev-server (body-parser, qs, launch-editor, svgo, serialize-javascript, fast-uri), `axios` → follow-redirects, `zod`. None were imported by the app. I removed them instead of pinning resolutions. |

I also updated these frontend runtime deps to the current releases: React 19.0.0 → 19.3.1, React Router 7.18.4 → 7.18.7,
TanStack Query 5.56.2 → 5.108.4, lucide-react 0.516 → 1.84. Typecheck, build and unit tests pass after the update.

To reproduce: `cd marketplace && composer audit` and `cd frontend && yarn audit`.

## 2. Manual checks against the running app

| Check | How | Result |
|---|---|---|
| Security headers on API | `curl -I /api/v1/products` | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS, `CSP: default-src 'none'`, `Cache-Control: no-store` |
| SQL injection in search | `?q=' OR 1=1--` | Treated as text (bound parameters), normal JSON results |
| Sort/filter injection | `?sort=1;drop` | `422 VALIDATION_FAILED` (allowlist) |
| XSS through URL into SEO snapshot | `/p/<script>alert(1)</script>` | Path is escaped with `e()` in `<head>`. JSON-LD uses `JSON_HEX_TAG`. |
| Unauthenticated purchase | `POST /checkout` without session | `401 UNAUTHENTICATED` |
| CSRF | state-changing request without `X-XSRF-TOKEN` | `419`; the SPA refreshes the token once and retries |
| Foreign order / item | other user's order id | `404`, indistinguishable from missing (PHPUnit `test_cannot_reveal_foreign_order_or_item_from_another_order`) |
| Key leakage | product, offer, cart, order JSON | No code or ciphertext in any response (PHPUnit `test_no_key_material_in_public_or_order_responses`) |
| Double payment / last key race | parallel `succeed`, same `Idempotency-Key` | One payment. `SKIP LOCKED` prevents selling the last key twice (PHPUnit). |
| Brute force | login, register, search, payment, reveal | Rate limited (`AppServiceProvider`). Login is limited per email+IP. |
| Passwords | storage | bcrypt via Laravel `hashed` cast (12 rounds in production) |
| Secrets in repo | `.env` | Ignored by git; `.env.example` has placeholders only |

## 3. Issues found and fixed in this round

| Issue | Risk | Fix |
|---|---|---|
| CORS answered `Access-Control-Allow-Origin: *`. The preview proxy also added `Allow-Credentials: true`. | Low, because browsers refuse `*` with credentials, but the config looked careless. | `marketplace/config/cors.php` allows only `CORS_ALLOWED_ORIGINS` (default `APP_URL`). The proxy no longer adds its own CORS headers. |
| 34 vulnerable transitive packages | Dev-time only, but they would show up in any reviewer's audit | Removed the unused packages (see section 1) |
| `php artisan test` failed: `tests/Unit` directory missing | A reviewer running the suite would see an error | Added `tests/Unit/RegionCompatibilityTest.php` |

## 4. Known limitations (accepted for a demo)

- Payments are simulated, so there's no PCI scope.
- On the free Render plan the service sleeps after 15 minutes. The first request can take about a minute.
- Demo restock runs after the payment commit without a lock. Two parallel purchases could each add 3 keys. That's harmless here.
