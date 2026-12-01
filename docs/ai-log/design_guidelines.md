{
  "brand": {
    "name": "NemX",
    "positioning": [
      "Eneba-direction marketplace UI (square, bold, purple/yellow) with NemX-specific motifs: ticket/perforation + key reveal coin",
      "Trust-first: clear region compatibility + transparent demo payment messaging",
      "No fake urgency, no autoplay without pause"
    ],
    "style_source": {
      "only_source_of_truth": [
        "/app/eneba-design-tokens/dist/tokens.css (CSS vars --en-*)",
        "/app/eneba-design-tokens/dist/text-styles.css",
        "/app/eneba-design-tokens/dist/fonts.css (Metropolis 400/600/800 mapping)",
        "/app/eneba-design-tokens/dist/base.css",
        "/app/eneba-design-tokens/docs/COMPONENT_SPECS.md",
        "/app/frontend/src/guide/specimens/*.js",
        "/app/frontend/src/guide/components.css"
      ],
      "rule": "Do not invent new palette/typography/spacing/timing. Use tokens + measured specs only."
    }
  },

  "design_tokens_usage": {
    "imports_global": [
      "import 'eneba-design-tokens/dist/tokens.css'",
      "import 'eneba-design-tokens/dist/fonts.css'",
      "import 'eneba-design-tokens/dist/text-styles.css'",
      "import 'eneba-design-tokens/dist/base.css'"
    ],
    "core_semantics": {
      "page_bg": "var(--en-bg-page)",
      "surface": "var(--en-bg-surface)",
      "surface_raised": "var(--en-bg-surface-raised)",
      "surface_sunken": "var(--en-bg-surface-sunken)",
      "text_primary": "var(--en-text-primary)",
      "text_secondary": "var(--en-text-secondary)",
      "text_muted": "var(--en-text-muted)",
      "text_soft": "var(--en-text-soft)",
      "accent_primary": "var(--en-accent-primary)",
      "accent_primary_hover": "var(--en-accent-primary-hover)",
      "focus_ring": "var(--en-shadow-focus) / :focus-visible outline 2px solid var(--en-status-focus)"
    },
    "radius_rule": {
      "default": "var(--en-radius-none)",
      "allowed_rounding": [
        "badges: var(--en-radius-lg)",
        "chips: var(--en-radius-2xl)",
        "promo pill: var(--en-radius-md)",
        "mobile sort/filter pill: var(--en-radius-pill)",
        "avatars/logos: var(--en-radius-full)"
      ]
    },
    "type_styles": {
      "use_classes": [
        ".en-text-heading-page",
        ".en-text-heading-product",
        ".en-text-heading-panel",
        ".en-text-heading-sub",
        ".en-text-body",
        ".en-text-body-sm",
        ".en-text-caption",
        ".en-text-button",
        ".en-text-card-title",
        ".en-text-offer-price",
        ".en-text-price-total",
        ".en-text-overline",
        ".en-text-search-input"
      ],
      "weights": "Use 800 for titles/prices/buttons; 600 for nav/labels; 400 for body. (See COMPONENT_SPECS.md global facts)"
    }
  },

  "layout_grid": {
    "container": {
      "class": "en-container",
      "spec": "max-width: calc(var(--en-layout-container-max) + 2*var(--en-layout-container-gutter)); padding: 0 var(--en-layout-container-gutter)"
    },
    "breakpoints": {
      "desktop": "1440",
      "tablet": "<=930px (var(--en-bp-lg))",
      "mobile": "<=600px (var(--en-bp-md))",
      "small_mobile": "~390"
    },
    "page_spacing": {
      "section_gap": "var(--en-space-6) to var(--en-space-7) (30–40px) per COMPONENT_SPECS.md",
      "grid_gap": "var(--en-layout-grid-gap) (20px)"
    }
  },

  "logo_svg": {
    "goal": "Simple geometric NemX mark (NOT Eneba 'E' plate). Use only token colors; square geometry; works at 24px icon + 155×50 header.",
    "markup": "<svg width=\"32\" height=\"32\" viewBox=\"0 0 32 32\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" aria-label=\"NemX\">\n  <rect x=\"2\" y=\"2\" width=\"28\" height=\"28\" fill=\"var(--en-bg-surface-sunken)\" stroke=\"var(--en-border-strong)\" stroke-width=\"1\"/>\n  <!-- N built from 3 bars -->\n  <path d=\"M8 23V9h3l6 9V9h3v14h-3l-6-9v9H8z\" fill=\"var(--en-text-primary)\"/>\n  <!-- X accent slash (yellow) -->\n  <path d=\"M22.5 9.5l1.8 1.8-7.8 11.2-1.8-1.8L22.5 9.5z\" fill=\"var(--en-accent-primary)\"/>\n</svg>",
    "wordmark": "Set 'NemX' in Metropolis 800; keep letterspacing normal; no custom font."
  },

  "header_spec": {
    "always_on_pages": true,
    "structure": {
      "top_row": {
        "height": "var(--en-layout-header-top-height) (97px)",
        "left": "NemX logo (mark + wordmark)",
        "center": "Global search combobox (var(--en-search-width) × var(--en-search-height))",
        "right": "Region selector + Currency selector + account + cart badge"
      },
      "nav_row": {
        "height": "var(--en-layout-header-nav-height) (50px)",
        "bg": "var(--en-header-nav-bg)",
        "items": "Categories + category links; optional promo pill uses --en-header-promo-pill-bg"
      }
    },
    "search_combobox": {
      "use_tokens": [
        "--en-search-height",
        "--en-search-width",
        "--en-search-border",
        "--en-search-dropdown-bg",
        "--en-search-backdrop",
        "--en-search-suggestion-height"
      ],
      "behavior": [
        "Typo-tolerant suggestions + results (see HeaderSpecimen.js)",
        "On focus: dim page with backdrop var(--en-search-backdrop)",
        "No autoplay interactions; keyboard navigable listbox",
        "Clear button appears when query non-empty"
      ],
      "a11y": [
        "role=combobox, aria-expanded, aria-controls, aria-activedescendant",
        "results list role=listbox; items role=option"
      ],
      "testids": {
        "input": "header-search-input",
        "clear": "header-search-clear",
        "dropdown": "header-search-dropdown",
        "region": "header-region-select",
        "currency": "header-currency-select",
        "cart": "header-cart-button",
        "account": "header-account-button"
      }
    },
    "responsive": {
      "<=930": "Collapse to burger + icons; search opens overlay (z: var(--en-z-mobile-search)) per COMPONENT_SPECS.md",
      "<=600": "Header height var(--en-layout-header-mobile-height) (51px); keep cart badge visible"
    }
  },

  "components": {
    "buttons_inputs": {
      "use": [".en-btn variants", ".en-input", ".en-check", ".en-switch", ".en-badge", ".en-chip", ".en-notice", ".en-skeleton", ".en-spinner"],
      "rules": [
        "Never use transition: all (base.css already scopes transitions)",
        "Square corners for buttons/inputs/cards/panels",
        "Disabled: opacity var(--en-button-disabled-opacity) + pointer-events none"
      ]
    },

    "product_card": {
      "reference": "/app/frontend/src/guide/specimens/ProductCard.js + /app/frontend/src/guide/components.css (.pc)",
      "hard_rules": [
        "Fixed 5:7 cover frame: var(--en-card-cover-ratio) and fixed body height var(--en-card-body-height) so rows align",
        "No unequal card heights",
        "Hover (pointer only): lift + cover zoom + body slide to reveal CTAs; animate transform/opacity only",
        "Mobile: no hover CTA; wishlist always visible; keep tap targets >=40px"
      ],
      "testids": [
        "product-card",
        "product-card-discount",
        "product-card-platform",
        "product-card-region",
        "product-card-price",
        "product-card-add"
      ]
    },

    "region_compatibility_signal": {
      "must_be_strong": true,
      "pattern": "Icon + text + dot; not color-only. Use tokens --en-region-ok / --en-region-restricted.",
      "copy": {
        "ok": "Works in your region",
        "no": "Won't activate in {region}"
      },
      "placements": [
        "Product card region row",
        "PDP key facts grid",
        "Offers table rows (compatibility label)",
        "Cart/checkout summary line item warnings"
      ],
      "testids": {
        "label": "region-compatibility-label"
      }
    },

    "offers_comparison": {
      "reference": "/app/frontend/src/guide/specimens/OffersSpecimen.js + COMPONENT_SPECS.md offer row",
      "desktop": {
        "row_bg": "var(--en-offer-row-bg)",
        "padding": "var(--en-offer-row-padding)",
        "min_height": "var(--en-offer-row-min-height)",
        "gap_between_rows": "var(--en-offer-row-spacing)",
        "hover": "background-color transition var(--en-duration-medium)"
      },
      "mobile": "Table becomes stacked offer cards; keep seller logo 40px circle; Buy now button full width.",
      "sorting": {
        "default": "Best for you",
        "explain": "Show 'Why this is first' note (Info icon + short text) near sort control"
      },
      "badges": [
        "Lowest price: .en-badge (border white, radius 10px)",
        "Cheapest / Best match: use badge style; do not invent new colors"
      ],
      "testids": {
        "table": "offers-table",
        "row": "offer-row-{i}",
        "buy": "offer-buy-{i}",
        "price": "offer-price-{i}",
        "sort": "offers-sort-button",
        "why": "offers-why-first"
      }
    },

    "ticket_perforation_motif": {
      "use_sparingly": true,
      "where": [
        "Receipt screen (key ticket)",
        "Order summary panel (checkout/cart)",
        "Orders history item card"
      ],
      "how": [
        "Perforation = dashed divider using var(--en-border-subtle) or alpha-white-20",
        "Ticket notches: reuse mask approach from components.css (.kc uses radial mask + --en-scratch-notch-size)"
      ]
    },

    "scratch_card_key_reveal": {
      "reference": "/app/frontend/src/guide/specimens/ScratchCard.js + components.css (.kc/.kf)",
      "rules": [
        "Coin only for key reveal (signature detail)",
        "Threshold: var(--en-scratch-reveal-threshold) (0.6) before calling reveal API",
        "Key must not exist in frontend before revealKey() resolves",
        "Always provide a11y fallback: 'Reveal without scratching' button",
        "Use --en-scratch-holo-gradient only as thin edge/accent (not full-screen)"
      ],
      "testids": {
        "root": "scratch-card",
        "zone": "scratch-zone",
        "canvas": "scratch-canvas",
        "code": "scratch-code",
        "copy": "scratch-copy",
        "status": "scratch-status",
        "error": "scratch-error",
        "retry": "scratch-retry",
        "show": "scratch-show-code"
      }
    }
  },

  "pages": {
    "home": {
      "sections_from_api": ["hero", "best-sellers", "deals", "categories"],
      "hero_carousel": {
        "reference": "/app/frontend/src/guide/specimens/HomeBlocks.js (.hb)",
        "rules": [
          "No autoplay when focused; pause on hover/focus (already in specimen)",
          "Provide prev/next buttons + tabs with progress bar",
          "Crossfade 700ms; Ken Burns transform only"
        ],
        "testids": {
          "carousel": "home-hero-carousel",
          "prev": "home-hero-prev",
          "next": "home-hero-next",
          "tab": "home-hero-tab-{i}"
        }
      },
      "rails": {
        "pattern": "Horizontal rail with edge fades; nav buttons disabled at ends (see .rail in components.css)",
        "testids": { "rail": "home-rail-{type}" }
      },
      "categories_grid": {
        "layout": "Use grid with var(--en-layout-grid-gap); square tiles; icon + label; avoid generic 3-column icon blocks by using scrollable row on mobile and dense grid on desktop",
        "testids": { "tile": "category-tile-{slug}" }
      }
    },

    "store_catalog": {
      "layout": "Desktop: 220px sidebar + results grid (4×225) with 20px gap (COMPONENT_SPECS.md §5)",
      "filters": {
        "platform_region_price": true,
        "chips": "Use .en-chip; include Clear all link in yellow (--en-filter-clear-all-color)",
        "mobile": "<=930: replace sidebar with pill button (radius var(--en-radius-pill)) opening bottom sheet (bg var(--en-bg-surface-raised), top radius var(--en-radius-xl))",
        "testids": {
          "open": "catalog-filter-open",
          "clear": "filter-clear-all",
          "chip": "filter-chip",
          "sort": "catalog-sort-button",
          "pagination": "catalog-pagination"
        }
      },
      "results_bar": "Show N results + sort control (see CatalogSpecimen.js)",
      "pagination": "Use token --en-pagination-*; current page in --en-pagination-active-color"
    },

    "search_results": {
      "requirements": [
        "Show query + count",
        "Did you mean: suggestion row (link style .en-link)",
        "Empty state: heading + muted text + primary CTA (see MiscSpecimens.js empty)"
      ],
      "testids": {
        "did_you_mean": "search-did-you-mean",
        "empty": "search-empty-state"
      }
    },

    "product_page": {
      "layout": "Use wider container: var(--en-layout-container-wide) at 1440 (COMPONENT_SPECS.md §6)",
      "top": [
        "Breadcrumbs (.en-text-breadcrumb)",
        "Left cover 160×225",
        "Center info column",
        "Right featured offer box width var(--en-layout-featured-offer-width)"
      ],
      "featured_offer": "Use --en-offer-featured-bg/padding/shadow; include 'Price is not final' note",
      "offers": "Comparison table → cards on mobile; include 'Best for you' sort + explanation note",
      "testids": {
        "featured": "pdp-featured-offer",
        "wishlist": "pdp-wishlist",
        "offers": "offers-table"
      }
    },

    "cart": {
      "requirements": [
        "Server re-check on load; if price changed show confirm modal (use .en-modal/.en-backdrop)",
        "No dark gradients; use surfaces + notice box for warnings"
      ],
      "testids": {
        "price_changed": "cart-price-changed-notice",
        "confirm": "cart-price-changed-confirm"
      }
    },

    "checkout": {
      "shell": "Focused checkout header (no global search) per COMPONENT_SPECS.md §7",
      "demo_payment_notice": "Always show: 'Demo payment, no money is charged' (see CheckoutSpecimen.js) in muted text",
      "double_click_safe": "Primary pay/confirm button must disable + show spinner after first click",
      "testids": {
        "email": "checkout-email",
        "proceed": "checkout-proceed",
        "total": "checkout-total",
        "demo_note": "checkout-demo-note"
      }
    },

    "receipt": {
      "style": "Key ticket: perforation + thin holo edge using --en-scratch-holo-gradient (edge only; keep gradient area <20%)",
      "flow": ["Receipt summary ticket", "Scratch card per item"],
      "testids": {
        "ticket": "receipt-ticket",
        "scratch": "receipt-scratch-card"
      }
    },

    "orders": {
      "list": "Each order row uses ticket motif sparingly; each item has scratch card entry",
      "testids": {
        "order_row": "orders-row-{id}",
        "order_item": "orders-item-{id}-{itemId}"
      }
    },

    "auth": {
      "pages": ["/login", "/register"],
      "requirements": [
        "Field errors: input aria-invalid + message",
        "Caps Lock hint on password",
        "429 message state",
        "Google button (white) clearly separated"
      ],
      "reference": "/app/frontend/src/guide/specimens/MiscSpecimens.js (LoginSpecimen)",
      "testids": {
        "google": "auth-google-button",
        "submit": "auth-submit-button",
        "error": "auth-form-error"
      }
    },

    "errors": {
      "404_500": "Use same type scale; primary CTA back home; include error code label in muted text",
      "testids": { "retry": "error-retry-button", "home": "error-home-link" }
    }
  },

  "states_and_feedback": {
    "loading": {
      "skeleton": "Use .en-skeleton with --en-skeleton-opacity + shimmer --en-skeleton-shimmer (COMPONENT_SPECS.md §10)",
      "spinner": "Use .en-spinner (14px) inside buttons for loading"
    },
    "empty": "Heading + muted text + primary CTA (see MiscSpecimens.js)",
    "error": {
      "form": "Input outline var(--en-input-error-outline) + message in pink",
      "retry": "Provide retry button (outline)"
    },
    "session_expired": "Use .en-notice with warning accent; include sign-in CTA",
    "no_stock": "Notice box 'Out of stock' + suggest other sellers"
  },

  "motion_rules": {
    "durations": {
      "default": "var(--en-duration-base) (150ms)",
      "offers_row": "var(--en-duration-medium) (200ms)",
      "card_hover": "var(--en-duration-card) (300ms)",
      "drawer": "var(--en-duration-slow) (250ms)",
      "skeleton": "var(--en-duration-shimmer) (1200ms)"
    },
    "easing": {
      "default": "var(--en-easing-standard)",
      "out": "var(--en-easing-out)",
      "linear": "var(--en-easing-linear)"
    },
    "reduced_motion": "Respect base.css prefers-reduced-motion block; ensure JS loops cancel on unmount (see ScratchCard.js)."
  },

  "accessibility": {
    "wcag": "AA contrast (tokens already tuned)",
    "focus": ":focus-visible outline 2px solid var(--en-status-focus) (base.css)",
    "no_color_only": "Region compatibility must include icon + text",
    "carousel": "Pause on focus/hover; no autoplay when focused; keyboard reachable controls",
    "touch_targets": ">=40px for primary controls (search clear, wishlist, pagination arrows)"
  },

  "implementation_notes_js": {
    "stack": "Vite + React 19 + JS (not TSX) + CSS Modules + token CSS vars",
    "icons": "lucide-react for UI icons; simple-icons for platform logos; flag-icons for regions",
    "css": "Prefer composing from base.css classes (.en-btn/.en-input/etc) and copying patterns from /guide/components.css into CSS Modules.",
    "testids_rule": "Every interactive + key informational element must have data-testid in kebab-case (role-based)."
  },

  "instructions_to_main_agent": [
    "Use Eneba tokens only (no Tailwind, no shadcn).",
    "Start by reusing specimen patterns: HeaderSpecimen.js, HomeBlocks.js (HeroBanner/ProductRail), ProductCard.js, OffersSpecimen.js, CheckoutSpecimen.js, ScratchCard.js.",
    "Keep square corners everywhere except badges/chips/avatars.",
    "Implement region compatibility as explicit component used across card/PDP/offers/cart.",
    "Receipt: implement ticket mask/perforation + thin holo edge using --en-scratch-holo-gradient (edge only).",
    "Ensure carousel pauses on focus and does not advance while user interacts.",
    "Add data-testid to all controls and critical text (prices, totals, errors, empty states)."
  ],

  "General UI UX Design Guidelines": [
    "- You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms",
    "- You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text",
    "- NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json",
    "\n **GRADIENT RESTRICTION RULE**\nNEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc\nNEVER use dark gradients for logo, testimonial, footer etc\nNEVER let gradients cover more than 20% of the viewport.\nNEVER apply gradients to text-heavy content or reading areas.\nNEVER use gradients on small UI elements (<100px width).\nNEVER stack multiple gradient layers in the same viewport.\n\n**ENFORCEMENT RULE:**\n    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors\n\n**How and where to use:**\n   • Section backgrounds (not content backgrounds)\n   • Hero section header content. Eg: dark to light to dark color\n   • Decorative overlays and accent elements only\n   • Hero section with 2-3 mild color\n   • Gradients creation can be done for any angle say horizontal, vertical or diagonal\n\n- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc",
    "\n</Font Guidelines>\n\n- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead.\n   \n- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.\n\n- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.\n   \n- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly\n    Eg: - if it implies playful/energetic, choose a colorful scheme\n           - if it implies monochrome/minimal, choose a black–white/neutral scheme\n\n**Component Reuse:**\n\t- Prioritize using pre-existing components from src/components/ui when applicable\n\t- Create new components that match the style and conventions of existing components when needed\n\t- Examine existing components to understand the project's component patterns before creating new ones\n\n**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component\n\n**Best Practices:**\n\t- Use Shadcn/UI as the primary component library for consistency and accessibility\n\t- Import path: ./components/[component-name]\n\n**Export Conventions:**\n\t- Components MUST use named exports (export const ComponentName = ...)\n\t- Pages MUST use default exports (export default function PageName() {...})\n\n**Toasts:**\n  - Use `sonner` for toasts\"\n  - Sonner component are located in `/app/src/components/ui/sonner.tsx`\n\nUse 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals."
  ]
}
