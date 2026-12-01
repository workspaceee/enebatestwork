/**
 * Eneba Tailwind preset (generated). Requires dist/tokens.css to be loaded (colors use CSS vars).
 * Desktop-first screens like eneba.com: `tablet:` = max-width 930px, `mobile:` = max-width 600px.
 * Usage (tailwind.config.js): presets: [require('eneba-design-tokens/dist/tailwind.preset.cjs')]
 */
module.exports = {
  "theme": {
    "extend": {
      "colors": {
        "purple": {
          "100": "var(--en-color-purple-100)",
          "300": "var(--en-color-purple-300)",
          "500": "var(--en-color-purple-500)",
          "600": "var(--en-color-purple-600)",
          "700": "var(--en-color-purple-700)",
          "800": "var(--en-color-purple-800)",
          "850": "var(--en-color-purple-850)",
          "900": "var(--en-color-purple-900)",
          "950": "var(--en-color-purple-950)"
        },
        "lavender": {
          "50": "var(--en-color-lavender-50)",
          "200": "var(--en-color-lavender-200)",
          "400": "var(--en-color-lavender-400)"
        },
        "ink": {
          "700": "var(--en-color-ink-700)",
          "900": "var(--en-color-ink-900)"
        },
        "yellow": {
          "100": "var(--en-color-yellow-100)",
          "300": "var(--en-color-yellow-300)",
          "500": "var(--en-color-yellow-500)",
          "600": "var(--en-color-yellow-600)",
          "700": "var(--en-color-yellow-700)",
          "800": "var(--en-color-yellow-800)"
        },
        "teal": {
          "50": "var(--en-color-teal-50)",
          "200": "var(--en-color-teal-200)",
          "300": "var(--en-color-teal-300)",
          "400": "var(--en-color-teal-400)",
          "500": "var(--en-color-teal-500)",
          "600": "var(--en-color-teal-600)",
          "700": "var(--en-color-teal-700)"
        },
        "pink": {
          "200": "var(--en-color-pink-200)",
          "300": "var(--en-color-pink-300)",
          "400": "var(--en-color-pink-400)",
          "500": "var(--en-color-pink-500)",
          "600": "var(--en-color-pink-600)",
          "700": "var(--en-color-pink-700)",
          "800": "var(--en-color-pink-800)"
        },
        "red": {
          "500": "var(--en-color-red-500)",
          "600": "var(--en-color-red-600)",
          "900": "var(--en-color-red-900)"
        },
        "lime": {
          "500": "var(--en-color-lime-500)"
        },
        "white": "var(--en-color-white)",
        "black": "var(--en-color-black)",
        "alpha": {
          "white-85": "var(--en-color-alpha-white-85)",
          "white-70": "var(--en-color-alpha-white-70)",
          "white-55": "var(--en-color-alpha-white-55)",
          "white-40": "var(--en-color-alpha-white-40)",
          "white-30": "var(--en-color-alpha-white-30)",
          "white-25": "var(--en-color-alpha-white-25)",
          "white-20": "var(--en-color-alpha-white-20)",
          "white-10": "var(--en-color-alpha-white-10)",
          "black-70": "var(--en-color-alpha-black-70)",
          "black-55": "var(--en-color-alpha-black-55)",
          "black-40": "var(--en-color-alpha-black-40)",
          "black-35": "var(--en-color-alpha-black-35)",
          "black-30": "var(--en-color-alpha-black-30)",
          "black-25": "var(--en-color-alpha-black-25)",
          "black-20": "var(--en-color-alpha-black-20)",
          "black-10": "var(--en-color-alpha-black-10)"
        },
        "bg": {
          "page": "var(--en-bg-page)",
          "surface": "var(--en-bg-surface)",
          "surface-raised": "var(--en-bg-surface-raised)",
          "surface-sunken": "var(--en-bg-surface-sunken)",
          "nav": "var(--en-bg-nav)",
          "row": "var(--en-bg-row)",
          "input": "var(--en-bg-input)",
          "input-hover": "var(--en-bg-input-hover)",
          "input-focus": "var(--en-bg-input-focus)",
          "chip": "var(--en-bg-chip)",
          "overlay": "var(--en-bg-overlay)",
          "overlay-strong": "var(--en-bg-overlay-strong)",
          "footer": "var(--en-bg-footer)",
          "tooltip": "var(--en-bg-tooltip)",
          "skeleton": "var(--en-bg-skeleton)"
        },
        "text": {
          "primary": "var(--en-text-primary)",
          "secondary": "var(--en-text-secondary)",
          "muted": "var(--en-text-muted)",
          "soft": "var(--en-text-soft)",
          "subtle": "var(--en-text-subtle)",
          "disabled": "var(--en-text-disabled)",
          "on-accent": "var(--en-text-on-accent)",
          "link": "var(--en-text-link)",
          "link-hover": "var(--en-text-link-hover)",
          "heading": "var(--en-text-heading)"
        },
        "border": {
          "strong": "var(--en-border-strong)",
          "default": "var(--en-border-default)",
          "subtle": "var(--en-border-subtle)",
          "divider": "var(--en-border-divider)",
          "accent": "var(--en-border-accent)",
          "control": "var(--en-border-control)"
        },
        "accent": {
          "primary": "var(--en-accent-primary)",
          "primary-hover": "var(--en-accent-primary-hover)",
          "primary-active": "var(--en-accent-primary-active)",
          "secondary": "var(--en-accent-secondary)",
          "secondary-hover": "var(--en-accent-secondary-hover)"
        },
        "status": {
          "success": "var(--en-status-success)",
          "success-hover": "var(--en-status-success-hover)",
          "focus": "var(--en-status-focus)",
          "warning": "var(--en-status-warning)",
          "danger": "var(--en-status-danger)",
          "error": "var(--en-status-error)",
          "discount": "var(--en-status-discount)",
          "cashback": "var(--en-status-cashback)",
          "sale": "var(--en-status-sale)"
        },
        "region": {
          "ok": "var(--en-region-ok)",
          "restricted": "var(--en-region-restricted)"
        }
      },
      "fontFamily": {
        "base": [
          "\"metropolis\"",
          "Arial",
          "Helvetica",
          "sans-serif"
        ],
        "mono": [
          "\"metropolis-monospace\"",
          "\"metropolis\"",
          "Arial",
          "Helvetica",
          "sans-serif"
        ],
        "code": [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "\"Liberation Mono\"",
          "monospace"
        ]
      },
      "fontWeight": {
        "regular": "400",
        "medium": "600",
        "bold": "800"
      },
      "fontSize": {
        "2xs": "10px",
        "xs": "11px",
        "sm": "12px",
        "sm-plus": "13px",
        "base": "14px",
        "md": "15px",
        "lg": "16px",
        "xl": "18px",
        "2xl": "20px",
        "3xl": "22px",
        "4xl": "24px",
        "5xl": "26px",
        "6xl": "30px",
        "display": "80px"
      },
      "lineHeight": {
        "none": "1",
        "tight": "1.2",
        "snug": "1.25",
        "normal": "1.5"
      },
      "spacing": {
        "en-0": "0px",
        "en-1": "3px",
        "en-2": "5px",
        "en-3": "10px",
        "en-4": "15px",
        "en-5": "20px",
        "en-6": "30px",
        "en-7": "40px",
        "en-8": "50px",
        "en-9": "60px"
      },
      "borderRadius": {
        "none": "var(--en-radius-none)",
        "xs": "var(--en-radius-xs)",
        "sm": "var(--en-radius-sm)",
        "md": "var(--en-radius-md)",
        "lg": "var(--en-radius-lg)",
        "xl": "var(--en-radius-xl)",
        "2xl": "var(--en-radius-2xl)",
        "pill": "var(--en-radius-pill)",
        "full": "var(--en-radius-full)"
      },
      "boxShadow": {
        "dropdown": "var(--en-shadow-dropdown)",
        "modal": "var(--en-shadow-modal)",
        "card": "var(--en-shadow-card)",
        "popup": "var(--en-shadow-popup)",
        "menu": "var(--en-shadow-menu)",
        "sticky-bottom": "var(--en-shadow-sticky-bottom)",
        "inset-input": "var(--en-shadow-inset-input)",
        "inset-glow": "var(--en-shadow-inset-glow)",
        "ribbon": "var(--en-shadow-ribbon)",
        "focus": "var(--en-shadow-focus)"
      },
      "backgroundImage": {
        "promo": "var(--en-gradient-promo)",
        "promo-dark": "var(--en-gradient-promo-dark)",
        "promo-light": "var(--en-gradient-promo-light)",
        "sale": "var(--en-gradient-sale)",
        "panel": "var(--en-gradient-panel)",
        "panel-vertical": "var(--en-gradient-panel-vertical)",
        "drawer": "var(--en-gradient-drawer)",
        "loyalty": "var(--en-gradient-loyalty)",
        "skeleton-shimmer": "var(--en-gradient-skeleton-shimmer)",
        "scroll-fade-left": "var(--en-gradient-scroll-fade-left)",
        "scroll-fade-right": "var(--en-gradient-scroll-fade-right)"
      },
      "zIndex": {
        "base": "1",
        "raised": "2",
        "dropdown": "6",
        "header-sticky": "9",
        "floating-widget": "11",
        "toast": "15",
        "drawer": "17",
        "overlay": "18",
        "mobile-search": "19",
        "bottom-sheet": "20"
      },
      "transitionDuration": {
        "instant": "100ms",
        "fast": "120ms",
        "base": "150ms",
        "medium": "200ms",
        "slow": "250ms",
        "card": "300ms",
        "shimmer": "1200ms",
        "spinner": "1000ms"
      },
      "transitionTimingFunction": {
        "standard": "ease-in-out",
        "out": "ease-out",
        "linear": "linear"
      },
      "maxWidth": {
        "container": "1200px",
        "container-wide": "1360px"
      },
      "keyframes": {
        "en-shimmer": {
          "0%": {
            "transform": "translateX(-100%)"
          },
          "100%": {
            "transform": "translateX(100%)"
          }
        },
        "en-modal-in": {
          "from": {
            "opacity": "0",
            "transform": "translateY(-10px)"
          },
          "to": {
            "opacity": "1",
            "transform": "translateY(0)"
          }
        },
        "en-fade-in": {
          "from": {
            "opacity": "0"
          },
          "to": {
            "opacity": "1"
          }
        },
        "en-sheet-up": {
          "from": {
            "transform": "translateY(100%)"
          },
          "to": {
            "transform": "translateY(0%)"
          }
        },
        "en-drawer-in": {
          "0%": {
            "transform": "translateX(100%)"
          },
          "100%": {
            "transform": "translateX(0%)"
          }
        }
      },
      "animation": {
        "en-shimmer": "en-shimmer 1.2s infinite",
        "en-modal-in": "en-modal-in 200ms",
        "en-fade-in": "en-fade-in 250ms forwards",
        "en-sheet-up": "en-sheet-up 250ms",
        "en-drawer-in": "en-drawer-in 250ms",
        "en-spin": "spin 1s linear infinite"
      },
      "screens": {
        "desktop": {
          "max": "1200px"
        },
        "tablet": {
          "max": "930px"
        },
        "mobile": {
          "max": "600px"
        },
        "xs": {
          "max": "400px"
        },
        "hover": {
          "raw": "(hover: hover)"
        },
        "touch": {
          "raw": "(hover: none)"
        }
      }
    }
  }
};
