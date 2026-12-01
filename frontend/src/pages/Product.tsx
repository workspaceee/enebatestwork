import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Heart, Info, ShieldCheck, ShoppingCart, Zap } from "lucide-react";
import { api } from "@/lib/api";
import { formatDate, formatMoney, imageSet } from "@/lib/format";
import { flyToCart } from "@/lib/flyToCart";
import { useCart, useFavoriteToggle, useMe, usePrefs, useToast } from "@/lib/store";
import type { Offer, ProductDetail } from "@/lib/types";
import { NotFound } from "@/App";
import { DemoRating, ErrorState, FadeImg, PlatformBadge, RegionLabel, SellerMonogram, Skeleton } from "@/components/ui";

function OfferRow({ o, n, onBuy, onAdd }: { o: Offer; n: number; onBuy: () => void; onAdd: (from: Element | null) => void }) {
  const best = o.badges.includes("best_match");
  const cheapest = o.badges.includes("cheapest");
  const blocked = !o.compatibility.works;
  return (
    <li className={`of ${o.in_stock ? "" : "is-oos"} ${best ? "is-best" : ""} ${blocked ? "is-blocked" : ""}`} data-testid={`offer-row-${n}`}>
      {(best || cheapest) && (
        <div className="of__tags">
          {best && <span className="of__tag of__tag--best" data-testid={`offer-badge-best-${n}`}><Sparkle /> Best for you</span>}
          {cheapest && <span className="of__tag of__tag--cheap" data-testid={`offer-badge-cheapest-${n}`}>Lowest price</span>}
        </div>
      )}
      <div className="of__seller">
        <SellerMonogram name={o.seller.name} monogram={o.seller.monogram} tone={o.seller.tone} size={44} />
        <div className="of__seller-txt">
          <b className="of__name">{o.seller.name}</b>
          <DemoRating rating={o.seller.rating} count={o.seller.ratings_count} />
          <span className={`of__stock ${o.in_stock && o.stock <= 2 ? "is-low" : ""}`} data-testid={`offer-stock-${n}`}>
            {!o.in_stock ? "Sold out" : o.stock <= 2 ? `Only ${o.stock} ${o.stock === 1 ? "key" : "keys"} left` : "In stock"}
          </span>
        </div>
      </div>
      <div className="of__facts">
        <span className="of__facts-label">You get</span>
        <div className="of__facts-row">
          <PlatformBadge platform={o.platform} />
          <span className="of__delivery"><Zap size={14} aria-hidden="true" /> Instant key</span>
        </div>
        <RegionLabel region={o.region} label={o.region_label} compat={o.compatibility} testid={`offer-region-${n}`} />
      </div>
      <div className="of__buy">
        <div className="of__price">
          {(o.original_price || o.discount_percent) && (
            <span className="of__was">{o.original_price && <s>{formatMoney(o.original_price)}</s>}{o.discount_percent ? <span className="of__off">-{o.discount_percent}%</span> : null}</span>
          )}
          <b data-testid={`offer-price-${n}`}>{formatMoney(o.price)}</b>
        </div>
        <div className="of__cta">
          {o.in_stock ? (
            <>
              <button type="button" className="en-btn en-btn--primary" onClick={onBuy} data-testid={`offer-buy-${n}`}>Buy now</button>
              <button type="button" className="en-btn en-btn--outline of__add" onClick={(e) => onAdd(e.currentTarget)} aria-label={`Add ${o.seller.name} offer to cart`} title="Add to cart" data-testid={`offer-add-${n}`}><ShoppingCart size={18} /></button>
            </>
          ) : <span className="of__oos" data-testid={`offer-oos-${n}`}>Out of stock</span>}
        </div>
      </div>
      {blocked && o.in_stock && (
        <p className="of__warn" role="note" data-testid={`offer-region-warning-${n}`}><Info size={14} /> This key is for {o.region_label}. It won't activate on an account from {o.compatibility.country_name}. Change your region in the header if you play elsewhere.</p>
      )}
    </li>
  );
}

const Sparkle = () => <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" /></svg>;

