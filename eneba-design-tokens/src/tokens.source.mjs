/**
 * Eneba design tokens: single source of truth.
 *
 * Every value here was MEASURED on https://www.eneba.com on 30 Nov 2026 (EN / USD, desktop 1440px,
 * tablet 768px, mobile 390px). Nothing is from memory. Evidence lives in /research (raw JSON +
 * screenshots + the original CSS bundles).
 *
 * Token shape:  "value"  or  { v: value, d: "description", src: "where it was measured" }
 * Status flags:  ext: true = OUR extension (not present on eneba.com) needed by the assignment
 *                           (e.g. focus ring, scratch card). Built only from Eneba primitives.
 *
 * Run `node scripts/build.mjs` to regenerate everything in /dist.
 */

export const meta = {
  name: 'eneba-design-tokens',
  version: '1.1.0',
  measuredAt: '2026-11-30',
  source: 'https://www.eneba.com (main.2f5dc8e4172802403457.css, 6856.f8b905dd231bd1625d8d.css, 1134.29aedc33a651fe2c37f4.css, 2946.7e9549e761255fb4f5b3.css + computed styles)',
  rootFontSize: 'Eneba sets html{font-size:62.5%} (1rem = 10px). Tokens below are px; dist/ also ships rem (16px root).',
};

/* ------------------------------------------------------------------------------------------------
 * 1. PRIMITIVE COLORS: raw palette, exact hex from Eneba CSS (ranked by usage count in bundles)
 * ---------------------------------------------------------------------------------------------- */
export const primitive = {
  purple: {
    950: { v: '#1f0a4d', d: 'Deepest purple: product-card body, input inset shadow, footer base', src: 'css x23, computed bg x166 (home)' },
    900: { v: '#2c0e6c', d: 'Filter chip bg, gradient start', src: 'css x10, store chip "Text: cyberpnk"' },
    850: { v: '#351183', d: 'Surface: checkout panels, notice box, checkout header, select menu', src: 'css x46' },
    800: { v: '#3c1395', d: 'Gradient end / thin dividers', src: 'css x9' },
    700: { v: '#4618ac', d: 'BRAND page background (body)', src: 'body{background:#4618ac}' },
    600: { v: '#5825cc', d: 'Raised surface: filter panel, featured-offer box, mobile menu, bottom sheet', src: 'css x20' },
    500: { v: '#7a4edf', d: 'Skeleton base (used at 50% opacity), promo gradient end', src: '.bYSjL9' },
    300: { v: '#c5b1f1', d: 'Avatar ring, light lavender accents', src: 'css x8' },
    100: { v: '#ece5fa', d: 'Loyalty gradient end', src: 'css x2' },
  },
  lavender: {
    400: { v: '#b3aac9', d: 'Muted text: "From", placeholders, select values', src: 'css x43, computed x66' },
    200: { v: '#dcd8e6', d: 'Soft text: nav links, descriptions, checkbox border', src: 'css x16' },
    50: { v: '#f4f4f6', d: 'Near-white hover bg on white menus', src: 'css x5' },
  },
  ink: {
    700: { v: '#4b4162', d: 'Dark text on light tags', src: 'css x2' },
    900: { v: '#211d2c', d: 'Tooltip background', src: '.bjtXv9 tooltip' },
  },
  yellow: {
    100: { v: '#fef8dc', d: 'Yellow tint', src: 'css x2' },
    300: { v: '#fce473', d: 'Light yellow (tags, highlights)', src: 'css x4' },
    500: { v: '#fad318', d: 'PRIMARY ACCENT: CTA buttons, links, checked controls', src: 'css x97 (most used accent)' },
    600: { v: '#f0a613', d: 'Primary hover / focus, link hover', src: '.pr0yIU:hover, .link:hover' },
    700: { v: '#d7930e', d: 'Primary active (pressed)', src: '.pr0yIU:active' },
    800: { v: '#cc6d0e', d: 'Orange (ribbon fold, orange tag)', src: 'css x4' },
  },
  teal: {
    50: { v: '#e9fbf7', d: 'Teal tint', src: 'css x2' },
    200: { v: '#8febd3', d: 'Light teal', src: 'css x2' },
    300: { v: '#63e3c2', d: 'Cashback ribbon bg, NEW badge, cashback card border', src: '.dHF1Ln, .t8TnVR' },
    400: { v: '#3ddcb3', d: 'Input focus outline, positive numbers', src: 'input:focus-within outline' },
    500: { v: '#23c299', d: 'SUCCESS / region OK ("GLOBAL"), active checkout step, spinner', src: 'css x32' },
    600: { v: '#1da086', d: 'Success hover', src: '.dpBDz8:hover' },
    700: { v: '#1c8482', d: 'Teal text on light bg', src: 'css x4' },
  },
  pink: {
    200: { v: '#f5c2d0', d: 'Pink tint', src: 'css x1' },
    300: { v: '#f0a3b8', d: 'Pink light', src: 'css x1' },
    400: { v: '#ec88a4', d: 'Pink soft', src: 'css x4' },
    500: { v: '#e76a8c', d: 'REGION RESTRICTED text ("EUROPE", "ARGENTINA"), pink button, weekend', src: 'css x18, store cards' },
    600: { v: '#e0426e', d: 'Promo gradient start', src: 'gradient' },
    700: { v: '#d32252', d: 'Pink-button hover, cart count badge, promo gradient', src: '.qzNRBf:hover, cart badge' },
    800: { v: '#a21a4a', d: 'Promo gradient dark', src: 'gradient' },
  },
  red: {
    500: { v: '#eb002e', d: 'Sale ribbon', src: '.x6v7Q5' },
    600: { v: '#d02d31', d: 'Error / strong red text', src: 'css x1' },
    900: { v: '#99001f', d: 'Ribbon 3D shadow', src: 'box-shadow:2px 3px 0 #99001f' },
  },
  lime: {
    500: { v: '#84e916', d: 'Discount "-67%" and "11% Cashback" text', src: 'css x4, computed x48' },
  },
  white: { v: '#ffffff', d: 'Primary text, outline-button border', src: 'css x128' },
  black: { v: '#000000', d: 'Text on yellow buttons', src: '.pr0yIU{color:#000}' },
};

