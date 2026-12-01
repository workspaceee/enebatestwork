import { Link } from "react-router-dom";
import { Heart, ShoppingCart } from "lucide-react";
import { formatMoney, imageSet } from "@/lib/format";
import { flyToCart } from "@/lib/flyToCart";
import { useCart, useFavoriteToggle, useMe, useToast } from "@/lib/store";
import type { ProductCard as P } from "@/lib/types";
import { FadeImg, PlatformIcon, RegionLabel, platformLabel } from "./ui";

export default function ProductCard({ p, testid = "product-card", eager = false }: { p: P; testid?: string; eager?: boolean }) {
  const cart = useCart();
  const toast = useToast();
  const me = useMe().data;
  const fav = useFavoriteToggle();
  const isFav = !!me?.favorite_ids?.includes(p.id);
  const keyType = p.category === "gift-card" ? "Gift card" : p.category === "subscription" ? "Subscription" : "Key";
  const add = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!p.offer_id) return;
    cart.add(p.offer_id);
    flyToCart(e.currentTarget.closest(".pc")?.querySelector(".pc__media"), p.image);
    toast(`${p.title} added to cart`, "success");
  };
  const toggleFav = () => {
    if (!me) { toast("Sign in to save games to your wishlist"); return; }
    fav.mutate({ id: p.id, on: !isFav });
  };
  return (
    <article className={`pc ${p.in_stock ? "" : "is-oos"}`} data-testid={testid}>
      <Link to={`/p/${p.slug}`} className="pc__link" aria-label={p.title} data-testid={`${testid}-link`} />
      <div className="pc__media">
        <FadeImg className="pc__img" src={p.image} srcSet={imageSet(p.image)} sizes="(max-width: 600px) 50vw, 220px" alt="" loading={eager ? "eager" : "lazy"} />
        <div className="pc__shade" />
        <div className="pc__badges">{p.discount_percent ? <span className="pc__off" data-testid={`${testid}-discount`}>-{p.discount_percent}%</span> : null}</div>
        <button type="button" className={`pc__wish ${isFav ? "is-on" : ""}`} aria-pressed={isFav} aria-label={isFav ? "Remove from wishlist" : "Add to wishlist"} onClick={toggleFav} data-testid={`${testid}-wish`}>
          <Heart size={18} />
        </button>
        {p.platform && (
          <div className="pc__platform" style={{ ["--pb-bg" as any]: `var(--en-platform-${p.platform}-bg)` }} data-testid={`${testid}-platform`}>
            <PlatformIcon platform={p.platform} size={15} /><span>{platformLabel(p.platform)}</span><span className="pc__keytype">{keyType}</span>
          </div>
        )}
      </div>
      <div className="pc__body">
        <h3 className="pc__title" title={p.title}>{p.title}</h3>
        {p.region && <RegionLabel region={p.region} label={p.region_label} compat={p.compatibility} testid={`${testid}-region`} />}
        <div className="pc__price">
          {p.in_stock ? (
            <>
              <span className="pc__from">From {p.original_price && <s>{formatMoney(p.original_price)}</s>}</span>
              <span className="pc__now" data-testid={`${testid}-price`}>{formatMoney(p.price)}</span>
            </>
          ) : (
            <span className="pc__oos" data-testid={`${testid}-oos`}>Out of stock</span>
          )}
        </div>
        <div className="pc__cta">
          <button type="button" className="en-btn en-btn--primary en-btn--block" onClick={add} disabled={!p.in_stock} data-testid={`${testid}-add`}><ShoppingCart size={16} /> Add to cart</button>
          <Link to={`/p/${p.slug}`} className="en-btn en-btn--outline en-btn--block" tabIndex={-1}>{p.offers_count > 1 ? `Compare ${p.offers_count} offers` : "View offer"}</Link>
        </div>
      </div>
    </article>
  );
}
