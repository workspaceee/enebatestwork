# Component specs: measured on eneba.com

Every number below comes from `getComputedStyle` on the live site (desktop 1440px unless noted).
`(screenshot)` means it was measured in pixels on a screenshot (±2px).
Token names refer to `dist/tokens.css` (`--en-…`). Components marked **EXT** are our additions for the assignment; Eneba does not have them.

Global facts that apply everywhere:
- **Square corners.** Buttons, inputs, cards, panels and modals all have `border-radius: 0`. Only badges and chips are rounded.
- **Two-layer depth.** Surfaces sit on `#4618ac` with no borders. Depth comes from darker purple (`#351183`, `#1f0a4d`) or translucent black (`rgba(0,0,0,.2–.3)`). Shadows are used only for things that float.
- **Bold everywhere.** Weight 800 is used 92 times, 600 is used 46 times and 400 is used 41 times. Prices, titles, buttons and labels are all 800.
- **Motion.** Almost everything uses `150ms ease-in-out` on color, background or border.
- **Desktop-first breakpoints.** Queries are `max-width`: 1200 (compact), **930 (tablet: header collapses)** and **600 (mobile)**.

---

## 1. Header + global search (`i_search_focus.jpg`, `i_search_dropdown.jpg`, `m_home.jpg`)
| Part | Spec |
|---|---|
| Wrapper | `max-width: calc(1200px + 40px)`, `padding: 0 20px`, transparent background (page purple) |
| Top row | height 97px: logo (≈155×50), search, then the locale switch, wishlist, cart and account |
| Search box | 550×57, `border: 1px solid #fff`, `padding: 0 10px`, `gap: 10px`, magnifier on the left (input `padding-left: 40px`) |
| Search text | 19px / 19px **800**, white; placeholder "Search for games, top-ups and more" |
| Focused | the form widens (`transition: min-width .15s ease-in-out`), a clear ✕ appears on the right and the page dims with `rgba(0,0,0,.4)` |
| Dropdown | full search width, background `#4618ac`, rows split by `rgba(255,255,255,.1)` |
| Query suggestions | 40px rows: icon plus 15px/400 white text (for example "cyberpunk 2077") |
| Product results | 72×102 cover; teal "Digital good" pill (`1px solid #23c299`, radius 10, 12px/14 400, `padding 2px 8px`); title 14px **800** in 2 lines; on the right a "From" label (12px 800 `#b3aac9`), an optional strikethrough old price with a `-67%` badge in `#84e916`, and the price at 18–20px 800 |
| Typo tolerance | "cyberpnk" returns cyberpunk results (Eneba's search is fuzzy, which is what the assignment asks for) |
| Locale | `English EU \| USD`, 14px/600 |
| Icons | ~24px line icons; the cart badge is a 16px circle in `#d32252` with 10px 800 text |
| Auth link | "Log in \| Register", 15px 800 |
| ≤930px | burger, logo, then search, wishlist, cart and account icons. Header height ≈51px; search opens as an overlay (`z-index: 19`) |

## 2. Category nav bar
| Part | Spec |
|---|---|
| Bar | height 50px, background `rgba(0,0,0,.25)` → `--en-bg-nav` |
| Link | 16px/16px **600** `#dcd8e6`, `padding: 10px`; hover turns `#fad318` (`transition: color .15s, background .15s`) |
| "Categories" | burger icon plus label; opens a 400px left drawer (`#4618ac`, items 16px, `padding 10px 20px`, chevrons, backdrop `rgba(0,0,0,.4)`, slide 250ms) |
| NEW badge | teal pill: background `#63e3c2`, text `#1f0a4d`, 10px 800 |
| Promo pill | "Cyber Monday": `linear-gradient(90deg,#d32252,#3c1395)`, radius 5px, `padding 5px 15px`, 16px **800**, 34px high |

## 3. Homepage blocks (`shot_home.jpg`, `full_home.jpg`)
Eneba builds the homepage from independent sections, which is exactly what the assignment asks for: "each block gets its content from its own backend".
| Block | Spec |
|---|---|
| Hero carousel | 1008×288 main slide plus three 144×288 portrait tiles to its right; images are edge to edge (no radius) |
| Category icons row | about 12 items, each a 48px line icon over a 12px 800 label, with chevron arrows for horizontal scroll and an edge fade (`--en-gradient-scroll-fade-*`) |
| Section heading | h2 30px/37.5 **800**, `margin: 10px 0 30px`, optional ⓘ icon |
| Product rail | cards 224px wide with a 20px gap, scrolled horizontally |
| Sections | Recommended for you, Popular gift cards, Top games, Direct Top Ups and SEO text. Section spacing is 30–40px |

## 4. Product card (`shot_store.jpg`, `i_cart_page2.jpg` shows the hover state)
```
┌───────────── 225 ─────────────┐
│ cover 225×315 (5:7, cover)    │  ← optional CASHBACK ribbon (bottom-left): bg #63e3c2, text #1f0a4d 12px 800 uppercase
│                               │  ← wishlist bookmark (top-right) 48×64 (visible on hover / mobile)
├ platform strip 22px ──────────┤  bg rgba(0,0,0,.55): 16px logo + "Steam" 10px 800 rgba(255,255,255,.85)
│ body bg #1f0a4d  pad 15 15 10 │
│ Title 12px/18 800 (2 lines…)  │
│ REGION 12px 800 UPPERCASE     │  teal #23c299 = works for you · pink #e76a8c = other region
│ From 12px 800 #b3aac9         │  (+ old price strikethrough + -67% lime #84e916)
│ $28.74 22px/22 800            │
│ 11% Cashback 12px #84e916     │  (optional)
└───────────────────────────────┘
```
- **Hover (desktop):** the body slides up (`transform .3s ease-in-out`) to show two 35px buttons, gap 10, inside `padding 15px 0 0`: **Add to cart** (yellow) and **View offers** (outline).
- **Cashback variant:** `border: 1px solid #63e3c2` around the whole card.
- **Mobile (≤600):** a horizontal card with a 130px cover on the left; title, region, price and a 70×70 outline "+cart" button sit on the right.

## 5. Store / catalog (`shot_store.jpg`, `shot_search.jpg`, `i_store_bottom.jpg`, `m_store.jpg`)
| Part | Spec |
|---|---|
| Page title | h1 30px/37.5 800 |
| Layout | 220px sidebar, 20px gap, results grid of 4 × 225 |
| Filter group | background `#5825cc`; title button 16px/22.4 **800**, `padding 15px 20px 10px`, chevron toggles collapse (`padding-bottom .15s`); groups are separated by about 2px of page background |
| Price range | two inputs (`rgba(0,0,0,.2)`, `1px solid rgba(255,255,255,.7)`) with "-" between them; the currency is in the title ("Price range (USD)") |
| Select | "All countries": 40px high, `rgba(0,0,0,.2)` + `inset 0 1px 3px #1f0a4d`, value 15px/600 `#b3aac9`, chevron on the right |
| Checkbox list | label 14px/600 white, count on the right (14px `#b3aac9`); box 20×20, `2px solid rgba(255,255,255,.7)`, radius 3, `margin-right 15px`; checked state is yellow with a dark check; "3 more ⌄" link in yellow 14px 800 |
| In-group search | input with a magnifier, for long lists |
| Results bar | "Results found: **1000+**" (14px, bold number) on the left; sort on the right: icon plus "Popularity: Most popular ⌄" (16px **800**, 40px button) |
| Active filters | chips: `#2c0e6c`, 30px high, radius 15, `padding 5px 15px`, "Text: cyberpnk ✕" (key 14px 600, value 14px 400), then a "Clear all" link in yellow 16px |
| Pagination | numbers 16px/24 **800** with `padding 10px`; the current page is yellow `#fad318`, the rest white; arrow buttons 44×57 |
| ≤930 | the sidebar becomes a pill button "Sort and filter (1)" (`border-radius: 40px`, background `#2c0e6c`), which opens a bottom sheet (`#5825cc`, top radius 12, slide-up 250ms) |
| Filter state | lives in the URL (`/store/all?text=cyberpnk`) |

## 6. Product page and seller offers (`shot_product.jpg`, `i_product_offers*.jpg`, `t_product.jpg`)
| Part | Spec |
|---|---|
| Breadcrumbs | 14px/16.8 400 `rgba(255,255,255,.7)`, `›` separators, home icon; hover goes yellow |
| Layout | cover 160×225 on the left; info 790px; featured offer box 350px on the right. The page is wider than other screens (1360 at 1440) |
| Title | h1 **26px/32.5 800** |
| "3 people watching" | 12px, teal dot |
| Key facts grid | 2×2, `gap 24px 16px`. Each fact has a 36px line icon (the teal check means region OK), a title 16px **800** ("Global", "GOG.com", "Digital key", "Instant refunds"), body 12px `#dcd8e6` and links in yellow 12px |
| Wishlist | bookmark 48×64 with a count (10px) |
| Region select | label "Region" 14px 800, select 327×40 |
| Important notice | `#351183` background, `border: 2px solid #fad318`, `padding 15px 20px`, `gap 15px`, yellow ⓘ, title yellow 15px 800, body 13px/19.5 |
| **Featured offer box** | `#5825cc`, `padding 20px 20px 15px`, `box-shadow 0 3px 9px rgba(0,0,0,.25)`. Inside: "FEATURED OFFER" (10px 800 yellow uppercase), price 30px 800 with "Price is not final ⓘ" (12px `#dcd8e6`), wallet buttons, a row of **Buy now** (yellow, 243×35) and an outline **+cart** button (52×35), then a footer link "+22 offers from $28.74" (yellow 14px) |
| Section title | "Recommended offers ⓘ" and "**22** other offers" (the number is teal 18px 800), 18px 800 |
| **Offer row** | `background: rgba(0,0,0,.3)`, `padding: 20px`, min-height 80, gap between rows 8px, `transition: background-color .2s` |
| Offer row, left side | 40px circular seller logo; seller name 14px **600** with a teal verified check; a second line with ★ (yellow) "9.77 **Superb** rating ⓘ" at 11px 800 `rgba(255,255,255,.85)`, or "Verified by Eneba" for the featured offer |
| Offer row, right side | price 20px/25 **800** with ⓘ; optional "Lowest price" badge (`1px solid #fff`, radius 10, `2px 7px`, 11px 800); **Buy now** outline button 86×35 (`transition .2s`) |
| Load more | centered outline button "Load 19 more offers" |
| Recently viewed | product card rail |
| Loading | skeleton blocks `#7a4edf` at 50% with a shimmer sweep (`t_product.jpg`) |

## 7. Cart and checkout (`i_cart_after_add.jpg`, `i_cart_page.jpg`, `i_cart_page2.jpg`)
**Added-to-cart modal:** backdrop `rgba(0,0,0,.55)`; dialog 500×300 `#4618ac`, `padding 40px`; cart-check illustration (white plus teal check); title "Added to cart" 20px/26 **800**; "You have **1 item** in your cart" 15px; buttons **Continue shopping** (yellow) and **View cart** (outline), 35px each, side by side.

**Checkout page** (`/checkout`):
| Part | Spec |
|---|---|
| Header | `#351183`, height 94, `padding 23px 20px`; logo, then the stepper, then the locale switch. No search here (focused flow) |
| Stepper | 3 steps: 24px numbered circles joined by 1px lines; active step teal `#23c299` (label 12px 600), next steps `rgba(255,255,255,.4)`. Labels: Cart, Payment, Get your product |
| Columns | cart 635px, a 20px gap, then delivery and summary 355px; panels are `#351183` with `padding 20px` |
| "My cart" | 18px/22 800 |
| Cart item | 90×127 cover; "Sold by" 12px 800, seller logo and name; title 14px/20 **800**; "Digital product ⓘ" 12px `rgba(255,255,255,.7)`; wishlist and trash icons; qty stepper `-  1  +` (25×25 buttons, 20px 600); line price 14px **800** |
| Delivery | "Where to deliver the order?" 16px 800; Email label 12px with a `*` in `#b3aac9`; input 40px; "Remember me" checkbox |
| Summary | "Summary" 18px 800; **Proceed to checkout** (yellow, full width, 35px); rows "1 product … $30.17" and "Service fee ⓘ … --" (12/14px); a divider; "Total:" 18px 800 and a total of **30px 800**; consent checkboxes (12px `#b3aac9`, links yellow); "Got discount code? ⌄" accordion with an Apply outline button |
| Below | "Inspired by your picks" card rail inside a `#351183` panel |
| Footer strip | white 41px band with payment logos, then `#1f0a4d` with "Shopping on Eneba is risk-free & easy!" |

## 8. Authentication (`shot_login.jpg`, my.eneba.com)
| Part | Spec |
|---|---|
| Page | background `#1f0a4d`-ish deep purple; logo top-left; big greeting on the left at about 80px **800** ("Hi! It's nice to see you!") |
| Card | 380px wide, `#4618ac`, `padding 40px` |
| Title | "Log in" 20px 800, then "New user? **Create account**" (12px, link yellow 800) |
| Social buttons | 300×40 full width, 13px 800: Google (white, black text), Facebook (`#4f6bff`-ish, white text), Apple (black); a 4-icon row (Steam, Discord, Twitch, X) in 1px `rgba(255,255,255,.25)` boxes |
| Divider | "or" between hairlines |
| Email | 56px input (`rgba(0,0,0,.2)`), placeholder "Email" |
| Primary | "Get magic link" yellow, 36px |
| Secondary | "Log in with password", outline, 36px |
| Footer | locale, links 14px 800, copyright 12px |

## 9. Footer
`rgba(0,0,0,.7)` over page purple. Column heads are 14px 800 white; links are 12px/18 `#dcd8e6` with `padding 3px 0`.

## 10. States
| State | Eneba pattern | Token |
|---|---|---|
| Loading | skeleton `#7a4edf` @ .5 with shimmer 1.2s; spinner 14px white-on-white-30 | `--en-skeleton-*`, `.en-skeleton`, `.en-spinner` |
| Full-page loading | 70px ring `8px #fff` with a teal top segment, 2s linear | `teal.500` |
| Empty | heading plus muted text plus a yellow CTA (same type scale) | `text.muted`, `button.primary` |
| Error (form) | `outline: 1px solid #e76a8c` on the input; message in pink | `--en-input-error-outline` |
| Disabled | `opacity: .5; pointer-events: none` | `--en-button-disabled-opacity` |
| Success | teal `#23c299` (stepper, verified, region OK) | `status.success` |
| Toast / modal enter | `opacity 0→1` plus `translateY(-10px→0)`, 200ms | keyframes `en-modal-in` |

## 11. EXT: Scratch-to-reveal key card (from the assignment spec, not on eneba.com)
Built only from Eneba primitives so that it looks native:
| Part | Spec |
|---|---|
| Card | `#1f0a4d` background, `1px solid #63e3c2` (the same treatment as the cashback card), no radius, `padding 20px` |
| Overline | "YOUR DIGITAL KEY" (10px 800 yellow uppercase, like "FEATURED OFFER") |
| Cover (canvas) | `linear-gradient(135deg,#c5b1f1,#ece5fa 45%,#b3aac9)` (metallic lavender), with the hint "Scratch with your finger or mouse" in `#351183` at 14px 800 |
| Brush | 36px round, `globalCompositeOperation = 'destination-out'` |
| Threshold | **0.6**: when 60% is cleared, `POST /reveal`. Until then the frontend never holds the key |
| Revealed | code in `font.family.code`, 22px, `letter-spacing 2px`, teal accent; **Copy** is an outline button; an a11y fallback button "Show code" is always present |
| Reduced motion | skip the fade and reveal instantly |

---

## v1.1 additions (EXT, built only from tokens)

### Product card v2: same size everywhere
- Frame: cover `aspect-ratio: var(--en-card-cover-ratio)` (5:7) + body `--en-card-body-height` (132px). The card height never depends on content.
- Cover overlays: discount badge top-left (`--en-card-discount-badge-bg` lime, dark text, `-67%`), optional cashback badge below it, wishlist button top-right (always on touch, on hover with a pointer).
- Platform strip (28px) in the platform's brand colour `--en-platform-{steam|xbox|playstation|nintendo|gog|ea}-bg`, with a vector logo, the platform name and the key type (Key / Gift card / Subscription).
- Body: title clamped to 2 lines (36px fixed), region row (flag + name + teal/pink dot = works / doesn't work for the visitor), then "From" + old price struck through + price 22px.
- Hover: card lifts `--en-card-hover-lift`, cover scales `--en-card-image-zoom` (600ms ease-out), body slides up `--en-card-cta-height` + 10px to reveal Add to cart / View offers. Only transform and opacity are animated.

### Hero banner
- 440px stage. Slides crossfade in 700ms, with a slow Ken Burns zoom (transform only). Auto-advances every 6.5s and pauses on hover or focus. The next image is preloaded.
- Each slide: official logo, tagline, platform badge, discount, old/new price, Buy now and View offers.
- Below: 5 tabs with a thumbnail and a yellow progress bar (`scaleX`) for the current slide. On mobile they become 6px progress bars.

### Scratch key card (v1.4, production)
- API: `<ScratchCard product revealKey />`. `revealKey` is `async () => code` and is called once, on the first scratch (`POST /orders/{id}/items/{item}/reveal`). If it fails, the card shows "We couldn't load your key. Try again" (role=alert) with a retry button, and the foil stays.
- Compact code row (56px, 52px on mobile): key icon | 36px code slot | Copy (disabled until revealed). A 2px teal progress line runs along the bottom.
- Interaction zone: the whole code row plus a margin (80px tall, 6px inset) captures the pointer. The coin is shown and can scratch anywhere in it, with `touch-action: none` and no text selection.
- Foil: brushed silver-lavender metal (`#e4e0ee → #bab2cf`), fine grain, diamond micro-print in `#4618ac` at 9%, debossed label "SCRATCH TO REVEAL" in `#351183`. It is repainted after Metropolis loads.
- Coin: a 30px real 3D coin that fits inside the 36px strip (two SVG faces + 6 rim layers, about 3.3px thick, perspective 200px) with a soft contact shadow.
  - States, all smoothed in one requestAnimationFrame loop that sleeps when settled:
    - rest: on the left end of the strip, with a 2.4s CSS bob
    - hover: follows the pointer, flat, tilted 16° toward the viewer
    - press: rotateY 62° onto its edge, with the shadow tightening to a contact spot
    - lean: up to ±14° by pointer speed
    - done: flips 360° upward and fades out
  - On touch it rests on the strip, follows the finger while dragging, and glides back on release.
- Stroke: a coin-edge scrape at the same angle as the coin's visible edge. Blade stamps every 1.2px with jittered length, chipped borders and rare foil crumbs. Shavings spray against the drag direction (at most 48, about 0.4s each).
- Reveal: at 60% (64×12 mask, measured every 80ms) the foil crumbles, segments un-blur with a 70ms stagger, and a teal ring pulses once. The code becomes selectable only after the pointer is released.
- Lifecycle: all timers and animation frames are cancelled on unmount (StrictMode-safe). Resize re-measures the strip until the first scratch. Reduced motion means no shavings, bob, sheen or spring.
