# AI log

The assignment asks for the **full** agent conversation: every prompt and every full response.

- **Prompt and instruction materials:** `docs/ai-log/` — the master specification prompt (ТЗ v1.0) I wrote for the agent, plus the production-rebuild instructions, the execution plan and the design brief it worked from.
- **This file:** a readable index of those sessions. It records what I asked for, what the agent produced, what I checked by hand
  and what I decided. It was put together from the session transcripts, the commit messages.
  It doesn't replace the transcripts.

Tools: an agentic coding assistant on the Emergent platform (writes code, runs the terminal, drives browser tests, generated the
coin image). The agent wrote most of the code. My part was the spec, the product and design decisions, manual testing, bug reports,
reviewing every summary and test report, and deciding what to fix or accept. I worked in Russian; the app UI and the docs are in English.

## How I worked with the agent

The loop from spec §14: **formulate → ask for a plan → small change → verify (tests + manual run) → read the summary → commit.**

- One request per step, with concrete acceptance criteria (sizes, viewports, states). Most of my messages were feedback on what I saw
  in the preview: a screenshot plus "this is wrong, I expect that".
- The agent could not pick libraries or versions without checking the official docs.
- Each larger step ended with an independent browser test run (12 iterations in total)
  plus PHPUnit / Vitest. I read the reports and chose which findings to fix.
- Every step is a commit; the commit message is the agent's summary I reviewed.

## Timeline

### Session 1: research and design tokens

| My request | What came out | My check / decision |
|---|---|---|
| Measure what "Eneba styling" means before any UI: colours, type, spacing, states | `eneba-design-tokens/`: ~380 tokens + 23 text styles, CSS/TS/JSON/Tailwind, every value traced in `EVIDENCE.md` (7 pages × 3 viewports) | Tokens are the single source of style; no hard-coded colours in components |
| Rework product cards, banners, seller logos, currency, key block | Fixed 5:7 cover frame (Eneba covers come in 300×421, 300×450, 264×352), platform colour strip, region flag with works/doesn't-work dot, currency switch with live ECB rates, hero carousel | Kept the currency switch as an extra; region is checked before payment |
| Scratch card v1 → v1.4 | Ticket-style card, canvas foil, reveal at 60 % | I iterated several rounds: one-line 56 px field, **no confetti**, Eneba-style violet foil instead of lottery silver, a coin that scratches with its edge, coin shrunk 44 → 30 px so it fits the 36 px strip on a 390 px phone |

Test iterations 1–3: file serving / path traversal, currency and region logic, scratch card on desktop and touch. One bug fixed:
clipboard copy without permission threw an unhandled rejection.
Commits: `9fc59b4`, `3ba14e3`, `962b1a5`, `fa2391f`, `ee0aced`, `a67267d`.

### Session 2: spec and production rebuild

- **Spec:** `docs/brief/tz.html` (ТЗ v1.0): stack and why, data model, API contract, security flow, tests, 7-day plan, AI workflow.
- **Audit of the first prototype** (`docs/ai-log/NEXT_CHAT_PRODUCTION.md`): Python backend (PDF requires PHP/Go), hardcoded data,
  assets pulled from Eneba's CDN, real seller names. I decided to rebuild instead of patching.
- **My decisions:** Laravel 13 + PostgreSQL 17 + Sanctum; own brand **NemX** with fictional sellers; official publisher art instead
  of Eneba's CDN; demo payment provider only (no card data at all); key revealed only on scratch, ownership checked on the server.

| My request | What came out | Found in testing / fixed |
|---|---|---|
| Full purchase path on the new stack | Catalog, typo-tolerant search (`cyberpnk` → Cyberpunk 2077, `pg_trgm`), filters in the URL, offers with ranking reason, server-side cart total, idempotent Pay, scratch reveal | Iteration 4: login lost on reload (Sanctum stateful domain pointed to an old preview host), price filter kept only the max, 390 px header overflow, a 500 with stack details → now a clean "log in" error and debug off |
| Offer rows like real seller cards, honest form validation | Seller card with stock states, "Best for you" / "Lowest price", region warning; errors on blur, specific messages, password checklist | Iteration 6: all passed |
| 2K monitors, fly-to-cart effect, better search | Wider containers per breakpoint, 6 columns at 2560 px, arc animation into the cart, `/` shortcut, recent searches | Iteration 7: Esc with text in the search box didn't close it, fixed |
| Log in / Register buttons, left category drawer, platform block above products | Drawer built from server data, Esc / overlay / focus handling | Iteration 8: all passed |
| "ChatGPT can't read my pages" | Server-rendered snapshot (title, meta, canonical, OG, JSON-LD), `robots.txt` for GPTBot / ChatGPT-User, `sitemap.xml` | Iteration 9: verified without JS as GPTBot; keys never appear in the snapshot |

