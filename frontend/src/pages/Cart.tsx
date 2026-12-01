import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { useCart, useMe, useMeta, usePrefs } from "@/lib/store";
import type { Quote } from "@/lib/types";
import { EmptyState, ErrorState, FadeImg, PageHead, PlatformBadge, RegionLabel, Skeleton } from "@/components/ui";

export function useQuote() {
  const cart = useCart();
  const { currency, country } = usePrefs();
  return useQuery({
    queryKey: ["quote", cart.lines, currency, country],
    enabled: cart.lines.length > 0,
    queryFn: () => api<Quote>("/cart/quote", { method: "POST", body: { items: cart.lines } }).then((r) => r.data),
  });
}

export function FxNote({ q }: { q: Quote }) {
  return q.total.currency === "EUR" ? <p className="fxnote">Prices are set in EUR by sellers.</p>
    : <p className="fxnote" data-testid="fx-note">Converted from {formatMoney(q.base_total)} at today's ECB/NBU rate: 1 EUR = {q.fx.rate.toFixed(4)} {q.total.currency} ({q.fx.source}).</p>;
}

export default function Cart() {
  const cart = useCart();
  const me = useMe().data;
  const max = useMeta().data?.max_quantity ?? 5;
  const nav = useNavigate();
  const q = useQuote();
  if (!cart.lines.length) {
    return <main className="en-container page" data-testid="cart-page"><PageHead title="Your cart" crumbs={[{ to: "/", label: "Home" }, { label: "Cart" }]} /><EmptyState title="Your cart is empty" icon={<ShoppingCart size={28} />} testid="cart-empty"><p>Find a game and compare sellers first.</p><Link className="en-btn en-btn--primary" to="/store">Browse the store</Link></EmptyState></main>;
  }
  return (
    <main className="en-container page cartpg" data-testid="cart-page">
      <PageHead title="Your cart" sub={`${cart.count} ${cart.count === 1 ? "item" : "items"} · prices are re-checked by the server before you pay`} crumbs={[{ to: "/", label: "Home" }, { label: "Cart" }]} />
      <div className="cartpg__grid">
        <section className="cartpg__lines" aria-label="Items">
          {q.isLoading ? [0, 1].map((i) => <Skeleton key={i} h={110} />) : q.isError ? <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} /> : q.data!.lines.map((l, n) => (
            <article key={l.offer_id} className={`cl ${l.status !== "ok" ? "is-problem" : ""}`} data-testid={`cart-line-${n}`}>
              {l.product ? <Link to={`/p/${l.product.slug}`} className="cl__cover"><FadeImg src={l.product.image} alt="" /></Link> : <div className="cl__cover" />}
              <div className="cl__main">
                <b className="cl__title">{l.product?.title ?? "Offer no longer available"}</b>
                {l.seller && <span className="cl__seller">Sold by {l.seller.name}</span>}
                <div className="cl__facts">{l.platform && <PlatformBadge platform={l.platform} />}{l.region && <RegionLabel region={l.region} label={l.region_label ?? null} compat={l.compatibility ?? null} testid={`cart-region-${n}`} />}</div>
                {l.status !== "ok" && <p className="cl__problem" role="alert" data-testid={`cart-problem-${n}`}><AlertTriangle size={14} /> {l.status === "unavailable" ? "This offer was withdrawn. Remove it to continue." : l.status === "out_of_stock" ? "Sold out. Remove it or pick another seller." : `Only ${l.stock} left. Lower the quantity.`}</p>}
              </div>
              <div className="cl__qty" aria-label="Quantity">
                <button type="button" onClick={() => cart.set(l.offer_id, l.quantity - 1)} aria-label="Decrease quantity" data-testid={`cart-dec-${n}`}><Minus size={14} /></button>
                <span data-testid={`cart-qty-${n}`}>{l.quantity}</span>
                <button type="button" onClick={() => cart.set(l.offer_id, l.quantity + 1)} disabled={l.quantity >= max || (l.stock ?? 0) <= l.quantity} aria-label="Increase quantity" data-testid={`cart-inc-${n}`}><Plus size={14} /></button>
              </div>
              <b className="cl__total" data-testid={`cart-line-total-${n}`}>{l.line_total ? formatMoney(l.line_total) : "—"}</b>
              <button type="button" className="cl__rm" onClick={() => cart.remove(l.offer_id)} aria-label="Remove item" data-testid={`cart-remove-${n}`}><Trash2 size={16} /></button>
            </article>
          ))}
        </section>
        <aside className="summary ticket" data-testid="cart-summary">
          <h2 className="en-text-heading-panel">Order summary</h2>
          {q.data ? (
            <>
              <div className="summary__row"><span>Items</span><span>{cart.count}</span></div>
              <div className="ticket__perf" aria-hidden="true" />
              <div className="summary__row summary__total"><span>Total</span><b data-testid="cart-total">{formatMoney(q.data.total)}</b></div>
              <FxNote q={q.data} />
              <button type="button" className="en-btn en-btn--primary en-btn--lg en-btn--block" disabled={!q.data.can_checkout} onClick={() => nav(me ? "/checkout" : "/login?next=/checkout&reason=checkout")} data-testid="cart-checkout">
                {me ? "Go to checkout" : "Sign in to check out"}
              </button>
              {!q.data.can_checkout && <p className="summary__hint">Fix the highlighted items to continue.</p>}
            </>
          ) : <Skeleton h={160} />}
          <p className="summary__hint">The server re-checks every price and the stock again when you pay.</p>
        </aside>
      </div>
    </main>
  );
}