/* Alpha overlays. Eneba layers white/black alphas on top of purple instead of new hexes. */
export const alpha = {
  'white-85': { v: 'rgba(255,255,255,0.85)', d: 'Secondary text (ratings, platform label)', src: 'css x9, computed x66' },
  'white-70': { v: 'rgba(255,255,255,0.7)', d: 'Breadcrumbs, filter input border, meta text', src: 'css x34' },
  'white-55': { v: 'rgba(255,255,255,0.55)', d: 'Faint text', src: 'css x4' },
  'white-40': { v: 'rgba(255,255,255,0.4)', d: 'Disabled text, inactive checkout step, tag hover', src: 'css x22' },
  'white-30': { v: 'rgba(255,255,255,0.3)', d: 'Spinner track', src: 'css x5' },
  'white-25': { v: 'rgba(255,255,255,0.25)', d: 'Inset glow', src: 'css x9' },
  'white-20': { v: 'rgba(255,255,255,0.2)', d: 'Hairline separators', src: 'css x1' },
  'white-10': { v: 'rgba(255,255,255,0.1)', d: 'Dividers in dropdowns, ghost tag bg', src: 'css x21' },
  'black-70': { v: 'rgba(0,0,0,0.7)', d: 'Footer background', src: 'footer computed' },
  'black-55': { v: 'rgba(0,0,0,0.55)', d: 'Modal backdrop, platform strip on card image', src: 'computed x50' },
  'black-40': { v: 'rgba(0,0,0,0.4)', d: 'Drawer/menu backdrop, outline-button pressed', src: 'css x11' },
  'black-35': { v: 'rgba(0,0,0,0.35)', d: 'Input hover', src: '.inputForm:hover' },
  'black-30': { v: 'rgba(0,0,0,0.3)', d: 'Offer row bg, outline-button hover, input focus', src: 'css x16, computed x22' },
  'black-25': { v: 'rgba(0,0,0,0.25)', d: 'Category nav bar bg', src: 'nav computed' },
  'black-20': { v: 'rgba(0,0,0,0.2)', d: 'Input / select bg', src: '.inputForm' },
  'black-10': { v: 'rgba(0,0,0,0.1)', d: 'Switch track, scroll fades', src: 'css x2' },
};

/* ------------------------------------------------------------------------------------------------
 * 2. SEMANTIC COLORS: what to use in components ("{path}" = reference to a primitive)
 * ---------------------------------------------------------------------------------------------- */
