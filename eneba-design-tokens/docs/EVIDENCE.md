# Evidence: how the tokens were measured

**Date:** 2026-11-30 · **Locale:** EN / USD (geo: US) · **Viewports:** 1440×900, 768×1024, 390×844 (mobile UA, touch)

## Method
1. **Raw CSS.** Downloaded the four production CSS bundles that eneba.com loads (208 KB combined):
   `main.2f5dc8e4172802403457.css`, `6856.f8b905dd231bd1625d8d.css`, `1134.29aedc33a651fe2c37f4.css`, `2946.7e9549e761255fb4f5b3.css`.
   Class names are hashed CSS Modules (`.pr0yIU`, `.w6wAha`…), so there are **no CSS custom properties** on Eneba. All tokens were reverse-engineered from the values.
2. **Frequency analysis.** Counted every hex/rgba, font-size, weight, radius, shadow, transition, media query and z-index (Python regex over the bundles).
3. **Computed styles.** Headless Chrome (Playwright) opened Home, Store, Search (`?text=cyberpnk`), Product (Cyberpunk 2077 UE GOG), Checkout (via Add to cart → View cart), Login (my.eneba.com) and the Categories drawer. For each page it walked all visible elements and recorded `color / background / font / radius / shadow / border` usage counts, plus targeted anatomy (search box, card, offer rows, filters, modal, cart).
4. **Interactions.** Focused search + typed a typo, hovered a product card, opened sort, opened categories, added to cart, opened the cart.
5. **Screenshots** of every state were captured as the working reference during the measurement.

The scrape/measure scripts are not part of this public repo on purpose: the ТЗ forbids redistributing Eneba's code and assets, and the pipeline is our tooling rather than the deliverable. The method above is complete enough to repeat the measurement.

## Top findings (counts = occurrences)

**CSS bundle colors:** `#fff` 128 · `#fad318` 97 · `#351183` 46 · `#b3aac9` 43 · `rgba(255,255,255,.7)` 34 · `#4618ac` 34 · `#23c299` 32 · `#1f0a4d` 23 · `rgba(255,255,255,.4)` 22 · `rgba(255,255,255,.1)` 21 · `#5825cc` 20 · `#f0a613` 18 · `#e76a8c` 18 · `#dcd8e6` 16 · `#d32252` 13 · `#2c0e6c` 10 · `#3c1395` 9 · `#c5b1f1` 8 · `#3ddcb3` 6 · `#84e916` 4 · `#eb002e` 3

**Computed text colors (home):** white 250 · white-85 66 · `#b3aac9` 66 · black 53 (on yellow) · `#84e916` 48 · `#23c299` 41 · `#1f0a4d` 35 · `#dcd8e6` 30

**Computed backgrounds (home):** `#1f0a4d` 166 (card bodies) · `#fad318` 53 · `rgba(0,0,0,.55)` 50 · `#63e3c2` 35 · `#5825cc` 7 · `#351183` 6 · `#4618ac` 5

**Font sizes (CSS, rem×10 = px):** 12px ×88 · 14px ×70 · 16px ×20 · 10px ×15 · 20px ×14 · 15px ×10 · 18px ×8 · 13px ×7 · 24px ×6 · 30px ×4 · fluid `calc(1.68rem + .267vw)` ≤1200px

**Weights:** 800 ×92 · 600 ×46 · 400 ×41 (700/900 appear in computed styles but render with the Bold file)

**Radius:** `50%` ×11 · 3px ×5 · 5px ×4 · 0 ×4 · 12px · 20px · 40px · 10px (computed on store: 3px ×40, 10px ×22)

**Transitions:** `150ms ease-in-out` ×94 · `250ms` ×19 · `.1s ease-out` ×7 · `.2s` offers · `.3s` card hover

**Media queries:** `max-width:600px` ×55 · `930px` ×35 · `hover:none/hover` ×61 · `min-width:601px` ×30 · `1200px` ×19 · `400px` ×18

**Fonts:** `@font-face metropolis` → Regular=400, **Medium=600**, **Bold=800**; `metropolis-monospace` (private) 400/600/800. Body: `font: 1.6rem/1.5 "metropolis",Arial,Helvetica,sans-serif`; `html{font-size:62.5%}`.

## Insights that matter for the assignment
- **Region color is semantic.** For a US visitor, `GLOBAL` / `UNITED STATES` are teal `#23c299`, while `EUROPE` / `ARGENTINA` / `LATIN AMERICA` are pink `#e76a8c`. That is the "regional compatibility warning" from the ТЗ. Tokens: `--en-region-ok`, `--en-region-restricted`.
- **Search is typo-tolerant.** "cyberpnk" returned 202 cyberpunk results plus suggestions, so the assignment's fuzzy search matches Eneba.
- **Filter state lives in the URL** (`?text=`), and chips + "Clear all" mirror it.
- **Checkout is a separate focused shell** (no search; stepper Cart → Payment → Get your product).
- **Square UI.** 0 radius on all interactive surfaces is the strongest part of the "Eneba feel" after the purple/yellow pair.

## Limitations (honest)
- Opening `/checkout` **directly** returns a Cloudflare challenge. The cart was captured only through the real flow (Add to cart → View cart). The payment step and the key delivery page need a real purchase, so **they were not measured**. The scratch card is therefore marked EXT and built from Eneba primitives.
- Values tagged `screenshot` (thumb sizes, a few gaps, the login card, display size) are pixel-measured (±2px), not read from CSS.
- Eneba runs A/B tests and seasonal promos (Cyber Monday at capture time). Promo gradients and banner content are seasonal; the core palette and components are stable across all bundles.
- The logo, product images, illustrations and private fonts are **not included** (ТЗ §10: do not copy protected assets). Metropolis itself is public domain.
