import type { ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Heart, Package } from "lucide-react";
import { api } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import type { Order, ProductCard as P, Reveal } from "@/lib/types";
import { NotFound } from "@/App";
import ProductCard from "@/components/ProductCard";
import { CardGridSkeleton, EmptyState, ErrorState, FadeImg, PageHead, Skeleton } from "@/components/ui";
import ScratchCard from "@/features/keys/ScratchCard";

const STATUS: Record<string, { label: string; icon: ReactNode }> = {
  paid: { label: "Paid", icon: <CheckCircle2 size={14} /> },
  pending_payment: { label: "Awaiting payment", icon: <Clock size={14} /> },
  cancelled: { label: "Cancelled", icon: <Clock size={14} /> },
};
export const StatusPill = ({ s }: { s: string }) => <span className={`pill pill--${s}`} data-testid="order-status">{STATUS[s]?.icon}{STATUS[s]?.label ?? s}</span>;

export default function Orders() {
  const q = useQuery({ queryKey: ["orders"], queryFn: () => api<Order[]>("/orders").then((r) => r.data) });
  return (
    <main className="en-container page orders" data-testid="orders-page">
      <PageHead title="My orders & keys" sub="Every key you bought, ready to reveal whenever you need it." crumbs={[{ to: "/", label: "Home" }, { label: "Orders" }]} />
      {q.isLoading ? [0, 1, 2].map((i) => <Skeleton key={i} h={88} />) : q.isError ? <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
        : !q.data!.length ? <EmptyState title="No orders yet" icon={<Package size={28} />} testid="orders-empty"><p>Your keys will live here after your first purchase.</p><Link to="/store" className="en-btn en-btn--primary">Browse the store</Link></EmptyState>
        : (
          <ul className="orders__list">
            {q.data!.map((o, n) => (
              <li key={o.id} className="orow" data-testid={`order-row-${n}`}>
                <div className="orow__covers">{o.items?.slice(0, 3).map((i) => <FadeImg key={i.id} src={i.product.image} alt="" />)}</div>
                <div className="orow__main">
                  <b>{o.items?.[0]?.product.title}{(o.items?.length ?? 0) > 1 ? ` + ${(o.items!.length - 1)} more` : ""}</b>
                  <span className="orow__sub">{o.number} · {formatDate(o.created_at, true)}</span>
                </div>
                <StatusPill s={o.status} />
                <b className="orow__total">{formatMoney(o.total)}</b>
                {o.status === "pending_payment"
                  ? <Link to={`/checkout?order=${o.id}`} className="en-btn en-btn--primary" data-testid={`order-pay-${n}`}>Complete payment</Link>
                  : <Link to={`/orders/${o.id}`} className="en-btn en-btn--outline" data-testid={`order-open-${n}`}>Open keys</Link>}
              </li>
            ))}
          </ul>
        )}
    </main>
  );
}

export function OrderDetail() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["order", id], queryFn: () => api<Order>(`/orders/${id}`).then((r) => r.data) });
  if (q.isError && (q.error as any).status === 404) return <NotFound />;
  if (q.isError) return <main className="en-container page"><ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} /></main>;
  if (!q.data) return <main className="en-container page"><Skeleton h={220} /></main>;
  const o = q.data;
  const receipt = params.get("receipt") === "1" && o.status === "paid";
  const reveal = (itemId: number) => () => api<Reveal>(`/orders/${o.id}/items/${itemId}/reveal`, { method: "POST" }).then((r) => { qc.invalidateQueries({ queryKey: ["orders"] }); return r.data; });
  return (
    <main className="en-container page odetail" data-testid="order-detail-page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span className="crumbs__sep" aria-hidden="true">/</span><Link to="/orders">Orders</Link><span className="crumbs__sep" aria-hidden="true">/</span><span aria-current="page">{o.number}</span></nav>
      <section className={`receipt ticket ${receipt ? "is-fresh" : ""}`} data-testid="order-receipt">
        <div className="receipt__holo" aria-hidden="true" />
        <div className="receipt__head">
          <div>
            <span className="en-text-overline">{receipt ? "Payment successful · demo" : "Order receipt"}</span>
            <h1 data-testid="order-number">{o.number}</h1>
          </div>
          <StatusPill s={o.status} />
        </div>
        <div className="ticket__perf" aria-hidden="true" />
        <dl className="receipt__grid">
          <div><dt>Placed</dt><dd>{formatDate(o.created_at, true)}</dd></div>
          <div><dt>Paid</dt><dd>{o.paid_at ? formatDate(o.paid_at, true) : "Not yet"}</dd></div>
          <div><dt>Total</dt><dd data-testid="order-total">{formatMoney(o.total)}</dd></div>
          <div><dt>Rate snapshot</dt><dd>{o.total.currency === "EUR" ? "EUR, no conversion" : `1 EUR = ${o.fx.rate.toFixed(4)} ${o.total.currency} (${o.fx.date})`}</dd></div>
          <div><dt>Payment</dt><dd>{o.payment ? `${o.payment.reference} · demo, no money charged` : "—"}</dd></div>
        </dl>
        {o.status === "pending_payment" && <Link to={`/checkout?order=${o.id}`} className="en-btn en-btn--primary" data-testid="order-complete-payment">Complete payment</Link>}
      </section>
      <h2 className="odetail__keys-title">{o.items!.length === 1 ? "Your key" : `Your keys (${o.items!.length})`}</h2>
      <div className="odetail__keys">
        {o.items!.map((it, n) => <ScratchCard key={it.id} item={it} orderNumber={o.number} revealKey={reveal(it.id)} testid={`scratch-${n}`} />)}
      </div>
    </main>
  );
}

export function Favorites() {
  const q = useQuery({ queryKey: ["favorites"], queryFn: () => api<P[]>("/favorites").then((r) => r.data) });
  return (
    <main className="en-container page" data-testid="favorites-page">
      <PageHead title="Wishlist" sub="Games you saved. Prices update live in your currency." crumbs={[{ to: "/", label: "Home" }, { label: "Wishlist" }]} />
      {q.isLoading ? <CardGridSkeleton n={4} /> : q.isError ? <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
        : !q.data!.length ? <EmptyState title="Nothing saved yet" icon={<Heart size={28} />} testid="favorites-empty"><p>Tap the heart on any game to keep it here.</p></EmptyState>
        : <div className="grid">{q.data!.map((p, n) => <ProductCard key={p.id} p={p} testid={`fav-card-${n}`} />)}</div>}
    </main>
  );
}
