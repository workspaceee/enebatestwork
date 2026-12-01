# eneba-design-tokens

Design tokens and component specs for the **Eneba Intern Assignment 2027** marketplace.
Everything was **measured on eneba.com** on 2026-11-30 from the real CSS bundles and computed styles on 7 pages at 3 viewport widths. Nothing was guessed.
Method and raw data: [`docs/EVIDENCE.md`](docs/EVIDENCE.md).

## What's inside
| File | Use it for |
|---|---|
| `dist/tokens.css` | CSS custom properties (`--en-*`): primitives, semantic tokens, component tokens. Import once. |
| `dist/fonts.css` + `dist/fonts/` | Metropolis `@font-face` (woff2 bundled) with Eneba's exact weight mapping (600 = Medium, 800 = Bold) |
| `dist/base.css` | Body/heading defaults + ready primitives: `.en-btn--primary/outline/pink/ghost`, `.en-input`, `.en-check`, `.en-switch`, `.en-chip`, `.en-badge`, `.en-region`, `.en-notice`, `.en-skeleton`, `.en-spinner`, `.en-modal`, focus ring, reduced-motion |
| `dist/text-styles.css` | `.en-text-card-price`, `.en-text-offer-price`, `.en-text-heading-page`… (23 composite styles) |
| `dist/tokens.ts` | Typed, resolved tokens + `cssVar` map + `media` queries + `formatPrice(minor)` for React + TS |
| `dist/tokens.json` | W3C Design Tokens (DTCG) format: Figma Tokens Studio, Style Dictionary |
| `dist/tailwind.preset.cjs` | Tailwind preset (colors via CSS vars, desktop-first `tablet:` / `mobile:` screens, Eneba keyframes) |
| `dist/contrast-report.md` | WCAG contrast for key pairs |
| `docs/COMPONENT_SPECS.md` | Measured anatomy: header/search, nav, home blocks, product card, catalog filters/sort/pagination, offers table, cart/checkout, login, states, scratch card |
| `docs/EVIDENCE.md` | Method, usage statistics, insights, limitations |
| `src/tokens.source.mjs` | **Single source of truth.** Edit here, then run `node scripts/build.mjs` |

## Quick start (React + Vite + TypeScript, CSS Modules as in the ТЗ)
```bash
# fonts are bundled in dist/fonts (Metropolis, public domain); no install needed
# copy this folder into your repo, e.g. resources/js/styles/eneba-design-tokens
```
```ts
// main.tsx
import './styles/eneba-design-tokens/dist/fonts.css';
import './styles/eneba-design-tokens/dist/tokens.css';
import './styles/eneba-design-tokens/dist/base.css';
import './styles/eneba-design-tokens/dist/text-styles.css';
```
```css
/* ProductCard.module.css */
.card { width: var(--en-card-width); background: var(--en-card-body-bg); }
.body { padding: var(--en-card-body-padding); transition: transform var(--en-duration-card) var(--en-easing-standard); }
.region { composes: en-region from global; }
.price { font: var(--en-text-card-price); }
```
```tsx
import { tokens, cssVar, media, formatPrice } from './styles/eneba-design-tokens/dist/tokens';
formatPrice(2874);              // "$28.74" (prices are integer minor units, per ТЗ)
tokens.color.yellow[500];        // "#fad318"
cssVar['semantic.region.restricted']; // "var(--en-region-restricted)"
window.matchMedia(media.tablet); // "(max-width: 930px)"
```
**Tailwind** (optional): `presets: [require('./eneba-design-tokens/dist/tailwind.preset.cjs')]` → `bg-bg-page text-text-primary bg-yellow-500 shadow-dropdown tablet:hidden`.

**Figma:** import `dist/tokens.json` with the Tokens Studio plugin.

## Token architecture
```
primitive  (purple.700 = #4618ac, yellow.500 = #fad318 …)     ← raw measured palette
   ↓ referenced by
semantic   (bg.page, text.subtle, accent.primary, region.ok …) ← use these in pages
   ↓ referenced by
component  (button.primary-bg, card.body-bg, offer.row-bg …)  ← use these in components
```
In CSS, references stay live (`--en-bg-page: var(--en-color-purple-700)`), so a theme change flows through everything.

## The Eneba look in 6 rules
1. Page `#4618ac`, panels `#351183` / `#5825cc`, card bodies `#1f0a4d`; depth comes from darker purple, not borders.
2. A single accent, yellow `#fad318`, for CTAs, links and checked states. Text on yellow is **black**.
3. **Square corners** on buttons, inputs, cards, panels and modals. Only badges and chips are rounded.
4. Metropolis, mostly **800** weight. Small sizes (12–16px) carry most of the UI; prices are 20–30px 800.
5. Teal `#23c299` = OK/success/region works. Pink `#e76a8c` = other region/attention. Lime `#84e916` = discount.
6. `150ms ease-in-out` on everything. Desktop-first breakpoints: **930px** (tablet) and **600px** (mobile).

## Legal / scope
This contains values (colors, sizes) and our own CSS. It does **not** include Eneba's logo, images or source code (ТЗ §10). Metropolis is public domain (Unlicense, files from `@fontsource/metropolis`, license in `dist/fonts/`). Items marked `[EXT]` (focus ring, code font, scratch card) are our additions for accessibility and the assignment.

## Live guide

The SPA imports the built outputs from `dist/` (see `frontend/`, styles wired as `@tokens`).
After editing `src/tokens.source.mjs`, run `node scripts/build.mjs` to regenerate `dist/`.

## Assets (`assets/`)

| Folder | What | Source |
|---|---|---|
| `platforms/` | Steam, Xbox, PlayStation, Nintendo, GOG, EA as vector SVG | simple-icons@12 (CC0 paths) |
| `flags/` | Region flags US, EU, Global, GB, PL, UA | simple flag/globe SVGs |

Product covers, seller logos and banner art are **not** part of this package: the app ships its own media
(`marketplace/public/media/`, sourced from the official Steam CDN — see `assets.json` there). Platform and flag
marks belong to their owners and are used for identification in a non-commercial demo.

Cover proportions on Eneba vary (300×421, 300×450, 264×352…), so cards use a fixed `--en-card-cover-ratio: 5 / 7` frame with `object-fit: cover`.
Images are official product art and trademarks of their owners. They are used here for an educational assignment and are not part of `dist/`.

## Currency

The app uses USD-based daily rates: European Central Bank via frankfurter.dev (EUR, GBP, PLN) and NBU (UAH),
with the used rate snapshotted on the order. Prices are stored as integer minor units and formatted with
`Intl.NumberFormat` (USD en-US, EUR en-IE, GBP en-GB, PLN pl-PL, UAH uk-UA).
