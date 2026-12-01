# NemX: a game-key marketplace in the Eneba style

I built this for the Eneba internship assignment (2027 intake). You can find a game, compare several sellers, check that the
key works in your region **before** you pay, pay with a simulated provider and get the key behind a scratch card.

> **Demo only.** The sellers and their ratings are made up. Keys are invalid `DEMO-XXXX-XXXX-XXXX` codes, and payments are
> simulated, so no money moves and no card data is collected. Game art belongs to its publishers and is used here only for a non-commercial demo.

| | |
|---|---|
| Live demo | [nemx-marketplace.vercel.app](https://nemx-marketplace.vercel.app/) · Vercel |
| Repository | https://github.com/workspaceee/enebatestwork |
| AI chat log | [`docs/ai-log.md`](docs/ai-log.md) |
| Decisions | [`docs/decisions.md`](docs/decisions.md) |
| Architecture | [`docs/architecture.md`](docs/architecture.md) |
| Security & dependency check | [`docs/security-check.md`](docs/security-check.md) |

## What the assignment asked for, and where it lives

| Requirement (PDF) | Where in the app | Where in the code |
|---|---|---|
| Store: catalog, filters (platform, region, price), sorting, search by name | `/store`, `/search?q=` | `marketplace/app/Services/CatalogService.php`, `frontend/src/pages/Store.tsx` |
| Homepage built from blocks, each block from its own backend source, nothing hardcoded | `/` | `marketplace/app/Services/Homepage/*Provider.php`, `homepage_sections` table, `frontend/src/components/HomeBlocks.tsx` |
| Search from anywhere, typos and partial names | header search (`/` key), suggestions | PostgreSQL `pg_trgm` (exact → prefix → substring → similarity), `frontend/src/components/SearchBox.tsx` |
| Product page with offers from several sellers | `/p/:slug` | `marketplace/app/Services/OfferRanking.php` ("Best for you" and "Lowest price") |
| Cart, payment, digital key after payment | `/cart` → `/checkout` → `/orders/:id` | `CheckoutService`, `DemoPaymentService`, `KeyRevealService`, `frontend/src/features/keys/ScratchCard.tsx` |
| Sign up / sign in; checkout and order history for signed-in users only | `/register`, `/login` | Laravel Sanctum (session cookie and CSRF), `auth:sanctum` route group, `RequireAuth` in `App.tsx` |
| Eneba styling | the whole UI | `eneba-design-tokens/`: tokens measured from eneba.com, with evidence in `eneba-design-tokens/docs/EVIDENCE.md` |

**Extras beyond the PDF:** region compatibility labels, currency switch (EUR/USD/GBP/PLN/UAH at the day's ECB/NBU rate,
with a rate snapshot stored on the order), favorites, a server-rendered snapshot for clients without JavaScript (crawlers, link
previews, AI assistants), plus robots.txt and a sitemap.

## Stack

- **Frontend:** React 19 + TypeScript, Vite 8, React Router 7, TanStack Query 5, plain CSS on design tokens, lucide icons
- **Backend:** PHP 8.3, Laravel 13 (REST, `/api/v1`), Sanctum SPA auth
- **Database:** PostgreSQL 17 with `pg_trgm`
- **Tests:** PHPUnit (backend rules), Vitest (frontend logic), Python + Playwright end-to-end checks in `tests/e2e/`

[`docs/decisions.md`](docs/decisions.md) explains why I picked this stack and which alternatives I dropped.

## Run locally

You need PHP 8.3+ (extensions: pgsql, mbstring, xml, intl, bcmath), Composer, PostgreSQL 17 and Node 20+ with Yarn 1.

```bash
# backend
cd marketplace
cp .env.example .env            # set DB_* for your local PostgreSQL
composer install
php artisan key:generate
php artisan migrate --seed      # 28 products, 3 fictional sellers, demo keys
php artisan serve --port 8002

# frontend (second terminal)
cd frontend
yarn install
VITE_API_TARGET=http://127.0.0.1:8002 yarn start   # http://localhost:3000, /api goes to Laravel
```

> Without `VITE_API_TARGET`, `/api` goes to `:8001`. That's the pass-through proxy (`backend/server.py`) used in the development sandbox.

## Demo walkthrough

1. Register at `/register` with any email (the password rules are shown on the form).
2. Open a game, compare the offers and use **Buy now**.
3. At checkout, optionally tick **Simulate a declined payment** to see the error state. After a decline the switch turns itself off, so the next **Pay** succeeds.
4. On the receipt, pick up the coin and scratch the strip, or use **Reveal without scratching**. The key is fetched from the server only at that moment.

Built-in edge cases: Hades / Nordlight Games has a single key (race for the last key). Terraria / Keyforge Depot has none (sold out).
Starfield / Pixel Harbor is withdrawn. Other offers restock themselves with fresh demo codes, so the demo never runs dry (`DEMO_RESTOCK`).

## Tests

```bash
cd marketplace && php artisan test   # 22 tests: payments, idempotency, last-key race, ownership, no key leaks, auth, search, SEO
cd frontend && yarn test && yarn typecheck
NEMX_URL=http://localhost:3000 python -m pytest tests/e2e -p no:xdist   # end-to-end against a running app
```

## Deploy (Render + Neon)

One Docker image (`Dockerfile`): Vite builds the SPA, Laravel serves it and `/api` on the same origin. `render.yaml` is the Blueprint.

1. Neon: create a project in **Frankfurt (eu-central-1)** and copy host, database, user and password.
2. Render: **New → Blueprint**, pick this repo. Region is Frankfurt, so every SQL round trip stays inside the region
   (from another continent it is ~300 ms per query and pages time out).
3. Fill the `sync: false` variables: `APP_KEY` (`php artisan key:generate --show`), `APP_URL` / `FRONTEND_URL` = the Render URL,
   `SANCTUM_STATEFUL_DOMAINS` and `CORS_ALLOWED_ORIGINS` = the Render host, `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`.
4. On start the container runs migrations and seeds the demo data once (only when the catalog is empty).
5. Smoke test: `/api/v1/health`, home page, buy a game with the demo payment, scratch the key.

The free plan sleeps after 15 minutes, so the first request can take up to a minute.

## Scope I left out on purpose

There's no real payment gateway, real suppliers, seller panel, admin CMS, refunds or recommendations. The PDF prefers a few deep
features over many shallow ones, so I spent the time on the full purchase path: correct server-side prices, idempotent payments,
row-locked key assignment, encrypted keys and an ownership-checked reveal.

## Repository map

```
frontend/              React + TS SPA (Vite)
marketplace/           Laravel 13 API, migrations, seeders, PHPUnit tests
eneba-design-tokens/   design token package measured from eneba.com (+ evidence)
backend/               preview-only reverse proxy (FastAPI) required by the hosting sandbox; not deployed
tests/e2e/             end-to-end checks (API + browser)
scripts/dev-up.sh      one-shot bootstrap for the sandbox container
docs/                  brief, decisions, architecture, security check, AI log; docs/ai-log/ = AI-workflow materials (master prompt, agent instructions)
```
