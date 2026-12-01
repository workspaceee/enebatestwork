import { useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CreditCard, FlaskConical, Lock } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { useCart, useToast } from "@/lib/store";
import type { Order, Quote } from "@/lib/types";
import { EmptyState, ErrorState, PageHead, Skeleton } from "@/components/ui";
import { FxNote, useQuote } from "./Cart";

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}-nemx`);

/**
 * Checkout = POST /checkout (server re-prices, may answer PRICE_CHANGED) then POST /demo-payments/{order}/succeed
 * with an Idempotency-Key. The Pay button locks while a request is in flight, so a double click can't pay twice.
 */
export default function Checkout() {
  const [params] = useSearchParams();
  const resumeId = params.get("order");
  const cart = useCart();
  const qc = useQueryClient();
  const nav = useNavigate();
  const toast = useToast();
  const quote = useQuote();
  const resume = useQuery({ queryKey: ["order", resumeId], enabled: !!resumeId, queryFn: () => api<Order>(`/orders/${resumeId}`).then((r) => r.data) });
  const [order, setOrder] = useState<Order | null>(null);
  const [confirmed, setConfirmed] = useState<number | null>(null);
  const [changed, setChanged] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [decline, setDecline] = useState(false);
  const attempt = useRef<string | null>(null);

  const pending = order ?? (resume.data?.status === "pending_payment" ? resume.data : null);
  const shown = pending ? pending.total : changed ? changed.total : quote.data?.total;

  const pay = async () => {
    if (busy) return;
    setBusy(true); setErr(null);
    try {
      let o = pending;
      if (!o) {
        const expected = confirmed ?? quote.data!.total.amount_minor;
        o = (await api<Order>("/checkout", { method: "POST", body: { items: cart.lines, expected_total_minor: expected } })).data;
        setOrder(o); setChanged(null);
      }
      attempt.current ??= uuid();
      const path = `/demo-payments/${o.id}/${decline ? "fail" : "succeed"}`;
      const paid = (await api<Order>(path, { method: "POST", headers: { "Idempotency-Key": attempt.current } })).data;
      cart.clear();
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["homepage"] });
      nav(`/orders/${paid.id}?receipt=1`, { replace: true });
    } catch (e) {
      attempt.current = null; // the next click is a new payment attempt
      if (e instanceof ApiError && e.code === "PRICE_CHANGED") {
        setChanged(e.extra.quote); setConfirmed(null);
        qc.setQueryData(["quote", cart.lines], e.extra.quote);
      } else if (e instanceof ApiError && e.status === 401) {
        nav("/login?next=/checkout&reason=expired");
      } else if (e instanceof ApiError && e.code === "PAYMENT_DECLINED") {
        // Simulated decline done: switch the toggle back so the next Pay press is a normal (successful) attempt.
        setDecline(false);
        setErr(`${e.message} The decline switch is now off: press Pay to complete the purchase.`);
      } else {
        setErr(e instanceof Error ? e.message : "Payment failed.");
        if (e instanceof ApiError && ["OUT_OF_STOCK", "OFFER_UNAVAILABLE"].includes(e.code)) quote.refetch();
      }
    } finally {
      setBusy(false);
    }
  };

  if (!resumeId && !cart.lines.length && !order) return <main className="en-container page"><EmptyState title="Nothing to pay for" testid="checkout-empty"><Link className="en-btn en-btn--primary" to="/store">Browse the store</Link></EmptyState></main>;
  if (resume.isError) return <main className="en-container page"><ErrorState title="Order not found" message="This order doesn't exist or belongs to another account." /></main>;
  if (resume.data && resume.data.status !== "pending_payment") return <Navigate to={`/orders/${resume.data.id}`} replace />;
  const lines = pending ? null : (changed ?? quote.data)?.lines;
  const blocked = !pending && !!quote.data && !quote.data.can_checkout;

  return (
    <main className="en-container page checkout" data-testid="checkout-page">
      <PageHead title="Checkout" sub="Review your order and pay with the demo provider." crumbs={[{ to: "/", label: "Home" }, { to: "/cart", label: "Cart" }, { label: "Checkout" }]} />
      <div className="cartpg__grid">
        <section className="en-panel checkout__pay">
          <div className="demo-banner" data-testid="demo-payment-banner"><FlaskConical size={20} /><div><b>Demo payment.</b> No real money is charged and no card details are collected. {decline ? <>Pressing Pay now simulates a <b>declined</b> payment.</> : "Pressing Pay simulates a successful payment from a test provider."}</div></div>
          <h2 className="en-text-heading-panel"><CreditCard size={18} /> Payment method</h2>
          <label className="en-check paymethod"><input type="radio" checked readOnly /><span className="en-check__radio" /> NemX Demo Pay (simulated)</label>
          <label className="en-check"><input type="checkbox" checked={decline} onChange={(e) => { setDecline(e.target.checked); setErr(null); }} data-testid="checkout-simulate-decline" /><span className="en-check__box" /> Simulate a declined payment (to see the error state)</label>
          {changed && (
            <div className="notice notice--warn" role="alert" data-testid="price-changed">
              <AlertTriangle size={18} />
              <div><b>The price changed.</b> New total: <b>{formatMoney(changed.total)}</b>. Confirm to pay the new amount.
                <button type="button" className="en-btn en-btn--outline" onClick={() => setConfirmed(changed.total.amount_minor)} disabled={confirmed === changed.total.amount_minor} data-testid="price-changed-confirm">{confirmed === changed.total.amount_minor ? "Confirmed" : "Confirm new total"}</button>
              </div>
            </div>
          )}
          {err && <div className="notice notice--error" role="alert" data-testid="checkout-error"><AlertTriangle size={18} /><div>{err}</div></div>}
          <button type="button" className="en-btn en-btn--primary en-btn--lg en-btn--block" onClick={pay} disabled={busy || blocked || !shown || (!!changed && confirmed === null)} aria-busy={busy} data-testid="checkout-pay">
            {busy ? <><span className="en-spinner" /> Processing demo payment…</> : <><Lock size={16} /> Pay {shown ? formatMoney(shown) : ""}{decline ? " (will be declined)" : ""}</>}
          </button>
          <p className="summary__hint">You'll get your key right after payment, behind a scratch card.</p>
        </section>
        <aside className="summary ticket" data-testid="checkout-summary">
          <h2 className="en-text-heading-panel">{pending ? `Order ${pending.number}` : "Order summary"}</h2>
          {pending ? <p className="summary__hint">Awaiting payment. The amount below is fixed for this order.</p>
            : !lines ? <Skeleton h={120} />
            : lines.map((l) => (
              <div key={l.offer_id} className="summary__row summary__item" data-testid="checkout-line">
                <span>{l.quantity} × {l.product?.title}<small>{l.seller?.name} · {l.region_label}{l.compatibility && !l.compatibility.works ? ` · won't activate in ${l.compatibility.country_name}` : ""}</small></span>
                <span>{l.line_total ? formatMoney(l.line_total) : "—"}</span>
              </div>
            ))}
          <div className="ticket__perf" aria-hidden="true" />
          <div className="summary__row summary__total"><span>Total</span><b data-testid="checkout-total">{shown ? formatMoney(shown) : "—"}</b></div>
          {!pending && (changed ?? quote.data) && <FxNote q={(changed ?? quote.data)!} />}
        </aside>
      </div>
    </main>
  );
}
