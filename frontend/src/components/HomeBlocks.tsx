import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, ShoppingCart } from "lucide-react";
import { formatMoney } from "@/lib/format";
import { flyToCart } from "@/lib/flyToCart";
import { useCart, useToast } from "@/lib/store";
import type { HeroSlide, ProductCard as P } from "@/lib/types";
import ProductCard from "./ProductCard";
import { PlatformBadge, PlatformIcon } from "./ui";

const DURATION = 7000;
const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Hero carousel: autoplay pauses on hover/focus, has an explicit pause button and never autoplays with reduced motion. */
export function Hero({ slides }: { slides: HeroSlide[] }) {
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  const [stopped, setStopped] = useState(() => reduced());
  const go = useCallback((n: number) => setI((n + slides.length) % slides.length), [slides.length]);
  const paused = hover || stopped;
  const cart = useCart();
  const toast = useToast();
  useEffect(() => {
    if (paused || slides.length < 2) return;
    const t = setTimeout(() => go(i + 1), DURATION);
    return () => clearTimeout(t);
  }, [i, paused, go, slides.length]);
  if (!slides.length) return null;
  return (
    <section className={`hb ${paused ? "is-paused" : ""}`} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}
      aria-roledescription="carousel" aria-label="Featured games" data-testid="hero-banner">
      <div className="hb__stage">
        {slides.map((s, n) => {
          const active = n === i;
          return (
            <div key={s.product.slug} className={`hb__slide ${active ? "is-active" : ""}`} aria-hidden={!active} role="group" aria-roledescription="slide" aria-label={`${n + 1} of ${slides.length}`} data-testid={`hero-slide-${n}`}>
              <picture className="hb__bg">
                <img src={s.background.src} srcSet={s.background.srcset} sizes="100vw" alt="" loading={n === 0 ? "eager" : "lazy"} {...(n === 0 ? { fetchPriority: "high" } : {})} decoding="async" />
              </picture>
              <div className="hb__scrim" />
              <div className="hb__content">
                {s.eyebrow && <span className="en-text-overline hb__eyebrow">{s.eyebrow}</span>}
                {s.logo ? <img className="hb__logo" src={s.logo} alt={s.product.title} loading={n === 0 ? "eager" : "lazy"} /> : <h2>{s.product.title}</h2>}
                <p className="hb__tag"><b>{s.headline}.</b> {s.body}</p>
                <div className="hb__meta">
                  {s.product.platform && <PlatformBadge platform={s.product.platform} size="lg" />}
                  {s.product.discount_percent ? <span className="hb__off">-{s.product.discount_percent}%</span> : null}
                  {s.product.original_price && <span className="hb__old">{formatMoney(s.product.original_price)}</span>}
                  <span className="hb__price" data-testid={`hero-price-${n}`}>{s.product.price ? formatMoney(s.product.price) : "Out of stock"}</span>
                </div>
                <div className="hb__actions">
                  <Link to={`/p/${s.product.slug}`} className="en-btn en-btn--primary en-btn--lg" tabIndex={active ? 0 : -1} data-testid={`hero-cta-${n}`}>{s.cta} <ArrowRight size={18} /></Link>
                  {s.product.offer_id && s.product.in_stock && (
                    <button type="button" className="en-btn en-btn--lg hb__add" tabIndex={active ? 0 : -1} data-testid={`hero-add-${n}`}
                      onClick={(e) => { cart.add(s.product.offer_id!); flyToCart(e.currentTarget, s.product.image); toast(`${s.product.title} added to cart`, "success"); }}>
                      <ShoppingCart size={18} /> Add to cart
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <button type="button" className="hb__arrow hb__arrow--prev" onClick={() => go(i - 1)} aria-label="Previous slide" data-testid="hero-prev"><ChevronLeft /></button>
        <button type="button" className="hb__arrow hb__arrow--next" onClick={() => go(i + 1)} aria-label="Next slide" data-testid="hero-next"><ChevronRight /></button>
        <div className="hb__count" aria-hidden="true"><b>{String(i + 1).padStart(2, "0")}</b> / {String(slides.length).padStart(2, "0")}</div>
        <button type="button" className="hb__pause" onClick={() => setStopped(!stopped)} aria-label={stopped ? "Play slideshow" : "Pause slideshow"} aria-pressed={stopped} data-testid="hero-pause">{stopped ? <Play size={16} /> : <Pause size={16} />}</button>
      </div>
      <div className="hb__tabs" role="tablist" aria-label="Choose slide">
        {slides.map((s, n) => (
          <button key={s.product.slug} type="button" role="tab" aria-selected={n === i} className={`hb__tab ${n === i ? "is-active" : ""}`} onClick={() => go(n)} data-testid={`hero-tab-${n}`}>
            <img src={s.background.src.replace("-1600", "-960")} alt="" loading="lazy" />
            <img className="hb__tab-cover" src={s.product.image} alt="" loading="lazy" />
            <span className="hb__tab-txt"><span>{s.product.title}</span>{s.product.price && <small>{formatMoney(s.product.price)}</small>}</span>
            <i className="hb__progress" style={{ animationDuration: `${DURATION}ms` }} key={n === i ? `on-${i}` : "off"} />
          </button>
        ))}
      </div>
    </section>
  );
}

export function Rail({ title, items, seeAll, testid }: { title: string; items: P[]; seeAll?: string; testid: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const update = () => { const el = ref.current; if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 }); };
  useEffect(update, [items.length]);
  const scroll = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: reduced() ? "auto" : "smooth" });
  if (!items.length) return null;
  return (
    <section className="rail" data-testid={testid} aria-label={title}>
      <div className="rail__head">
        <h2>{title}</h2>
        <div className="rail__nav">
          {seeAll && <Link to={seeAll} className="en-link rail__all" data-testid={`${testid}-see-all`}>See all</Link>}
          <button type="button" className="rail__btn" onClick={() => scroll(-1)} disabled={edge.start} aria-label="Scroll left"><ChevronLeft size={18} /></button>
          <button type="button" className="rail__btn" onClick={() => scroll(1)} disabled={edge.end} aria-label="Scroll right"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="rail__viewport">
        <div className="rail__track" ref={ref} onScroll={update}>{items.map((p, n) => <ProductCard key={p.id} p={p} testid={`${testid}-card-${n}`} />)}</div>
      </div>
    </section>
  );
}

export function PlatformTiles({ title, items }: { title: string; items: { platform: string; label: string; products_count: number; href: string }[] }) {
  return (
    <section className="tiles" data-testid="categories-section" aria-label={title}>
      <h2>{title}</h2>
      <div className="tiles__grid">
        {items.map((c) => (
          <Link key={c.platform} to={c.href} className="tile" style={{ ["--pb-bg" as any]: `var(--en-platform-${c.platform}-bg)` }} data-testid={`category-tile-${c.platform}`}>
            <span className="tile__icon"><PlatformIcon platform={c.platform} size={20} /></span>
            <span className="tile__txt"><b>{c.label}</b><span className="tile__count">{c.products_count} {c.products_count === 1 ? "product" : "products"}</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