export const semantic = {
  bg: {
    page: { v: '{purple.700}', d: 'Body background' },
    surface: { v: '{purple.850}', d: 'Cards/panels on page (cart, checkout, notices)' },
    'surface-raised': { v: '{purple.600}', d: 'Filter sidebar, featured offer, menus, bottom sheets' },
    'surface-sunken': { v: '{purple.950}', d: 'Product card info area' },
    nav: { v: '{alpha.black-25}', d: 'Category bar under header' },
    row: { v: '{alpha.black-30}', d: 'Offer row / list row' },
    input: { v: '{alpha.black-20}', d: 'Inputs and selects' },
    'input-hover': { v: '{alpha.black-35}' },
    'input-focus': { v: '{alpha.black-30}' },
    chip: { v: '{purple.900}', d: 'Active filter chip' },
    overlay: { v: '{alpha.black-40}', d: 'Drawer backdrop' },
    'overlay-strong': { v: '{alpha.black-55}', d: 'Modal backdrop / image caption strip' },
    footer: { v: '{alpha.black-70}' },
    tooltip: { v: '{ink.900}' },
    skeleton: { v: '{purple.500}', d: 'Use with opacity 0.5 + shimmer' },
  },
  text: {
    primary: { v: '{white}' },
    secondary: { v: '{alpha.white-85}' },
    muted: { v: '{alpha.white-70}' },
    soft: { v: '{lavender.200}', d: 'Nav links, descriptions' },
    subtle: { v: '{lavender.400}', d: '"From" label, placeholder' },
    disabled: { v: '{alpha.white-40}' },
    'on-accent': { v: '{black}', d: 'Text on yellow' },
    link: { v: '{yellow.500}' },
    'link-hover': { v: '{yellow.600}' },
    heading: { v: '{white}' },
  },
  border: {
    strong: { v: '{white}', d: 'Search box, outline buttons, badges' },
    default: { v: '{alpha.white-70}', d: 'Filter inputs' },
    subtle: { v: '{alpha.white-20}' },
    divider: { v: '{alpha.white-10}' },
    accent: { v: '{yellow.500}', d: 'Notice box, hover on outline buttons, checked controls' },
    control: { v: '{lavender.200}', d: 'Checkbox / radio idle border' },
  },
  accent: {
    primary: { v: '{yellow.500}' },
    'primary-hover': { v: '{yellow.600}' },
    'primary-active': { v: '{yellow.700}' },
    secondary: { v: '{pink.500}', d: 'Pink button (promo)' },
    'secondary-hover': { v: '{pink.700}' },
  },
  status: {
    success: { v: '{teal.500}' },
    'success-hover': { v: '{teal.600}' },
    focus: { v: '{teal.400}', d: 'Focus outline color (Eneba uses it on input focus-within)' },
    warning: { v: '{yellow.500}', d: 'Important notice' },
    danger: { v: '{pink.700}' },
    error: { v: '{red.600}' },
    discount: { v: '{lime.500}', d: '-67%, cashback %' },
    cashback: { v: '{teal.300}' },
    sale: { v: '{red.500}' },
  },
  region: {
    ok: { v: '{teal.500}', d: 'Key works in visitor region (GLOBAL, matching country)', src: 'GLOBAL / UNITED STATES teal for a US visitor' },
    restricted: { v: '{pink.500}', d: 'Key locked to another region (EUROPE, LATAM...)', src: 'EUROPE / ARGENTINA / LATIN AMERICA pink for a US visitor' },
  },
};

/* Gradients (exact strings from Eneba CSS) */
export const gradient = {
  promo: { v: 'linear-gradient(90deg, #d32252 0%, #3c1395 100%)', d: 'Promo nav pill ("Cyber Monday")' },
  'promo-dark': { v: 'linear-gradient(90deg, #a21a4a 0%, #351183 100%)' },
  'promo-light': { v: 'linear-gradient(90deg, #e0426e 0%, #7a4edf 100%)', d: 'Promo pill ::before glow' },
  sale: { v: 'linear-gradient(90deg, rgb(232,7,0) 0%, rgb(105,0,0) 100%)' },
  panel: { v: 'linear-gradient(to right, #2c0e6c 0%, #3c1395 100%)', d: 'Info banners / loyalty blocks' },
  'panel-vertical': { v: 'linear-gradient(180deg, #2c0e6c 0%, #3c1395 100%)' },
  drawer: { v: 'linear-gradient(to bottom, #2c0e6c 0%, #4618ac 280px, #4618ac 100%)', d: 'Side drawer / account panel' },
  loyalty: { v: 'linear-gradient(to right, #c5b1f1, #ece5fa)' },
  'skeleton-shimmer': { v: 'linear-gradient(90deg, transparent, rgba(70,24,172,0.4), transparent)', d: 'Animated 1.2s infinite translateX(-100%→100%)' },
  'scroll-fade-left': { v: 'linear-gradient(90deg, #4618ac 50%, transparent)', d: 'Carousel edge fade' },
  'scroll-fade-right': { v: 'linear-gradient(-90deg, #4618ac 50%, transparent)' },
};

/* ------------------------------------------------------------------------------------------------
 * 3. TYPOGRAPHY
 * ---------------------------------------------------------------------------------------------- */
