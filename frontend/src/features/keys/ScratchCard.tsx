/* Scratch-to-reveal key card (spec §5). The code is NOT in the page until the first scratch / "Reveal" click calls
   POST /orders/{order}/items/{item}/reveal. The canvas only controls the moment of display; access control is server-side. */
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CheckCircle2 as CheckCircle, ChevronDown, Copy as CopyIcon, Info as InfoIcon, KeyRound as KeyIcon, Lock } from "lucide-react";
import { useToast } from "@/lib/store";
import { formatDate } from "@/lib/format";
import { PlatformBadge, RegionLabel, FadeImg, platformLabel, COIN_SRC } from "@/components/ui";
import type { OrderItem, Reveal } from "@/lib/types";

const copy = (t: string) => (navigator.clipboard?.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).catch(() => {
  const a = document.createElement("textarea"); a.value = t; a.style.position = "fixed"; a.style.opacity = "0"; document.body.appendChild(a); a.select();
  const ok = document.execCommand("copy"); a.remove(); if (!ok) throw new Error("copy failed");
});
const THRESHOLD = 0.6; // share of the foil that must be cleared (token --en-scratch-reveal-threshold)
const MASK_W = 64; const MASK_H = 12; // tiny mask used to measure progress cheaply
const COIN = 34; const COIN_ANCHOR = 0.82; // contact point = 82% down the coin
const EDGE_PX = 3; // visible coin thickness when tilted
const FLAKE_TONES = ["#ece8f6", "#d3cde3", "#b9b1cf", "#f8f6fc", "#a59cc2"];
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* Brushed silver-lavender foil (lavender primitives), fine grain, tone-on-tone diamond micro-print */
function paintFoil(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number) {
  ctx.globalCompositeOperation = "source-over";
  const v = ctx.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, "#e4e0ee"); v.addColorStop(0.45, "#c4bdd6"); v.addColorStop(0.55, "#bab2cf"); v.addColorStop(1, "#d6d0e3");
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
  const s = ctx.createLinearGradient(0, 0, w, 0);
  [[0, 0], [0.22, 0.38], [0.34, 0], [0.62, 0], [0.74, 0.26], [0.86, 0], [1, 0]].forEach(([p, a]: number[]) => s.addColorStop(p, `rgba(255,255,255,${a})`));
  ctx.fillStyle = s; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 1) {
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${Math.random() * 0.14})` : `rgba(70,24,172,${Math.random() * 0.05})`;
    ctx.fillRect(0, y, w, 0.5);
  }
  ctx.fillStyle = "rgba(70,24,172,.09)";
  for (let y = 6, r = 0; y < h; y += 12, r++) for (let x = (r % 2) * 10 + 4; x < w; x += 20) {
    ctx.beginPath(); ctx.moveTo(x, y - 2.5); ctx.lineTo(x + 2.5, y); ctx.lineTo(x, y + 2.5); ctx.lineTo(x - 2.5, y); ctx.fill();
  }
  const W = Math.round(w * dpr); const H = Math.round(h * dpr);
  const img = ctx.getImageData(0, 0, W, H); const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 18; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
  ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.fillRect(0, 0, w, 1);
  ctx.fillStyle = "rgba(31,10,77,.28)"; ctx.fillRect(0, h - 1, w, 1);
  ctx.font = "800 11px metropolis, Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "2.5px";
  // label is centred in the free space to the right of the resting coin, shortened on narrow strips
  const free = COIN + 12; const label = ctx.measureText("SCRATCH TO REVEAL").width + 16 > w - free ? "SCRATCH" : "SCRATCH TO REVEAL";
  const lx = (free + w) / 2;
  ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.fillText(label, lx, h / 2 + 2);
  ctx.fillStyle = "rgba(53,17,131,.78)"; ctx.fillText(label, lx, h / 2 + 1);
}

type Props = { item: OrderItem; orderNumber: string; revealKey: () => Promise<Reveal>; testid?: string };
export default function ScratchCard({ item, orderNumber, revealKey, testid = "scratch" }: Props) {
  if (item.key_status === "locked") return <LockedCard item={item} orderNumber={orderNumber} testid={testid} />;
  return <ScratchInner item={item} orderNumber={orderNumber} revealKey={revealKey} testid={testid} />;
}

function LockedCard({ item, orderNumber, testid }: { item: OrderItem; orderNumber: string; testid: string }) {
  return (
    <div className="kc-wrap"><div className="kc is-locked" data-testid={`${testid}-locked`}>
      <div className="kc__holo" aria-hidden="true" />
      <div className="kc__inner"><div className="kc__top">
        <div className="kc__cover"><FadeImg src={item.product.image} alt="" /></div>
        <div className="kc__info"><span className="en-text-overline">Key locked</span><b className="kc__title">{item.product.title}</b>
          <span className="kc__order">Order {orderNumber} · awaiting payment</span></div>
      </div><div className="kc__cut" aria-hidden="true" />
      <div className="kc__bottom"><p className="kc__locked"><Lock size={16} /> The key becomes available once the demo payment succeeds.</p></div></div>
    </div></div>
  );
}

type Point = { x: number; y: number };
type Mask = { ctx: CanvasRenderingContext2D; w: number; h: number; sx: number; sy: number; edge: number };
type Flake = { x: number; y: number; vx: number; vy: number; r: number; vr: number; s: number; c: string; life: number };
type Phase = "idle" | "loading" | "scratching" | "error" | "revealing" | "revealed";

function ScratchInner({ item, orderNumber, revealKey, testid }: Required<Props>) {
  const layer = useRef<HTMLDivElement>(null); const wrap = useRef<HTMLDivElement>(null); const foil = useRef<HTMLCanvasElement>(null); const fx = useRef<HTMLCanvasElement>(null);
  const coinEl = useRef<HTMLSpanElement>(null); const coinBody = useRef<HTMLSpanElement>(null); const shadow = useRef<HTMLElement>(null);
  const mask = useRef<Mask | null>(null); const last = useRef<Point | null>(null); const drawing = useRef(false); const lastMeasure = useRef(0);
  const flakes = useRef<Flake[]>([]); const fxRaf = useRef(0); const coinRaf = useRef(0); const alive = useRef(true); const timers = useRef<number[]>([]);
  const requested = useRef(false); const hovering = useRef(false);
  // coin pose (all smoothed in one rAF loop): position, visibility, press (0 flat → 1 on edge), lean, flip-away
  const P = useRef({ x: 0, y: 0, tx: 0, ty: 0, k: 0.2, vis: 0, tvis: 1, press: 0, tpress: 0, lean: 0, tlean: 0, spin: 0, tspin: 0, lift: 0, tlift: 0, rotZ: -14, placed: false });
  const [phase, setPhase] = useState<Phase>("idle");
  const [code, setCode] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [steps, setSteps] = useState(false);
  const [revealedAt, setRevealedAt] = useState<Date | null>(null);
  const [activation, setActivation] = useState<Reveal["activation"] | null>(null);
  const [resting, setResting] = useState(true);
  const [pressing, setPressing] = useState(false);
  const [selectable, setSelectable] = useState(false); // code becomes selectable only after the reveal drag ends
  const pointerDown = useRef(false);
  const toast = useToast();
  const later = (fn: () => void, ms: number) => { const t = window.setTimeout(() => { if (alive.current) fn(); }, ms); timers.current.push(t); };
  useEffect(() => { alive.current = true; return () => { alive.current = false; timers.current.forEach(clearTimeout); cancelAnimationFrame(fxRaf.current); cancelAnimationFrame(coinRaf.current); fxRaf.current = 0; coinRaf.current = 0; }; }, []);

  /* ---------- geometry ---------- */
  const foilBox = () => { const a = foil.current?.getBoundingClientRect(); const b = layer.current?.getBoundingClientRect(); return a && b ? { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height } : null; };
  const restPoint = () => { const o = foilBox(); return o ? { x: o.x + COIN * 0.5 + 6, y: o.y + o.h / 2 + COIN * (COIN_ANCHOR - 0.5) } : null; };

  /* ---------- coin animation loop ---------- */
  const coinTick = useCallback(() => {
    const p = P.current; const r = reduced() ? 1 : null;
    p.x += (p.tx - p.x) * (r || p.k); p.y += (p.ty - p.y) * (r || p.k);
    p.vis += (p.tvis - p.vis) * (r || 0.2); p.press += (p.tpress - p.press) * (r || 0.3);
    p.lean += (p.tlean - p.lean) * (r || 0.2); p.tlean *= 0.86;
    p.spin += (p.tspin - p.spin) * (r || 0.12); p.lift += (p.tlift - p.lift) * (r || 0.16);
    p.rotZ = -14 - 10 * p.press + p.lean;
    const o = coinEl.current; const c = coinBody.current; const s = shadow.current;
    if (o && c && s) {
      o.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0)`;
      o.style.opacity = p.vis.toFixed(3);
      // 2D projection of the old 3D pose: tilt onto the edge (62°) and the finishing flip (spin) become scaleX
      const a = ((62 * p.press + p.spin) * Math.PI) / 180; const cos = Math.cos(a); const sx = Math.sign(cos || 1) * Math.max(0.08, Math.abs(cos));
      const sy = Math.cos((16 * (1 - p.press) * Math.PI) / 180); const base = 0.86 + 0.14 * p.vis;
      c.style.transform = `translateY(${(-p.lift).toFixed(2)}px) rotate(${p.rotZ.toFixed(2)}deg) scale(${(base * sx).toFixed(3)}, ${(base * sy).toFixed(3)})`;
      c.style.setProperty("--edge", (EDGE_PX * Math.sin(a) / Math.max(0.25, Math.abs(cos))).toFixed(2));
      const up = 1 - p.press;
      s.style.transform = `translate(${(2 + 7 * up + p.lift * 0.3).toFixed(2)}px, ${(1 + 5 * up + p.lift * 0.4).toFixed(2)}px) scale(${(1 - 0.5 * p.press).toFixed(3)}, ${(1 - 0.3 * p.press).toFixed(3)})`;
      s.style.opacity = (p.vis * (0.5 - 0.12 * p.press) * (1 - Math.min(1, p.lift / 30))).toFixed(3);
    }
    const moving = Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) + Math.abs(p.tvis - p.vis) + Math.abs(p.tpress - p.press) + Math.abs(p.lean) + Math.abs(p.tspin - p.spin) + Math.abs(p.tlift - p.lift);
    coinRaf.current = moving > 0.02 ? requestAnimationFrame(coinTick) : 0;
  }, []);
  const kick = useCallback(() => { if (!coinRaf.current) coinRaf.current = requestAnimationFrame(coinTick); }, [coinTick]);
  const toRest = useCallback((snap = false) => {
    const rp = restPoint(); if (!rp) return; const p = P.current;
    p.tx = rp.x; p.ty = rp.y; p.k = 0.14; p.tpress = 0; p.tlean = 0;
    if (snap || !p.placed) { p.x = rp.x; p.y = rp.y; p.placed = true; p.tvis = 1; p.vis = 1; }
    setResting(true); cancelAnimationFrame(coinRaf.current); coinRaf.current = 0; coinTick(); // paint the resting coin right away, no fade-in wait
  }, [coinTick]);

  /* ---------- foil + canvases ---------- */
  const setup = useCallback(() => {
    const c = foil.current; const w = wrap.current; if (!c || !w) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3); const { width, height } = w.getBoundingClientRect();
    if (!width || !height) return;
    c.width = Math.round(width * dpr); c.height = Math.round(height * dpr);
    const ctx = c.getContext("2d", { willReadFrequently: true })!; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintFoil(ctx, width, height, dpr);
    const m = document.createElement("canvas"); m.width = MASK_W; m.height = MASK_H;
    const mc = m.getContext("2d", { willReadFrequently: true })!; mc.fillStyle = "#000"; mc.fillRect(0, 0, MASK_W, MASK_H);
    mask.current = { ctx: mc, w: width, h: height, sx: MASK_W / width, sy: MASK_H / height, edge: Math.max(18, height * 0.62) };
    const f = fx.current; const L = layer.current;
    if (f && L) { const r = L.getBoundingClientRect(); f.width = Math.round(r.width * dpr); f.height = Math.round(r.height * dpr); f.style.width = `${r.width}px`; f.style.height = `${r.height}px`; f.getContext("2d")!.setTransform(dpr, 0, 0, dpr, 0, 0); }
  }, []);

  useLayoutEffect(() => { setup(); toRest(true); }, [setup, toRest]);
  useEffect(() => { // repaint once the brand font is ready so the label never falls back to Arial
    document.fonts?.load("800 11px metropolis").then(() => { if (alive.current && !requested.current) { setup(); if (!hovering.current) toRest(true); } }).catch(() => {});
  }, [setup]);
  useEffect(() => { // late layout shifts (cover image, fonts, route transition) must not leave the resting coin misplaced or hidden
    const L = layer.current; if (!L || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => { if (!requested.current) setup(); if (!hovering.current && !drawing.current) toRest(true); });
    ro.observe(L); return () => ro.disconnect();
  }, [setup, toRest]);
  useEffect(() => {
    let t = 0; const onResize = () => { clearTimeout(t); t = window.setTimeout(() => { if (!requested.current) setup(); if (!hovering.current) toRest(true); }, 150); };
    window.addEventListener("resize", onResize); return () => { window.removeEventListener("resize", onResize); clearTimeout(t); };
  }, [setup, toRest]);

  /* ---------- shavings ---------- */
  const fxTick = useCallback(() => {
    const f = fx.current; if (!f) return; const ctx = f.getContext("2d")!; const list = flakes.current;
    ctx.clearRect(0, 0, f.width, f.height);
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i]; p.life -= 16; if (p.life <= 0) { list.splice(i, 1); continue; }
      p.vy += 0.28; p.vx *= 0.92; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.globalAlpha = Math.min(0.9, p.life / 180); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.scale(1, Math.abs(Math.cos(p.r * 1.7)) * 0.8 + 0.2); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); ctx.restore();
    }
    fxRaf.current = list.length ? requestAnimationFrame(fxTick) : 0;
  }, []);
  const spawn = useCallback((x: number, y: number, n: number, spread = 1, dir = 0) => {
    if (reduced()) return; const list = flakes.current;
    for (let i = 0; i < n && list.length < 48; i++) list.push({ x: x + (Math.random() - 0.5) * 8 * spread, y: y + (Math.random() - 0.5) * 6 * spread, vx: -dir * (0.4 + Math.random() * 0.8) + (Math.random() - 0.5) * 1.2, vy: -Math.random() * 0.9, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, s: 1.2 + Math.random() * 2, c: FLAKE_TONES[(Math.random() * FLAKE_TONES.length) | 0], life: 260 + Math.random() * 260 });
    if (!fxRaf.current) fxRaf.current = requestAnimationFrame(fxTick);
  }, [fxTick]);

  /* ---------- key request ---------- */
  const requestCode = useCallback(() => {
    if (requested.current) return; requested.current = true;
    setPhase((p) => (p === "idle" || p === "error" ? "loading" : p));
    Promise.resolve().then(revealKey).then((r) => {
      if (!alive.current) return; setCode(r.code); setActivation(r.activation); setPhase((p) => (p === "loading" ? "scratching" : p));
    }).catch(() => { if (!alive.current) return; requested.current = false; setPhase("error"); });
  }, [revealKey]);

  const finish = useCallback(() => {
    drawing.current = false; setPressing(false); setPhase("revealing"); setProgress(1);
    const o = foilBox(); if (o) for (let i = 0; i < 6; i++) spawn(o.x + o.w * (0.1 + i * 0.16), o.y + o.h / 2, 4, 2);
    const p = P.current; p.tpress = 0; p.tspin = 360; p.tlift = 22; p.k = 0.2; kick(); // coin flips up and away
    later(() => { P.current.tvis = 0; kick(); }, reduced() ? 0 : 260);
    later(() => {
      setPhase("revealed"); setRevealedAt(new Date());
      const unlock = () => { window.getSelection?.()?.removeAllRanges(); if (alive.current) setSelectable(true); };
      if (pointerDown.current) window.addEventListener("pointerup", () => { pointerDown.current = false; unlock(); }, { once: true }); else unlock();
    }, reduced() ? 0 : 420);
  }, [spawn, kick]); // eslint-disable-line react-hooks/exhaustive-deps

  const measure = useCallback(() => {
    const m = mask.current; if (!m) return;
    const d = m.ctx.getImageData(0, 0, MASK_W, MASK_H).data; let clear = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 128) clear++;
    setProgress(clear / (MASK_W * MASK_H));
  }, []);
  useEffect(() => { if (code && progress >= THRESHOLD && (phase === "scratching" || phase === "loading")) finish(); }, [code, progress, phase, finish]);

  /* ---------- coin-edge scrape ----------
     The blade is the coin's visible edge: same angle as the tilted coin (rotZ), stamped every 1.2px with jittered
     length → ragged, paper-like borders; chips at the blade ends and rare crumbs left in the path. */
  const scrape = (x: number, y: number) => {
    const ctx = foil.current?.getContext("2d"); const m = mask.current; if (!ctx || !m) return; const prev = last.current || { x, y };
    const dx = x - prev.x; const dy = y - prev.y; const dist = Math.hypot(dx, dy); const n = Math.max(1, Math.ceil(dist / 1.2));
    const ang = ((90 + P.current.rotZ) * Math.PI) / 180; const ca = Math.cos(ang); const sa = Math.sin(ang);
    ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "#000";
    for (let i = 1; i <= n; i++) {
      const t = i / n; const px = prev.x + dx * t; const py = prev.y + dy * t;
      const half = (m.edge / 2) * (0.82 + Math.random() * 0.3); const th = 1.6 + Math.random() * 1.4;
      ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.fillRect(-half, -th / 2, half * 2, th); ctx.restore();
      if (Math.random() < 0.35) { const e = (Math.random() < 0.5 ? -1 : 1) * (half + Math.random() * 3); ctx.beginPath(); ctx.arc(px + ca * e, py + sa * e, 0.6 + Math.random() * 1.4, 0, Math.PI * 2); ctx.fill(); }
    }
    if (dist > 2 && Math.random() < 0.18) {
      ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = FLAKE_TONES[(Math.random() * 3) | 0];
      const e = (Math.random() - 0.5) * m.edge * 0.7; ctx.beginPath(); ctx.arc(x + ca * e, y + sa * e, 0.7 + Math.random(), 0, Math.PI * 2); ctx.fill();
    }
    m.ctx.globalCompositeOperation = "destination-out"; m.ctx.lineCap = "butt"; m.ctx.lineWidth = Math.max(1, Math.abs(sa) * m.edge * m.sy);
    m.ctx.beginPath(); m.ctx.moveTo(prev.x * m.sx, prev.y * m.sy); m.ctx.lineTo(x * m.sx + 0.01, y * m.sy); m.ctx.stroke();
    last.current = { x, y };
    if (dist > 3 && Math.random() < 0.45) { const o = foilBox(); if (o) spawn(o.x + x, o.y + y, 1, 1, Math.sign(dx)); }
    const now = performance.now(); if (now - lastMeasure.current > 80) { lastMeasure.current = now; measure(); }
  };

  /* ---------- pointer handling on the enlarged zone ---------- */
  const live = phase !== "revealing" && phase !== "revealed";
  const toLayer = (e: PointerEvent): Point => { const r = layer.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const toFoil = (e: { clientX: number; clientY: number }): Point => { const r = foil.current!.getBoundingClientRect(); const m = mask.current!; return { x: (e.clientX - r.left) * (m.w / r.width), y: (e.clientY - r.top) * (m.h / r.height) }; };
  const follow = (e: PointerEvent) => {
    const p = P.current; const q = toLayer(e); const vx = q.x - p.tx;
    p.tx = q.x; p.ty = q.y; p.k = hovering.current && !resting ? 0.5 : 0.3; p.tvis = 1;
    if (drawing.current) p.tlean = clamp(p.tlean + vx * 0.9, -14, 14);
    kick();
  };
  const onEnter = (e: React.PointerEvent) => { if (!live) return; hovering.current = true; setResting(false); follow(e.nativeEvent); };
  const onLeave = (e: React.PointerEvent) => { hovering.current = false; if (!drawing.current && live) toRest(); else if (e.pointerType !== "mouse" && live) toRest(); };
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!live || !mask.current) return; e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId);
    drawing.current = true; pointerDown.current = true; hovering.current = true; setPressing(true); setResting(false); last.current = null;
    P.current.tpress = 1; follow(e.nativeEvent); requestCode(); const p = toFoil(e); scrape(p.x, p.y);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!live) return; follow(e.nativeEvent); if (!drawing.current || !mask.current) return;
    const evs = e.nativeEvent.getCoalescedEvents?.() || [e.nativeEvent]; for (const ev of evs) { const p = toFoil(ev); scrape(p.x, p.y); }
  };
  const onUp = (e?: React.PointerEvent) => {
    pointerDown.current = false; if (!drawing.current) return; drawing.current = false; setPressing(false); last.current = null; P.current.tpress = 0; kick(); measure();
    if (e?.pointerType && e.pointerType !== "mouse") { hovering.current = false; later(() => { if (!drawing.current) toRest(); }, 350); }
  };

  const showNow = () => { requestCode(); setProgress(THRESHOLD); };
  const retry = () => { requestCode(); };
  const doCopy = () => { if (!code || phase !== "revealed") return; copy(code).then(() => { setCopied(true); toast("Key copied to clipboard", "success"); later(() => setCopied(false), 1800); }).catch(() => toast("Copy failed. Select the key and copy it manually")); };

  const revealed = phase === "revealed"; const showCode = code && (phase === "revealing" || revealed);
  const pct = Math.round(Math.min(1, progress / THRESHOLD) * 100);
  const segments = (code || "DEMO-••••-••••-••••").split("-");
  const status = revealed ? `Revealed ${revealedAt?.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} · marked as viewed`
    : phase === "loading" ? "Securing your key…" : phase === "idle" ? (item.key_status === "revealed" ? `Revealed on ${formatDate(item.revealed_at)}. Scratch again to show it` : "Pick up the coin and scratch the strip") : phase === "error" ? null : `${pct}% scratched`;
  return (
    <div className="kc-wrap">
      <div className={`kc ${revealed ? "is-revealed" : ""}`} data-testid={testid}>
        <div className="kc__holo" aria-hidden="true" />
        <div className="kc__inner">
          <div className="kc__top">
            <div className="kc__cover"><FadeImg src={item.product.image} alt="" /></div>
            <div className="kc__info">
              <span className="en-text-overline">Your digital key</span>
              <b className="kc__title">{item.product.title}</b>
              <div className="kc__chips"><PlatformBadge platform={item.platform} /><RegionLabel region={item.region} label={item.region_label} compat={null} /></div>
              <span className="kc__order">Order {orderNumber} · Sold by {item.seller}</span>
            </div>
          </div>
          <div className="kc__cut" aria-hidden="true" />
          <div className="kc__bottom" ref={layer}>
            <div className={`kf ${showCode ? "is-shown" : ""} ${revealed ? "is-revealed" : ""} ${selectable ? "is-selectable" : ""}`}>
              <span className="kf__icon" aria-hidden="true">{revealed ? <CheckCircle size={20} /> : <KeyIcon size={20} />}</span>
              <div ref={wrap} className="kf__slot">
                <div className="kf__code" aria-live="polite" aria-label={showCode ? `Your key: ${code}` : "Key hidden"} data-code={showCode ? code : ""} data-testid={`${testid}-code`}>
                  {segments.map((s, n) => (
                    <React.Fragment key={n}>
                      {n > 0 && <span className="kf__sep">-</span>}
                      <span className={`kf__seg ${code ? "" : "is-skel"}`} style={{ animationDelay: `${n * 70}ms` }}>{s}</span>
                    </React.Fragment>
                  ))}
                </div>
                {!revealed && <canvas ref={foil} className={`kf__foil ${phase === "revealing" ? "is-dissolving" : ""}`} aria-hidden="true" data-testid={`${testid}-canvas`} />}
                {phase === "idle" && <span className="kf__sheen" aria-hidden="true" />}
              </div>
              <button type="button" className={`kf__copy ${copied ? "is-copied" : ""}`} onClick={doCopy} disabled={!revealed} aria-label="Copy key" data-testid={`${testid}-copy`}>
                {copied ? <CheckCircle size={16} /> : <CopyIcon size={16} />}<span>{copied ? "Copied" : "Copy"}</span>
              </button>
              {!revealed && <i className="kf__progress" style={{ transform: `scaleX(${pct / 100})` }} aria-hidden="true" />}
            </div>
            {live && (
              <div className="kf__zone" role="application" aria-label="Scratch area. Drag across the strip with the coin to reveal your key, or use Reveal without scratching."
                onPointerEnter={onEnter} onPointerLeave={onLeave} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
                data-testid={`${testid}-zone`} />
            )}
            <canvas ref={fx} className="kf__fx" aria-hidden="true" />
            <span ref={coinEl} className={`kf__coin ${resting && live ? "is-resting" : ""} ${pressing ? "is-pressing" : ""}`} aria-hidden="true" data-testid={`${testid}-coin`}>
              <i ref={shadow} className="kf__coin-shadow" />
              <span className="kf__coin-bob">
                <span ref={coinBody} className="coin2d">
                  <i className="coin2d__edge" />
                  <img className="coin2d__face" src={COIN_SRC} alt="" width={COIN} height={COIN} draggable={false} />
                </span>
              </span>
            </span>
            <div className="kc__status">
              {phase === "error" ? (
                <span className="kc__error" role="alert" data-testid={`${testid}-error`}><InfoIcon size={16} /> We couldn't load your key. <button type="button" className="kc__link kc__link--strong" onClick={retry} data-testid={`${testid}-retry`}>Try again</button></span>
              ) : (
                <span className="kc__hint" data-testid={`${testid}-status`}>{status}</span>
              )}
              {!revealed && <button type="button" className="kc__link" onClick={showNow} disabled={phase === "revealing" || phase === "loading"} data-testid={`${testid}-show-code`}>Reveal without scratching</button>}
            </div>
            {revealed && (
              <div className="kc__actions">
                {activation?.url && <a className="en-btn en-btn--primary" href={activation.url} target="_blank" rel="noreferrer" data-testid={`${testid}-activate`}><KeyIcon size={16} /> Activate on {activation.label}</a>}
              </div>
            )}
            <button type="button" className={`kc__steps-btn ${steps ? "is-open" : ""}`} onClick={() => setSteps(!steps)} aria-expanded={steps} data-testid={`${testid}-steps-toggle`}>
              How to activate on {platformLabel(item.platform)} <ChevronDown size={16} />
            </button>
            <div className={`kc__steps ${steps ? "is-open" : ""}`}>
              <ol>{(activation?.steps ?? ["Reveal the key first.", "Then follow the steps shown here for " + platformLabel(item.platform) + "."]).map((t, n) => <li key={n}>{t}</li>)}</ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