export default function Product() {
  const { slug = "" } = useParams();
  const { currency, country } = usePrefs();
  const [sort, setSort] = useState("best");
  const cart = useCart();
  const toast = useToast();
  const me = useMe().data;
  const fav = useFavoriteToggle();
  const nav = useNavigate();
  const p = useQuery({ queryKey: ["product", slug, currency, country], queryFn: () => api<ProductDetail>(`/products/${slug}`).then((r) => r.data) });
  const offers = useQuery({ queryKey: ["offers", p.data?.id, sort, currency, country], enabled: !!p.data, queryFn: () => api<Offer[]>(`/products/${p.data!.id}/offers`, { query: { sort } }) });

  if (p.isError && (p.error as any).status === 404) return <NotFound />;
  if (p.isError) return <main className="en-container page"><ErrorState message={(p.error as Error).message} onRetry={() => p.refetch()} /></main>;
  if (!p.data) return <main className="en-container page pdp" aria-busy="true"><div className="pdp__top"><Skeleton h={420} w={300} /><div className="pdp__info"><Skeleton h={36} /><Skeleton h={18} w="50%" /><Skeleton h={120} /></div></div></main>;
  const d = p.data;
  const isFav = !!me?.favorite_ids?.includes(d.id);
  const add = (o: Offer, go = false, from?: Element | null) => {
    cart.add(o.id);
    if (!go) flyToCart(from, d.image);
    if (go) nav("/cart");
    else toast(`Added: ${d.title} from ${o.seller.name}`, "success");
  };

  return (
    <main className="en-container page pdp" data-testid="product-page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span className="crumbs__sep" aria-hidden="true">/</span><Link to="/store">Store</Link><span className="crumbs__sep" aria-hidden="true">/</span><span aria-current="page">{d.title}</span></nav>
      <div className="pdp__top">
        <figure className="pdp__cover">
          <FadeImg src={d.image} srcSet={imageSet(d.image)} sizes="300px" alt={`${d.title} cover art`} loading="eager" />
          <figcaption>{d.image_credit}</figcaption>
        </figure>
        <div className="pdp__info">
          <h1 className="en-text-heading-product" data-testid="product-title">{d.title}</h1>
          <div className="pdp__facts" data-testid="product-facts">
            {d.platform && <PlatformBadge platform={d.platform} size="lg" />}
            {d.region && <RegionLabel region={d.region} label={d.region_label} compat={d.compatibility} variant="block" testid="product-region" />}
            <span className="pdp__fact"><Zap size={16} /> Instant digital delivery</span>
          </div>
          <p className="pdp__desc">{d.description}</p>
          <dl className="pdp__meta">
            {d.developer && <><dt>Developer</dt><dd>{d.developer}</dd></>}
            {d.publisher && <><dt>Publisher</dt><dd>{d.publisher}</dd></>}
            {d.release_date && <><dt>Release</dt><dd>{formatDate(d.release_date)}</dd></>}
            {d.genres.length > 0 && <><dt>Genres</dt><dd>{d.genres.join(", ")}</dd></>}
          </dl>
          <div className="pdp__buy">
            <div>
              <span className="pdp__from">{d.in_stock ? `Best price from ${d.offers_count} ${d.offers_count === 1 ? "offer" : "offers"}` : "Currently out of stock"}</span>
              <b className="en-text-price-total" data-testid="product-price">{d.in_stock ? formatMoney(d.price) : "—"}</b>
            </div>
            <a href="#offers" className="en-btn en-btn--primary en-btn--lg" data-testid="product-compare">Compare offers</a>
            <button type="button" className={`en-btn en-btn--outline en-btn--lg pdp__fav ${isFav ? "is-on" : ""}`} aria-pressed={isFav} onClick={() => (me ? fav.mutate({ id: d.id, on: !isFav }) : toast("Sign in to use the wishlist"))} data-testid="product-favorite"><Heart size={18} /> {isFav ? "Saved" : "Wishlist"}</button>
          </div>
          <p className="pdp__trust"><ShieldCheck size={16} /> You see the platform, activation region and final price before paying. Payment on NemX is a demo: no money is charged.</p>
        </div>
      </div>

      <section id="offers" className="offers" data-testid="offers-section">
        <div className="offers__head">
          <h2>Offers from sellers <span className="offers__count">{offers.data?.data.length ?? ""}</span></h2>
          <div className="offers__sort" role="radiogroup" aria-label="Sort offers">
            {[["best", "Best for you"], ["price", "Lowest price"], ["rating", "Top rated seller"]].map(([k, l]) => (
              <button key={k} type="button" role="radio" aria-checked={sort === k} className={`en-chip ${sort === k ? "is-on" : ""}`} onClick={() => setSort(k)} data-testid={`offers-sort-${k}`}>{l}</button>
            ))}
          </div>
        </div>
        {sort === "best" && offers.data && <p className="offers__why" data-testid="offers-why-first"><Info size={16} /> <span><b>Why this is first:</b> {offers.data.meta.why_first}</span></p>}
        {offers.isLoading ? <div className="offers__list">{[0, 1].map((i) => <Skeleton key={i} h={92} />)}</div>
          : offers.isError ? <ErrorState message="Offers didn't load." onRetry={() => offers.refetch()} />
          : offers.data!.data.length === 0 ? <p className="state">No sellers offer this product right now.</p>
          : <ul className="offers__list" data-testid="offers-table">{offers.data!.data.map((o, n) => <OfferRow key={o.id} o={o} n={n} onBuy={() => add(o, true)} onAdd={(el) => add(o, false, el)} />)}</ul>}
        <p className="offers__note">Seller names and ratings are fictional demo data. Prices are set in EUR and converted at today's ECB/NBU rate.</p>
      </section>
    </main>
  );
}
