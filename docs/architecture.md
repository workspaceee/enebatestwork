# Architecture

The app is a modular monolith: one Laravel process and one PostgreSQL database serve a React SPA on the same origin.

```
Browser (React SPA: pages, TanStack Query, scratch card)
   │  HTTPS, JSON, Sanctum session cookie + X-XSRF-TOKEN, X-Currency / X-Country headers
   ▼
Laravel 13
   routes/api.php (/api/v1)  →  Form Requests (validation)  →  Controllers  →  API Resources (explicit JSON)
                                        │
                                        ▼
   Services: CatalogService (filters, sort, pg_trgm search) · Homepage\*Provider · OfferRanking
             CartQuoteService · CheckoutService · DemoPaymentService · KeyRevealService · CurrencyService · SeoSnapshot
   Policies: OrderPolicy (ownership)       Rate limits: login, register, search, payments, reveal
   ▼  Eloquent, SQL transactions, row locks
PostgreSQL 17 (+ pg_trgm)
   users · sellers · products · offers · digital_keys (encrypted) · orders · order_items · payments · key_reveals (audit)
   homepage_sections · exchange_rates · favorites · sessions
```

## Purchase flow

```
Cart (localStorage: offer_id + qty)
  → POST /cart/quote               server prices, stock and region compatibility
  → POST /checkout                 creates the order (pending_payment) with price and fx snapshot; PRICE_CHANGED if the total moved
  → POST /demo-payments/{id}/succeed   Idempotency-Key; transaction: lock order → lock key per item (SKIP LOCKED) → paid
      or /fail                     simulated decline; the order stays pending
  → GET  /orders/{id}              receipt; key status only, never the code
  → POST /orders/{id}/items/{item}/reveal   ownership check → decrypt → marks revealed_at → returns code + activation steps
```

## Homepage

`homepage_sections` rows (`type`, `title`, `position`, `config_json`) are resolved by one provider per type: hero, best sellers,
deals and categories. The SPA picks a component by `type` and silently skips unknown types, so React never contains a product, price or banner text.

## Search

The rank order is exact match, then prefix, then substring, then trigram similarity / word similarity above a threshold. An empty query doesn't scan the
catalog. The header search debounces input, cancels stale requests and works with the keyboard (↑ ↓ Enter Esc).

## Frontend structure

```
frontend/src/
  lib/        api.ts (fetch client, CSRF, error envelope), store.tsx (cart, prefs, session), logic.ts (+ tests), types.ts
  components/ Header, SearchBox, LocaleSwitcher, CategoryDrawer, ProductCard, HomeBlocks, ui.tsx (shared UI, loaders)
  pages/      Home, Store/Search, Product, Cart, Checkout, Orders/OrderDetail/Favorites, Auth
  features/keys/ScratchCard.tsx   canvas foil, coin-edge scraping, progress mask, reveal call
```

In production, Laravel serves the SPA build and injects a server-rendered snapshot of the requested page into `#root`. This is for clients that
don't run JavaScript. JS browsers hide it behind the boot loader until React mounts.