export const font = {
  family: {
    base: { v: '"metropolis", Arial, Helvetica, sans-serif', d: 'Metropolis (public domain / Unlicense). Install @fontsource/metropolis', src: 'body{font:1.6rem/1.5 "metropolis",Arial,Helvetica,sans-serif}' },
    mono: { v: '"metropolis-monospace", "metropolis", Arial, Helvetica, sans-serif', d: 'Eneba-private tabular variant; use base font + font-variant-numeric: tabular-nums instead', src: '@font-face metropolis-monospace' },
    code: { v: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace', d: 'EXTENSION: digital key code display', ext: true },
  },
  weight: {
    regular: { v: 400, d: 'Metropolis-Regular', src: '@font-face weight 400' },
    medium: { v: 600, d: 'Eneba maps weight 600 → Metropolis-MEDIUM file', src: '@font-face weight 600 = Medium.woff2' },
    bold: { v: 800, d: 'Eneba maps weight 800 → Metropolis-BOLD file (700/900 in CSS also render Bold)', src: '@font-face weight 800 = Bold.woff2; 800 is used x92' },
  },
  size: {
    '2xs': { v: '10px', d: 'Platform label on card, badge', src: 'computed x75' },
    xs: { v: '11px', d: 'Rating, "Lowest price" badge' },
    sm: { v: '12px', d: 'Card title, card region, captions, footer links', src: 'most used: 1.2rem x88' },
    'sm-plus': { v: '13px', d: 'Notice body' },
    base: { v: '14px', d: 'Body small, filters, breadcrumbs, seller name', src: '1.4rem x70' },
    md: { v: '15px', d: 'Buttons, select value', src: '1.5rem x10' },
    lg: { v: '16px', d: 'Body, nav links, filter group titles', src: 'body 1.6rem' },
    xl: { v: '18px', d: 'h3, panel titles ("My cart", "Summary")' },
    '2xl': { v: '20px', d: 'Offer price, modal title' },
    '3xl': { v: '22px', d: 'Card price', src: 'computed x50' },
    '4xl': { v: '24px', d: 'h2 base / h1 mobile' },
    '5xl': { v: '26px', d: 'Product page title' },
    '6xl': { v: '30px', d: 'Page/section heading, cart total', src: 'h1{font-size:3rem}' },
    display: { v: '80px', d: 'Login hero "Hi! It\'s nice to see you!"', src: 'my.eneba.com/login screenshot' },
  },
  lineHeight: {
    none: { v: 1, d: 'Buttons, labels, prices (Eneba uses 1 a lot: x31)' },
    tight: { v: 1.2 },
    snug: { v: 1.25, d: 'Headings' },
    normal: { v: 1.5, d: 'Body' },
  },
  letterSpacing: {
    normal: { v: 'normal', d: 'Eneba does not track text (only 2 rules with 1px/2px)' },
    wide: { v: '1px' },
  },
};

/* Composite text styles: font-size / line-height / weight (+ case/color hints) */
export const textStyle = {
  'heading-page': { size: '30px', lineHeight: '37.5px', weight: 800, d: 'h1 (store), section h2 on home. ≤930px: 27px, ≤600px: 24px', src: 'h1 30/37.5 w700→bold' },
  'heading-product': { size: '26px', lineHeight: '32.5px', weight: 800, d: 'Product title (h1 on PDP)' },
  'heading-panel': { size: '18px', lineHeight: '22px', weight: 800, d: '"My cart", "Summary"' },
  'heading-sub': { size: '16px', lineHeight: '24px', weight: 800, d: '"Where to deliver the order?", filter group title (16/22.4)' },
  body: { size: '16px', lineHeight: '24px', weight: 400 },
  'body-sm': { size: '14px', lineHeight: '21px', weight: 400 },
  caption: { size: '12px', lineHeight: '18px', weight: 400 },
  'nav-link': { size: '16px', lineHeight: '16px', weight: 600, color: '{lavender.200}', d: 'Category bar link, padding 10px' },
  breadcrumb: { size: '14px', lineHeight: '16.8px', weight: 400, color: '{alpha.white-70}' },
  button: { size: '15px', lineHeight: '15px', weight: 800 },
  'button-sm': { size: '12px', lineHeight: '12px', weight: 600, d: 'Ghost tag button (min-height 28px)' },
  label: { size: '12px', lineHeight: '12px', weight: 600, d: 'Form label (.label), margin-bottom 15px' },
  'card-title': { size: '12px', lineHeight: '18px', weight: 800, d: '2 lines, ellipsis' },
  'card-region': { size: '12px', lineHeight: '12px', weight: 800, transform: 'uppercase', d: 'Color = region.ok / region.restricted' },
  'card-from': { size: '12px', lineHeight: '12px', weight: 800, color: '{lavender.400}' },
  'card-price': { size: '22px', lineHeight: '22px', weight: 800 },
  'offer-price': { size: '20px', lineHeight: '25px', weight: 800 },
  'price-total': { size: '30px', lineHeight: '30px', weight: 800, d: 'Featured offer price, cart total' },
  'seller-name': { size: '14px', lineHeight: '25.2px', weight: 600 },
  rating: { size: '11px', lineHeight: '12.1px', weight: 800, color: '{alpha.white-85}' },
  'platform-label': { size: '10px', lineHeight: '10px', weight: 800, color: '{alpha.white-85}' },
  overline: { size: '10px', lineHeight: '12px', weight: 800, transform: 'uppercase', color: '{yellow.500}', d: '"FEATURED OFFER"' },
  'search-input': { size: '19px', lineHeight: '19px', weight: 800, d: 'Header search text' },
};

/* ------------------------------------------------------------------------------------------------
 * 4. SPACING / SIZING / RADIUS / SHADOW / MOTION / Z / BREAKPOINTS / LAYOUT
 * ---------------------------------------------------------------------------------------------- */
export const space = {
  0: { v: '0px' },
  1: { v: '3px', d: 'Micro (badge vertical padding)' },
  2: { v: '5px', d: 'Most common gap (x32)' },
  3: { v: '10px', d: 'Most common padding (x26)' },
  4: { v: '15px', d: 'Card padding, chip x-padding' },
  5: { v: '20px', d: 'Container gutter, panel padding, grid gap' },
  6: { v: '30px', d: 'Heading bottom margin, modal/cookie padding' },
  7: { v: '40px', d: 'Modal padding, section top padding' },
  8: { v: '50px', d: 'Large horizontal padding' },
  9: { v: '60px' },
};

export const radius = {
  none: { v: '0px', d: 'DEFAULT. Buttons, inputs, cards, panels are square on Eneba' },
  xs: { v: '2px', d: 'Sale ribbon' },
  sm: { v: '3px', d: 'Checkbox, small tags (x40 on store)' },
  md: { v: '5px', d: 'Promo nav pill' },
  lg: { v: '10px', d: 'Pill badges ("Lowest price", "Digital good")' },
  xl: { v: '12px', d: 'Bottom-sheet top corners, switch' },
  '2xl': { v: '15px', d: 'Filter chip' },
  pill: { v: '40px', d: 'Mobile "Sort and filter" button' },
  full: { v: '50%', d: 'Avatars, seller logos' },
};

export const borderWidth = {
  hairline: { v: '1px', d: 'Outline buttons, search, badges' },
  control: { v: '2px', d: 'Checkbox/radio/switch, notice box' },
};

export const shadow = {
  dropdown: { v: '0 7px 15px 0 rgba(0,0,0,0.2)', d: 'Popovers / dropdown menus' },
  modal: { v: '0 7px 17px 0 rgba(0,0,0,0.55)', d: 'Dialogs' },
  card: { v: '0 3px 9px 0 rgba(0,0,0,0.25)', d: 'Featured offer box' },
  popup: { v: '0 0 15px 0 rgba(0,0,0,0.3)', d: 'Cookie / geo popups' },
  menu: { v: '0 4px 4px 0 rgba(0,0,0,0.25)' },
  'sticky-bottom': { v: '0 -4px 20px 0 rgba(0,0,0,0.7)', d: 'Sticky mobile CTA bar' },
  'inset-input': { v: 'inset 0 1px 3px #1f0a4d', d: 'Inputs / selects' },
  'inset-glow': { v: 'inset 0 0 5px 0 rgba(255,255,255,0.25)' },
  ribbon: { v: '2px 3px 0 #99001f' },
  focus: { v: '0 0 0 2px #3ddcb3', d: 'EXTENSION: keyboard focus ring (Eneba outline color)', ext: true },
};

export const motion = {
  duration: {
    instant: { v: '100ms', d: 'Select / dropdown (all .1s ease-out)' },
    fast: { v: '120ms', d: 'Drawer slide' },
    base: { v: '150ms', d: 'DEFAULT: color/bg/border/fill (x94)' },
    medium: { v: '200ms', d: 'Offer row, modal enter' },
    slow: { v: '250ms', d: 'Backdrop fade, panel slide' },
    card: { v: '300ms', d: 'Product card info slide-up on hover' },
    shimmer: { v: '1200ms', d: 'Skeleton' },
    spinner: { v: '1000ms' },
  },
  easing: {
    standard: { v: 'ease-in-out', d: 'Default (x80+)' },
    out: { v: 'ease-out' },
    linear: { v: 'linear', d: 'Spinners' },
  },
};

export const zIndex = {
  base: { v: 1 },
  raised: { v: 2 },
  dropdown: { v: 6 },
  'header-sticky': { v: 9 },
  'floating-widget': { v: 11 },
  toast: { v: 15 },
  drawer: { v: 17 },
  overlay: { v: 18, d: 'Modal + backdrop' },
  'mobile-search': { v: 19 },
  'bottom-sheet': { v: 20 },
};

export const breakpoint = {
  xs: { v: '360px' },
  sm: { v: '400px' },
  md: { v: '600px', d: 'MOBILE ≤600 (x55 media queries)' },
  lg: { v: '930px', d: 'TABLET ≤930: header collapses to burger + icons (x35)' },
  xl: { v: '1200px', d: 'DESKTOP-COMPACT ≤1200 (fluid type kicks in)' },
  '2xl': { v: '1920px' },
};

export const layout = {
  'container-max': { v: '1200px', d: 'Content width; wrapper is max-width calc(1200px + 40px) with 20px side padding' },
  'container-gutter': { v: '20px' },
  'container-wide': { v: '1360px', d: 'Product page content width at 1440 viewport (40px side padding)' },
  'header-top-height': { v: '97px', d: 'Logo + search + actions row (search 57px + 20px top/bottom)' },
  'header-nav-height': { v: '50px', d: 'Category bar' },
  'header-mobile-height': { v: '51px', src: 'screenshot' },
  'sidebar-width': { v: '220px', d: 'Store filters' },
  'grid-gap': { v: '20px' },
  'card-width': { v: '225px', d: '4 per row in 960px catalog column; 5 per row (182px) in cart' },
  'card-image-ratio': { v: '225 / 315', d: 'Portrait 5:7 cover' },
  'featured-offer-width': { v: '350px' },
  'drawer-width': { v: '400px', d: 'Categories drawer (mobile menu min 300px)' },
  'modal-width': { v: '500px', d: 'Added-to-cart dialog (max 800px)' },
};

/* ------------------------------------------------------------------------------------------------
 * 5. COMPONENT TOKENS: measured anatomy of every block needed by the assignment
 * ---------------------------------------------------------------------------------------------- */
export const component = {
  button: {
    height: { v: '35px', d: 'Buy now / Add to cart / View offers / Proceed to checkout' },
    'height-lg': { v: '40px', d: 'Sort button, auth buttons (36–40px)' },
    'height-sm': { v: '28px', d: 'Ghost tag button' },
    'padding-x': { v: '10px' },
    radius: { v: '{radius.none}' },
    'disabled-opacity': { v: 0.5 },
    'primary-bg': { v: '{yellow.500}' },
    'primary-bg-hover': { v: '{yellow.600}' },
    'primary-bg-active': { v: '{yellow.700}' },
    'primary-text': { v: '{black}' },
    'outline-border': { v: '{white}' },
    'outline-text': { v: '{white}' },
    'outline-bg-hover': { v: '{alpha.black-30}' },
    'outline-border-hover': { v: '{yellow.500}' },
    'outline-bg-active': { v: '{alpha.black-40}' },
    'pink-bg': { v: '{pink.500}' },
    'pink-bg-hover': { v: '{pink.700}' },
    'ghost-bg': { v: '{alpha.white-10}' },
    'ghost-bg-hover': { v: '{alpha.white-40}' },
    'ghost-text': { v: '{alpha.white-85}' },
    'success-bg': { v: '{teal.500}' },
    'success-bg-hover': { v: '{teal.600}' },
  },
  input: {
    height: { v: '40px', d: 'min-height' },
    'padding-x': { v: '20px', d: '10px in compact filters' },
    bg: { v: '{alpha.black-20}' },
    'bg-hover': { v: '{alpha.black-35}' },
    'bg-focus': { v: '{alpha.black-30}' },
    text: { v: '{lavender.400}', d: 'Turns white on focus' },
    shadow: { v: '{shadow.inset-input}' },
    'focus-outline': { v: '1px solid #3ddcb3' },
    'error-outline': { v: '1px solid #e76a8c', src: '.ekzAkg' },
    'font-size': { v: '16px' },
    'font-weight': { v: 600 },
  },
  search: {
    height: { v: '57px', d: 'Outer box incl. 1px border; input itself 55px' },
    width: { v: '550px' },
    border: { v: '1px solid #ffffff' },
    'padding-x': { v: '10px' },
    'icon-offset': { v: '40px', d: 'Input padding-left for magnifier' },
    'font-size': { v: '19px' },
    'font-weight': { v: 800 },
    'dropdown-bg': { v: '{purple.700}' },
    'dropdown-divider': { v: '{alpha.white-10}' },
    'suggestion-height': { v: '40px' },
    'result-thumb': { v: '72px x 102px', src: 'screenshot' },
    backdrop: { v: '{alpha.black-40}' },
  },
  header: {
    bg: { v: 'transparent', d: 'Sits on page purple' },
    'nav-bg': { v: '{alpha.black-25}' },
    'nav-link-color': { v: '{lavender.200}' },
    'nav-link-hover': { v: '{yellow.500}' },
    'nav-link-padding': { v: '10px' },
    'promo-pill-bg': { v: '{gradient.promo}' },
    'promo-pill-radius': { v: '5px' },
    'promo-pill-padding': { v: '5px 15px' },
    'icon-size': { v: '24px', src: 'screenshot' },
    'cart-badge-bg': { v: '{pink.700}' },
    'cart-badge-size': { v: '16px' },
  },
  card: {
    width: { v: '225px' },
    'image-height': { v: '315px' },
    'body-bg': { v: '{purple.950}' },
    'body-padding': { v: '15px 15px 10px' },
    'platform-strip-bg': { v: '{alpha.black-55}' },
    'platform-strip-height': { v: '22px' },
    'hover-shift': { v: '-95px', d: 'Info panel slides up (transform .3s) revealing Add to cart + View offers buttons (gap 10px)' },
    'cashback-border': { v: '1px solid #63e3c2' },
    'cashback-ribbon-bg': { v: '{teal.300}' },
    'cashback-ribbon-text': { v: '{purple.950}' },
    'wishlist-flag': { v: '48px x 64px', d: 'Bookmark-shaped wishlist button (top-right)' },
    'cover-ratio': { v: '5 / 7', d: 'Fixed cover frame (225x315). Eneba source covers vary (300x421, 300x450, 264x352) and are cropped with object-fit: cover', src: 'research/raw/images.json naturalWidth/Height', ext: true },
    'body-height': { v: '132px', d: 'Fixed info area so every card in a row has the same height (title 2 lines + region + price)', ext: true },
    'title-height': { v: '36px', d: '2 lines x 18px, clamped', ext: true },
    'cta-height': { v: '80px', d: 'Add to cart + View offers revealed on hover (2 x 35px + 10px gap)', ext: true },
    'hover-lift': { v: '-4px', ext: true },
    'image-zoom': { v: 1.06, d: 'Cover scale on hover (transform only)', ext: true },
    'discount-badge-bg': { v: '{lime.500}', d: 'Solid -67% badge on the cover (top-left)', ext: true },
    'discount-badge-text': { v: '{purple.950}', ext: true },
    'cashback-badge-bg': { v: '{teal.300}', ext: true },
    'platform-strip-height-v2': { v: '28px', d: 'Brand-coloured strip with vector platform logo + name', ext: true },
  },
  platform: {
    _ext: true,
    'steam-bg': { v: '#1b2838', d: 'Steam store navy. Logo white', src: 'store.steampowered.com', ext: true },
    'xbox-bg': { v: '#107c10', d: 'Xbox green', src: 'Xbox brand', ext: true },
    'playstation-bg': { v: '#0070d1', d: 'PlayStation blue', src: 'simple-icons hex', ext: true },
    'nintendo-bg': { v: '#e60012', d: 'Nintendo red', src: 'Nintendo brand', ext: true },
    'gog-bg': { v: '#86328a', d: 'GOG purple', src: 'simple-icons hex', ext: true },
    'ea-bg': { v: '#ff4747', d: 'EA red', src: 'EA brand', ext: true },
    'logo-size': { v: '16px', ext: true },
  },
  offer: {
    'row-bg': { v: '{alpha.black-30}' },
    'row-padding': { v: '20px' },
    'row-gap': { v: '15px' },
    'row-min-height': { v: '80px' },
    'row-spacing': { v: '8px', d: 'Vertical gap between rows', src: 'screenshot' },
    'seller-logo': { v: '40px', d: 'Circle', src: 'screenshot' },
    'verified-color': { v: '{teal.500}' },
    'rating-star': { v: '{yellow.500}' },
    'lowest-badge-border': { v: '1px solid #ffffff' },
    'lowest-badge-radius': { v: '10px' },
    'lowest-badge-padding': { v: '2px 7px' },
    'count-color': { v: '{teal.500}', d: '"22 other offers" number' },
    'featured-bg': { v: '{purple.600}' },
    'featured-padding': { v: '20px 20px 15px' },
    'featured-shadow': { v: '{shadow.card}' },
  },
  filter: {
    'panel-bg': { v: '{purple.600}', d: 'Each collapsible group' },
    'panel-gap': { v: '2px', d: 'Groups separated by page bg', src: 'screenshot' },
    'group-title-padding': { v: '15px 20px 10px' },
    'list-padding-x': { v: '20px' },
    'checkbox-size': { v: '20px' },
    'checkbox-border': { v: '2px solid rgba(255,255,255,0.7)' },
    'checkbox-radius': { v: '3px' },
    'checkbox-checked-bg': { v: '{yellow.500}' },
    'checkbox-check-color': { v: '{purple.850}' },
    'count-color': { v: '{lavender.400}' },
    'chip-bg': { v: '{purple.900}' },
    'chip-height': { v: '30px' },
    'chip-radius': { v: '15px' },
    'chip-padding': { v: '5px 15px' },
    'clear-all-color': { v: '{yellow.500}' },
    'switch-size': { v: '46px x 24px' },
  },
  pagination: {
    'item-padding': { v: '10px' },
    'item-font': { v: '16px / 24px 800' },
    'active-color': { v: '{yellow.500}' },
    'arrow-size': { v: '44px x 57px' },
  },
  notice: {
    bg: { v: '{purple.850}' },
    border: { v: '2px solid #fad318' },
    padding: { v: '15px 20px' },
    gap: { v: '15px' },
    'title-color': { v: '{yellow.500}' },
  },
  badge: {
    'outline-height': { v: '17px' },
    'pill-radius': { v: '10px' },
    'digital-good': { v: '1px solid #23c299 / text #23c299 / 12px 400 / 2px 8px', d: 'Search dropdown chip' },
    'new-bg': { v: '{teal.300}' },
    'new-text': { v: '{purple.950}' },
    'discount-text': { v: '{lime.500}' },
  },
  modal: {
    bg: { v: '{purple.700}' },
    padding: { v: '40px' },
    width: { v: '500px' },
    shadow: { v: '{shadow.modal}' },
    backdrop: { v: '{alpha.black-55}' },
    'enter-animation': { v: 'fade + translateY(-10px→0) 200ms' },
  },
  checkout: {
    'header-bg': { v: '{purple.850}' },
    'header-height': { v: '94px' },
    'step-active': { v: '{teal.500}' },
    'step-inactive': { v: '{alpha.white-40}' },
    'step-dot': { v: '24px', src: 'screenshot' },
    'panel-bg': { v: '{purple.850}' },
    'panel-padding': { v: '20px' },
    'panel-gap': { v: '20px' },
    'cart-column': { v: '635px' },
    'summary-column': { v: '355px' },
    'item-thumb': { v: '90px x 127px', src: 'screenshot' },
    'qty-button': { v: '25px' },
  },
  skeleton: {
    bg: { v: '{purple.500}' },
    opacity: { v: 0.5 },
    shimmer: { v: '{gradient.skeleton-shimmer}' },
    duration: { v: '1.2s' },
  },
  tooltip: {
    bg: { v: '{ink.900}' },
    padding: { v: '10px' },
    'font-size': { v: '14px' },
    'font-weight': { v: 600 },
  },
  scratch: {
    _ext: true,
    'card-bg': { v: '{purple.950}', d: 'EXTENSION: our scratch-to-reveal card (not on eneba.com)', ext: true },
    'card-border': { v: '1px solid #63e3c2', ext: true },
    'cover-gradient': { v: 'linear-gradient(135deg, #c5b1f1 0%, #ece5fa 45%, #b3aac9 100%)', d: 'Metallic lavender cover (from loyalty gradient)', ext: true },
    'cover-text': { v: '{purple.850}', ext: true },
    'reveal-threshold': { v: 0.6, d: '60% scratched → request key (per ТЗ)', ext: true },
    'brush-size': { v: '44px', d: 'Soft-edged brush, strokes are interpolated between pointer events', ext: true },
    'code-font': { v: '{font.family.code}', ext: true },
    'code-size': { v: '22px', ext: true },
    'code-letter-spacing': { v: '2px', ext: true },
    'revealed-accent': { v: '{teal.500}', ext: true },
    'foil-gradient': { v: 'linear-gradient(115deg, #9a8fc0 0%, #e9e4f7 22%, #b9b0d6 40%, #f7f5fc 55%, #a79dca 72%, #e3ddf3 100%)', d: 'Silver-lavender scratch foil (from lavender primitives)', ext: true },
    'holo-gradient': { v: 'conic-gradient(from 0deg, #fad318, #23c299, #63e3c2, #e76a8c, #7841e6, #fad318)', d: 'Animated holographic edge of the key card', ext: true },
    'dissolve-duration': { v: '450ms', d: 'Foil fade + scale after threshold', ext: true },
    'char-stagger': { v: '28ms', d: 'Per-character reveal delay', ext: true },
    'notch-size': { v: '14px', d: 'Ticket notches on the key card', ext: true },
  },
};
