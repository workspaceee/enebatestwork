# NemX marketplace: plan

## Решения владельца (30.11.2026, чат 2)
1. Язык интерфейса: English
2. Название: **NemX**, логотип рисует агент (SVG на токенах)
3. Картинки: официальные обложки Steam (library_600x900 / library_hero / logo), подпись © издателей
4. Вход: email + пароль (Laravel Sanctum) **и** Google (Laravel Socialite, нужен OAuth-клиент владельца)
5. Хостинг: Render + Neon

## Phase 0-1 (токены, гайд, скретч-карта v1.4): COMPLETED in chat 1 (guide moved to /app/legacy)

## Phase 2: Production stack + full purchase path (IN PROGRESS, chat 2)
- [x] scripts/dev-up.sh: PHP 8.3, Composer, PostgreSQL 17 + pg_trgm, Laravel on :8002
- [x] marketplace/ Laravel 13: schema ТЗ §8 + exchange_rates, seed 28 products / 3 fictional sellers / encrypted DEMO keys
- [x] API /api/v1: meta, homepage (4 providers), products (filters/sort/pagination), search (pg_trgm), offers (Best for you), cart/quote, register/login/logout/me, favorites, checkout (PRICE_CHANGED), demo payments (idempotent, FOR UPDATE SKIP LOCKED), orders, reveal
- [x] Google OAuth routes (Socialite) — inactive until GOOGLE_CLIENT_ID/SECRET are provided
- [x] backend/server.py = thin proxy to Laravel (preview only)
- [x] frontend/ Vite 8 + React 19 + TS + TanStack Query, tokens from eneba-design-tokens/dist, ScratchCard ported
- [x] PHPUnit: 14 feature tests (ТЗ §12) green; Vitest: 5 tests green
- [x] testing_agent_v3 iteration_4: ~90% pass; fixed: Sanctum wildcard preview hosts, price filter min+max, mobile header overflow, Apply wrap, rating wrap, JSON 401 without Accept, APP_DEBUG=false, nav active state, Google callback URL from request host
- [x] UI polish (iterations 5-6, 100% pass): region & currency panel, custom sort listbox, card heart/hover gap, resting coin, redesigned offer rows, blur-first form validation with specific messages, unified page heads, centered empty states
- [x] Hardening: security headers + CSP, no-store on API, global API throttle, quote throttle, prod .env.example (APP_DEBUG=false, SESSION_ENCRYPT=true)
- [x] Iteration 7 (~97%, Esc bug fixed after): 2K/4K breakpoints (container 1520/1960/2600), fly-to-cart + cart bump, filled cart pill, search v2 (/ shortcut, popular, recent, kbd hints), hero v2, platform tiles v2
- [x] Iteration 8 (100%): header Log in + Register, Eneba-style left category drawer (2 levels, from /meta), compact 'Shop by platform' moved above products (homepage section positions 1 hero, 2 categories, 3 best sellers, 4 deals)
- [x] Iteration 9 (100%): AI/crawler visibility: SeoSnapshot (server-rendered #root + title/meta/canonical/OG/JSON-LD) via Vite plugin in dev and Laravel SPA route in prod, robots.txt (GPTBot/ChatGPT-User/OAI-SearchBot), sitemap.xml, public GET /session (no 401 in console)
- [ ] Google OAuth: waiting for owner's GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET

## Phase 3: Deploy + docs (NEXT)
- Dockerfile (build SPA -> marketplace/public/spa.html + assets), render.yaml, Neon DATABASE_URL + APP_KEY via secrets
- README, docs/architecture.md, docs/decisions.md (all ОТКЛОНЕНИЯ), docs/ai-log.md
- Prod smoke on Render URL