Commits: `7ca06ff`, `14960fe`, `9dcc617`, `ebea125`, `2edd876`, `5d114f4`.

### Session 3: bug fixes, full review, repository prep (30 Nov 2026)

Bugs I found while clicking through the app and reported:

1. **Reload showed raw HTML** (the crawler snapshot) before the app mounted. I asked for a loader in the project palette, then
   narrowed it to **"just a few semicircles, minimal"**. Result: inline boot splash with three arcs, hidden once React mounts,
   still readable snapshot for clients without JS.
2. **"Demo payment doesn't work."** Reproduced: the backend was fine; the *Simulate a declined payment* switch stayed on, so every
   Pay was declined again. Now it resets after a decline and the button says "(will be declined)".
3. **Coin visible only on hover.** Cause: 3D CSS (`preserve-3d`, `backface-visibility`) plus an idle animation that some engines
   drop. Replaced with a flat 2D coin and a generated coin in the NemX logo style.

Then I asked for a full review, so the app wouldn't fail on any path a reviewer might take. Iteration 10 (Chromium, Firefox, WebKit) confirmed the three
fixes and found more: the key-card title collapsed to 7 px on a 390 px phone, a React warning on `/checkout?order=`, guest buttons
flashing while the session loads, demo stock running out, hero text not matching the real offer count. All fixed. Iteration 11: 100 %.

Repository prep I asked for: security and outdated-package check (`docs/security-check.md`): 34 npm advisories, all in ~60 unused
template packages, removed → 0; `composer audit` clean; CORS no longer `*` with credentials; strict types in the scratch card; README,
`decisions.md`, `architecture.md`. Iteration 12: no regressions, PHPUnit 21/21.

### Session 4: database, preview outage, deploy prep (30 Nov 2026)

- **Neon:** I asked for a new, separate Neon database. Created in Frankfurt, migrations and seed ran
  (28 products, 3 sellers, 49 offers, 218 demo keys).
- **"Preview doesn't load."** Pages hung on skeletons. Diagnosis: the preview container talks to Neon in Frankfurt at ~300 ms per
  query; a home page needs dozens of queries and `artisan serve` ran a single worker (`PHP_CLI_SERVER_WORKERS` is ignored without
  `--no-reload`). Fix: preview uses local PostgreSQL, Neon is kept for production next to it; 4 workers with `--no-reload`.
  The page went from timing out to 0.2 s per API call.
- **Canonical hardening:** an unknown path like `/x"><script>…` used to be echoed into `canonical` (escaped, so not executable, but
  wrong). Unknown paths now return 404 with canonical `/`; in production the origin comes from `APP_URL`, not the Host header.
  New PHPUnit test, 22/22.
- **Deploy prep:** `Dockerfile` (Vite build → Laravel serves SPA + API on one origin), `render.yaml` (Frankfurt, free plan),
  start script that migrates and seeds once. Checked by running the production build locally: `/`, `/p/elden-ring`, assets,
  media and `/api/v1/health` all 200, unknown path 404.
- **Open item:** database credentials were pasted into the chat during setup; they have to be rotated in Neon before going live.

## What I verified myself

- Walked through the purchase path by hand (desktop and phone): search → product → offers → cart → checkout → decline → pay →
  receipt → scratch → copy → reload → reveal again.
- Reported every visual bug above from my own testing, with screenshots.
- Read every test report and decided which findings to fix and which to accept (`decisions.md` §4).
- **My own notes:** I wrote the master spec (ТЗ v1.0, `docs/brief/tz.html`) and the follow-up instructions in `docs/ai-log/` myself, and the product decisions in this log (the NemX brand, fictional sellers, demo-only payments, region warning before payment) are mine. I reviewed every session summary against the running app before accepting it, and I can walk through the checkout → key-reveal chain and the data model in the code.
