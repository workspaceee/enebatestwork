#!/usr/bin/env node
/**
 * Zero-dependency token builder.
 *   node scripts/build.mjs
 * Reads  src/tokens.source.mjs
 * Writes dist/tokens.json (W3C DTCG: Figma Tokens Studio / Style Dictionary compatible)
 *        dist/tokens.css  (CSS custom properties, references preserved as var())
 *        dist/tokens.ts   (typed, resolved values + cssVar helpers)
 *        dist/tailwind.preset.cjs (Tailwind preset, CommonJS)
 *        dist/text-styles.css (utility classes for composite text styles)
 *        dist/contrast-report.md (WCAG contrast of key pairs)
 */
import { writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from '../src/tokens.source.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
mkdirSync(dist, { recursive: true });
const P = 'en'; // CSS variable prefix

/* ---------- helpers ---------- */
const isLeaf = (x) => x !== null && typeof x === 'object' && 'v' in x;
const norm = (x) => (isLeaf(x) ? x : { v: x });
const kebab = (s) => String(s).replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();

// group -> [cssPrefix, dtcgPath, dtcgType]
const GROUPS = {
  primitive: ['color', ['color'], 'color'],
  alpha: ['color-alpha', ['color', 'alpha'], 'color'],
  semantic: ['', ['semantic'], 'color'],
  gradient: ['gradient', ['gradient'], 'gradient'],
  space: ['space', ['space'], 'dimension'],
  radius: ['radius', ['radius'], 'dimension'],
  borderWidth: ['border-width', ['borderWidth'], 'dimension'],
  shadow: ['shadow', ['shadow'], 'shadow'],
  zIndex: ['z', ['zIndex'], 'number'],
  breakpoint: ['bp', ['breakpoint'], 'dimension'],
  layout: ['layout', ['layout'], 'dimension'],
  component: ['', ['component'], 'other'],
};

/* Flatten every leaf into a registry: key "purple.700" etc. */
const reg = new Map(); // refKey -> { value, css, dtcgPath, type, d, src, ext }
function walk(obj, path, group) {
  for (const [k, raw] of Object.entries(obj)) {
    if (k.startsWith('_')) continue;
    if (isLeaf(raw) || typeof raw !== 'object') {
      const t = norm(raw);
      const p = [...path, k];
      const [cssPre, dPath, type] = GROUPS[group];
      const cssName = `--${P}-${[cssPre, ...p].filter(Boolean).map(kebab).join('-')}`;
      let dtype = type;
      if (group === 'component' || group === 'semantic') dtype = guessType(t.v);
      reg.set(refKey(group, p), { value: t.v, css: cssName, dtcgPath: [...dPath, ...p], type: dtype, d: t.d, src: t.src, ext: !!t.ext });
    } else walk(raw, [...path, k], group);
  }
}
function refKey(group, p) {
  if (group === 'primitive') return p.join('.');
  if (group === 'alpha') return `alpha.${p.join('.')}`;
  return `${group}.${p.join('.')}`;
}
function guessType(v) {
  if (typeof v === 'number') return 'number';
  if (typeof v !== 'string') return 'other';
  if (/^\{/.test(v) || /^#|^rgba?\(/.test(v)) return 'color';
  if (/^-?\d+(\.\d+)?px$/.test(v)) return 'dimension';
  if (/gradient\(/.test(v)) return 'gradient';
  return 'other';
}
for (const g of Object.keys(GROUPS)) walk(T[g], [], g);

// font + motion + textStyle handled separately (nested types)
const extra = [];
function addLeaf(key, value, css, dtcgPath, type, d, src, ext) { reg.set(key, { value, css, dtcgPath, type, d, src, ext: !!ext }); extra.push(key); }
for (const [sub, type] of [['family', 'fontFamily'], ['weight', 'fontWeight'], ['size', 'dimension'], ['lineHeight', 'number'], ['letterSpacing', 'dimension']]) {
  for (const [k, raw] of Object.entries(T.font[sub])) {
    const t = norm(raw);
    addLeaf(`font.${sub}.${k}`, t.v, `--${P}-font-${kebab(sub)}-${kebab(k)}`, ['font', sub, k], type, t.d, t.src, t.ext);
  }
}
for (const [sub, type] of [['duration', 'duration'], ['easing', 'cubicBezier']]) {
  for (const [k, raw] of Object.entries(T.motion[sub])) {
    const t = norm(raw);
    addLeaf(`motion.${sub}.${k}`, t.v, `--${P}-${sub}-${kebab(k)}`, ['motion', sub, k], type, t.d, t.src, t.ext);
  }
}

/* ---------- reference resolution ---------- */
const REF = /\{([^}]+)\}/g;
function lookup(ref) {
  const candidates = [ref, `semantic.${ref}`, `component.${ref}`];
  for (const c of candidates) if (reg.has(c)) return reg.get(c);
  throw new Error(`Unresolved token reference {${ref}}`);
}
function resolve(v, depth = 0) {
  if (typeof v !== 'string' || depth > 10) return v;
  if (/^\{[^}]+\}$/.test(v)) return resolve(lookup(v.slice(1, -1)).value, depth + 1);
  return v.replace(REF, (_, r) => resolve(lookup(r).value, depth + 1));
}
function cssValue(v) {
  if (typeof v !== 'string') return String(v);
  return v.replace(REF, (_, r) => `var(${lookup(r).css})`);
}
function dtcgValue(v) {
  if (typeof v !== 'string') return v;
  return v.replace(REF, (_, r) => `{${lookup(r).dtcgPath.join('.')}}`);
}

/* ---------- 1. tokens.json (DTCG) ---------- */
const json = { $description: `Eneba design tokens measured on eneba.com (${T.meta.measuredAt}). ${T.meta.source}` };
for (const [, t] of reg) {
  let node = json;
  t.dtcgPath.slice(0, -1).forEach((p) => (node = node[p] ??= {}));
  const leaf = { $value: dtcgValue(t.value), $type: t.type, $extensions: { 'com.eneba-tokens': { cssVar: t.css, resolved: resolve(t.value), ...(t.ext ? { extension: true } : {}) } } };
  const desc = [t.d, t.src ? `source: ${t.src}` : '', t.ext ? 'EXTENSION (not on eneba.com)' : ''].filter(Boolean).join(' | ');
  if (desc) leaf.$description = desc;
  node[t.dtcgPath.at(-1)] = leaf;
}
json.textStyle = {};
for (const [k, s] of Object.entries(T.textStyle)) {
  json.textStyle[k] = {
    $type: 'typography',
    $value: { fontFamily: '{font.family.base}', fontSize: s.size, lineHeight: s.lineHeight, fontWeight: s.weight, ...(s.transform ? { textTransform: s.transform } : {}), ...(s.color ? { color: dtcgValue(s.color) } : {}) },
    ...(s.d || s.src ? { $description: [s.d, s.src && `source: ${s.src}`].filter(Boolean).join(' | ') } : {}),
  };
}
writeFileSync(join(dist, 'tokens.json'), JSON.stringify(json, null, 2));

/* ---------- 2. tokens.css ---------- */
const sections = {};
for (const [key, t] of reg) {
  const sec = t.dtcgPath[0] === 'component' ? `component / ${t.dtcgPath[1]}` : t.dtcgPath[0] === 'semantic' ? `semantic / ${t.dtcgPath[1]}` : t.dtcgPath.slice(0, t.dtcgPath[0] === 'color' && t.dtcgPath[1] !== 'alpha' ? 1 : 2).join(' / ');
  (sections[sec] ??= []).push(`  ${t.css}: ${cssValue(t.value)};${t.d || t.ext ? ` /* ${t.ext ? '[EXT] ' : ''}${(t.d || '').replace(/\*\//g, '')} */` : ''}`);
}
let css = `/**\n * Eneba design tokens: CSS custom properties (generated, do not edit by hand).\n * Measured on eneba.com ${T.meta.measuredAt}. Source of truth: src/tokens.source.mjs\n * Usage: import 'eneba-design-tokens/dist/tokens.css' then var(--${P}-bg-page)\n */\n:root {\n`;
for (const [sec, lines] of Object.entries(sections)) css += `\n  /* ===== ${sec} ===== */\n${lines.join('\n')}\n`;
css += `\n  /* ===== text styles (font shorthand) ===== */\n`;
for (const [k, s] of Object.entries(T.textStyle)) css += `  --${P}-text-${kebab(k)}: ${s.weight} ${s.size}/${s.lineHeight} var(--${P}-font-family-base);\n`;
css += `}\n`;
writeFileSync(join(dist, 'tokens.css'), css);

/* ---------- 3. text-styles.css ---------- */
let ts = `/* Utility classes for Eneba composite text styles (generated). Requires tokens.css */\n`;
for (const [k, s] of Object.entries(T.textStyle)) {
  ts += `.${P}-text-${kebab(k)} { font: var(--${P}-text-${kebab(k)});${s.transform ? ` text-transform: ${s.transform};` : ''}${s.color ? ` color: ${cssValue(s.color)};` : ''} }\n`;
}
ts += `@media (max-width: 930px) { .${P}-text-heading-page { font-size: 27px; line-height: 1.25; } }\n@media (max-width: 600px) { .${P}-text-heading-page { font-size: 24px; line-height: 1.25; } .${P}-text-heading-product { font-size: 22px; line-height: 1.25; } }\n`;
writeFileSync(join(dist, 'text-styles.css'), ts);

/* ---------- 4. tokens.ts ---------- */
function nest(filterFn, map) {
  const out = {};
  for (const [, t] of reg) {
    if (!filterFn(t)) continue;
    let node = out;
    const p = map(t.dtcgPath);
    p.slice(0, -1).forEach((x) => (node = node[x] ??= {}));
    node[p.at(-1)] = resolve(t.value);
  }
  return out;
}
const tsObj = {
  color: nest((t) => t.dtcgPath[0] === 'color', (p) => p.slice(1)),
  semantic: nest((t) => t.dtcgPath[0] === 'semantic', (p) => p.slice(1)),
  gradient: nest((t) => t.dtcgPath[0] === 'gradient', (p) => p.slice(1)),
  font: nest((t) => t.dtcgPath[0] === 'font', (p) => p.slice(1)),
  textStyle: Object.fromEntries(Object.entries(T.textStyle).map(([k, s]) => [k, { fontFamily: resolve('{font.family.base}'), fontSize: s.size, lineHeight: s.lineHeight, fontWeight: s.weight, ...(s.transform ? { textTransform: s.transform } : {}), ...(s.color ? { color: resolve(s.color) } : {}) }])),
  space: nest((t) => t.dtcgPath[0] === 'space', (p) => p.slice(1)),
  radius: nest((t) => t.dtcgPath[0] === 'radius', (p) => p.slice(1)),
  borderWidth: nest((t) => t.dtcgPath[0] === 'borderWidth', (p) => p.slice(1)),
  shadow: nest((t) => t.dtcgPath[0] === 'shadow', (p) => p.slice(1)),
  motion: nest((t) => t.dtcgPath[0] === 'motion', (p) => p.slice(1)),
  zIndex: nest((t) => t.dtcgPath[0] === 'zIndex', (p) => p.slice(1)),
  breakpoint: nest((t) => t.dtcgPath[0] === 'breakpoint', (p) => p.slice(1)),
  layout: nest((t) => t.dtcgPath[0] === 'layout', (p) => p.slice(1)),
  component: nest((t) => t.dtcgPath[0] === 'component', (p) => p.slice(1)),
};
const cssVars = Object.fromEntries([...reg].map(([k, t]) => [k, `var(${t.css})`]));
let tsOut = `/**\n * Eneba design tokens: typed (generated, do not edit by hand).\n * Measured on eneba.com ${T.meta.measuredAt}. Values are fully resolved.\n */\n\n`;
tsOut += `export const tokens = ${JSON.stringify(tsObj, null, 2)} as const;\n\nexport type Tokens = typeof tokens;\nexport type SemanticColor = \`\${keyof Tokens['semantic'] & string}.\${string}\`;\n\n`;
tsOut += `/** Map of reference key → CSS variable, e.g. cssVar['semantic.bg.page'] === 'var(--en-bg-page)' */\nexport const cssVar = ${JSON.stringify(cssVars, null, 2)} as const;\nexport type CssVarKey = keyof typeof cssVar;\n\n`;
tsOut += `/** Media query helpers (Eneba is desktop-first: max-width queries) */\nexport const media = {\n  mobile: '(max-width: ${resolve('{breakpoint.md}')})',\n  tablet: '(max-width: ${resolve('{breakpoint.lg}')})',\n  compact: '(max-width: ${resolve('{breakpoint.xl}')})',\n  hover: '(hover: hover)',\n  touch: '(hover: none)',\n  reducedMotion: '(prefers-reduced-motion: reduce)',\n} as const;\n\n`;
tsOut += `/** Format integer minor units (e.g. 2874 → "$28.74") the way Eneba displays prices */\nexport function formatPrice(minor: number, currency: string = 'USD', locale: string = 'en-US'): string {\n  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(minor / 100);\n}\n\nexport default tokens;\n`;
writeFileSync(join(dist, 'tokens.ts'), tsOut);

/* ---------- 5. tailwind.preset.js ---------- */
const flatColors = {};
for (const [, t] of reg) {
  if (t.dtcgPath[0] === 'color' && t.type === 'color') {
    const p = t.dtcgPath.slice(1);
    if (p[0] === 'alpha') { (flatColors.alpha ??= {})[p[1]] = `var(${t.css})`; continue; }
    if (p.length === 1) flatColors[p[0]] = `var(${t.css})`;
    else (flatColors[p[0]] ??= {})[p[1]] = `var(${t.css})`;
  }
  if (t.dtcgPath[0] === 'semantic') {
    const [, grp, name] = t.dtcgPath;
    (flatColors[grp] ??= {})[name] = `var(${t.css})`;
  }
}
const pick = (g) => Object.fromEntries([...reg].filter(([, t]) => t.dtcgPath[0] === g).map(([, t]) => [t.dtcgPath.at(-1), `var(${t.css})`]));
const pickRaw = (g) => Object.fromEntries([...reg].filter(([, t]) => t.dtcgPath[0] === g).map(([, t]) => [t.dtcgPath.at(-1), resolve(t.value)]));
const fontPart = (sub) => Object.fromEntries([...reg].filter(([, t]) => t.dtcgPath[0] === 'font' && t.dtcgPath[1] === sub).map(([, t]) => [t.dtcgPath[2], sub === 'family' ? resolve(t.value).split(/,\s*/) : String(resolve(t.value))]));
const motionPart = (sub) => Object.fromEntries([...reg].filter(([, t]) => t.dtcgPath[0] === 'motion' && t.dtcgPath[1] === sub).map(([, t]) => [t.dtcgPath[2], resolve(t.value)]));
const tw = {
  theme: {
    screens: { '2xl': { max: '9999px' } }, // overridden below (desktop-first)
    extend: {
      colors: flatColors,
      fontFamily: fontPart('family'),
      fontWeight: fontPart('weight'),
      fontSize: Object.fromEntries(Object.entries(fontPart('size')).map(([k, v]) => [k, v])),
      lineHeight: fontPart('lineHeight'),
      spacing: Object.fromEntries(Object.entries(pickRaw('space')).map(([k, v]) => [`en-${k}`, v])),
      borderRadius: pick('radius'),
      boxShadow: pick('shadow'),
      backgroundImage: pick('gradient'),
      zIndex: Object.fromEntries(Object.entries(pickRaw('zIndex')).map(([k, v]) => [k, String(v)])),
      transitionDuration: motionPart('duration'),
      transitionTimingFunction: motionPart('easing'),
      maxWidth: { container: resolve('{layout.container-max}'), 'container-wide': resolve('{layout.container-wide}') },
      keyframes: {
        'en-shimmer': { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100%)' } },
        'en-modal-in': { from: { opacity: '0', transform: 'translateY(-10px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        'en-fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'en-sheet-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0%)' } },
        'en-drawer-in': { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'translateX(0%)' } },
      },
      animation: {
        'en-shimmer': 'en-shimmer 1.2s infinite',
        'en-modal-in': 'en-modal-in 200ms',
        'en-fade-in': 'en-fade-in 250ms forwards',
        'en-sheet-up': 'en-sheet-up 250ms',
        'en-drawer-in': 'en-drawer-in 250ms',
        'en-spin': 'spin 1s linear infinite',
      },
    },
  },
};
const screens = { desktop: { max: '1200px' }, tablet: { max: '930px' }, mobile: { max: '600px' }, xs: { max: '400px' }, hover: { raw: '(hover: hover)' }, touch: { raw: '(hover: none)' } };
let twOut = `/**\n * Eneba Tailwind preset (generated). Requires dist/tokens.css to be loaded (colors use CSS vars).\n * Desktop-first screens like eneba.com: \`tablet:\` = max-width 930px, \`mobile:\` = max-width 600px.\n * Usage (tailwind.config.js): presets: [require('eneba-design-tokens/dist/tailwind.preset.cjs')]\n */\n`;
const twFinal = JSON.parse(JSON.stringify(tw));
twFinal.theme.extend.screens = screens;
delete twFinal.theme.screens;
twOut += `module.exports = ${JSON.stringify(twFinal, null, 2)};\n`;
writeFileSync(join(dist, 'tailwind.preset.cjs'), twOut);

/* ---------- 6. contrast report ---------- */
function rgb(c) {
  c = resolve(c);
  if (c.startsWith('#')) { const h = c.slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1); }
  const m = c.match(/rgba?\(([^)]+)\)/); const p = m[1].split(',').map((x) => parseFloat(x)); return [p[0], p[1], p[2], p[3] ?? 1];
}
function over(fg, bg) { const a = fg[3]; return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)).concat(1); }
function lum([r, g, b]) { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); }
function ratio(fg, bg) { const B = rgb(bg); const bgSolid = B[3] < 1 ? over(B, rgb('{purple.700}')) : B; const F = rgb(fg); const fs = F[3] < 1 ? over(F, bgSolid) : F; const a = lum(fs), b = lum(bgSolid); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
const pairs = [
  ['text.primary on bg.page', '{white}', '{purple.700}'], ['text.secondary on bg.page', '{alpha.white-85}', '{purple.700}'], ['text.muted on bg.page', '{alpha.white-70}', '{purple.700}'],
  ['text.soft on bg.page', '{lavender.200}', '{purple.700}'], ['text.subtle on card body', '{lavender.400}', '{purple.950}'], ['text.subtle on bg.page', '{lavender.400}', '{purple.700}'],
  ['text.disabled on bg.page', '{alpha.white-40}', '{purple.700}'], ['black on yellow.500 (primary btn)', '{black}', '{yellow.500}'], ['black on yellow.600 (hover)', '{black}', '{yellow.600}'],
  ['link yellow on bg.page', '{yellow.500}', '{purple.700}'], ['link yellow on surface-raised', '{yellow.500}', '{purple.600}'], ['region.ok teal on card body', '{teal.500}', '{purple.950}'],
  ['region.restricted pink on card body', '{pink.500}', '{purple.950}'], ['discount lime on card body', '{lime.500}', '{purple.950}'], ['white on pink.500 btn', '{white}', '{pink.500}'],
  ['white on pink.700 btn', '{white}', '{pink.700}'], ['purple.950 on teal.300 (cashback)', '{purple.950}', '{teal.300}'], ['white on surface-raised', '{white}', '{purple.600}'],
  ['white on tooltip', '{white}', '{ink.900}'],
];
let md = `# Contrast report (WCAG 2.x), generated\n\nAlpha colors are composited over their background (and alpha backgrounds over \`purple.700\`).\nAA normal text ≥ 4.5, AA large/bold ≥ 3.0.\n\n| Pair | Ratio | AA text | AA large |\n|---|---|---|---|\n`;
for (const [n, f, b] of pairs) { const r = ratio(f, b); md += `| ${n} | ${r.toFixed(2)} | ${r >= 4.5 ? 'pass' : 'FAIL'} | ${r >= 3 ? 'pass' : 'FAIL'} |\n`; }
md += `\nTakeaways: use \`text.subtle\` (#b3aac9) and \`text.disabled\` only for non-essential labels. Never encode status (region OK / restricted) by color alone: pair with an icon + text, as eneba.com does ("Can be activated in …").\n`;
writeFileSync(join(dist, 'contrast-report.md'), md);

/* ---------- 7. copy hand-written css ---------- */
for (const f of ['fonts.css', 'base.css']) copyFileSync(join(root, 'src', f), join(dist, f));
mkdirSync(join(dist, 'fonts'), { recursive: true });
for (const f of ['metropolis-latin-400-normal.woff2', 'metropolis-latin-500-normal.woff2', 'metropolis-latin-700-normal.woff2', 'LICENSE-metropolis.txt']) copyFileSync(join(root, 'src', 'fonts', f), join(dist, 'fonts', f));

console.log(`Built ${reg.size} tokens + ${Object.keys(T.textStyle).length} text styles → dist/`);
