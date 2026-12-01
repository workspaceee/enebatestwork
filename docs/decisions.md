# Decisions

Each entry records what I chose, what I compared it against, and why. The full spec is in `docs/brief/tz.html` (ТЗ v1.0, in Russian).

## 1. Stack

| Decision | Alternatives considered | Why |
|---|---|---|
| **React 19 + TypeScript** | plain JS | The PDF requires React and prefers TypeScript. Types caught API-shape mismatches (offer, order, quote) before runtime. |
| **Vite 8** instead of Create React App | CRA / craco | CRA is unmaintained. Its dependency tree brought 34 audit advisories (see `security-check.md`). Vite gives fast dev and a small build. |
| **Laravel 13 (PHP 8.3)** instead of Go | Go (net/http + sqlc), Symfony | Both PHP and Go are allowed. For a one-person, 7-day project, Laravel ships auth, validation, migrations, ORM, rate limiting, transactions and an HTTP test harness. That leaves the time for business rules. |
| **REST** instead of GraphQL | GraphQL | The pages and resources are known in advance. REST is easier to document, cache and test here. |
| **PostgreSQL 17** instead of MongoDB/NoSQL | MongoDB (came with the sandbox template) | Products, offers, keys and orders have real relations. Buying needs atomic transactions and row locks (`FOR UPDATE SKIP LOCKED`). I chose 17 over the brand-new 19 because hosted providers support it. |
| **`pg_trgm`** instead of a search engine | Elasticsearch, Meilisearch | With a 28-item catalog, a separate search cluster isn't justified. Trigram similarity handles typos (`cyberpnk`, `witcher`, `elden`). |
| **Sanctum session cookie + CSRF** | JWT in localStorage | The SPA and API share one origin, so there's no token in JS-readable storage and CSRF is handled by the framework. |
| **TanStack Query** + small React context | Redux, SWR | It keeps server state separate from UI state. The cart and preferences are a few `useState`s in context. |
| **Plain CSS on design tokens** | Tailwind, CSS Modules, a UI kit | Styling had to follow Eneba closely, so I built a token package from measurements of eneba.com (`eneba-design-tokens/`). **Deviation from the spec:** the spec mentions CSS Modules. I kept global BEM-like classes, because the token package and the scratch-card styles were already global and the app is small. |

## 2. Product decisions

- **My own brand (NemX) and made-up sellers.** I don't use Eneba's logo, real seller names, real ratings or Eneba's texts (spec §10). The seller ratings are seeded and labelled as demo.
- **Region compatibility is a first-class signal.** "Works in your region / Won't activate in X" appears on the card, the offer row and in the cart, before payment.
- **"Best for you" offer ranking:** offers that activate in your country come first. Among them, the lowest price wins, with a 4% penalty per rating point below 5. The UI explains why an offer is first.
- **No fake urgency.** There are no "N people watching" counters or invented reviews.
- **Scratch card for key delivery.** The animation is for experience only. Access control is server-side: the code isn't in the page until `POST /orders/{o}/items/{i}/reveal` passes the ownership check.
- **Currency** is shown at the day's ECB/NBU rate. The order stores the currency, the rate snapshot and the total that the server computed.

## 3. Integrity of a purchase

1. `POST /checkout` re-prices the cart on the server. If the total differs from what the buyer saw, it answers `PRICE_CHANGED` and asks for confirmation.
2. `POST /demo-payments/{order}/succeed` requires an `Idempotency-Key`. It runs as one transaction: lock the order, lock one available key per item (`SKIP LOCKED`), assign it, mark the order paid. A replay returns the first result. Two buyers can't receive the last key.
3. Keys are stored encrypted (`Crypt::encryptString`) and never appear in product, cart or order JSON.
4. A simulated decline records a failed attempt and keeps the order payable.

## 4. Shortcuts I took on purpose

| Shortcut | Why it's acceptable here |
|---|---|
| Simulated payment provider | The PDF allows simulation and forbids real money. |
| Seeded catalog, no admin panel | Homepage blocks and the catalog live in the DB, so changing the seed changes the site without touching React. |
| Demo key auto-restock | It keeps the public demo usable for every reviewer. Edge-case offers (1 key or 0 keys) are excluded, and `DEMO_RESTOCK=false` turns it off. |
| `backend/` FastAPI proxy | The development sandbox only routes `/api` to a Python process on :8001, so it forwards requests unchanged to Laravel. It isn't part of the product or of the deploy. |

## 5. Changes after review rounds (Nov 30, 2026)

- **Reload showed raw HTML.** The server-rendered snapshot (kept for crawlers) was visible until React mounted. Now an inline script marks JS-capable browsers and a minimal loader (three spinning arcs) covers that moment. Clients without JS still get the snapshot.
- **Scratch coin visible only on hover.** The 3D coin (preserve-3d with backface-visibility) disappeared in some engines while its idle animation ran. I replaced it with a 2D coin (a generated NemX coin image; tilt via `scaleX`) and verified it in Chromium, Firefox and WebKit.
- **Decline switch stayed on.** After a simulated decline, the next Pay was declined again. The switch now resets itself, and the button says "(will be declined)" while it's on.
- **Dependency cleanup.** I removed about 60 template packages that were never imported. The frontend went from 1,584 to about 100 packages, and the audit dropped from 34 advisories to 0.
- **Strict typing for the scratch card.** The canvas and pointer code had been ported from the prototype under `@ts-nocheck`. It's now fully typed (refs, mask, flakes, pointer events, phases), and I removed one unused function.
