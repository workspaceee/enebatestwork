import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { api } from "@/lib/api";
import { useMeta, usePrefs } from "@/lib/store";
import type { ProductCard as P } from "@/lib/types";
import Dropdown from "@/components/Dropdown";
import ProductCard from "@/components/ProductCard";
import { CardGridSkeleton, EmptyState, ErrorState, Flag, PlatformIcon } from "@/components/ui";

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

function Filters({ params, set, setMany, onClose }: { params: URLSearchParams; set: (k: string, v: string | null) => void; setMany: (c: Record<string, string | null>) => void; onClose?: () => void }) {
  const meta = useMeta().data;
  const [min, setMin] = useState(params.get("min_price") ?? "");
  const [max, setMax] = useState(params.get("max_price") ?? "");
  const { currency } = usePrefs();
  useEffect(() => { setMin(params.get("min_price") ?? ""); setMax(params.get("max_price") ?? ""); }, [params]);
  if (!meta) return null;
  const toggle = (k: string, v: string) => { const cur = list(params.get(k)); set(k, (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]).join(",") || null); };
  const group = (k: string, title: string, items: { code: string; label: string }[], icon?: (c: string) => React.ReactNode) => (
    <fieldset className="flt__group">
      <legend>{title}</legend>
      {items.map((i) => (
        <label key={i.code} className="en-check">
          <input type="checkbox" checked={list(params.get(k)).includes(i.code)} onChange={() => toggle(k, i.code)} data-testid={`filter-${k}-${i.code}`} />
          <span className="en-check__box" />{icon?.(i.code)}<span>{i.label}</span>
        </label>
      ))}
    </fieldset>
  );
  return (
    <div className="flt" data-testid="filters-panel">
      {onClose && <div className="flt__head"><b>Filters</b><button type="button" className="hd__icon" onClick={onClose} aria-label="Close filters" data-testid="filters-close"><X size={20} /></button></div>}
      {group("platform", "Platform", meta.platforms, (c) => <span className="flt__ico"><PlatformIcon platform={c} /></span>)}
      {group("region", "Activation region", meta.regions, (c) => <Flag code={c} />)}
      {group("category", "Type", meta.categories)}
      <fieldset className="flt__group">
        <legend>Price ({currency})</legend>
        <form className="flt__price" onSubmit={(e) => { e.preventDefault(); setMany({ min_price: min || null, max_price: max || null }); }}>
          <input className="en-input" inputMode="decimal" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value.replace(/[^\d.]/g, ""))} aria-label="Minimum price" data-testid="filter-min-price" />
          <span aria-hidden="true">–</span>
          <input className="en-input" inputMode="decimal" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value.replace(/[^\d.]/g, ""))} aria-label="Maximum price" data-testid="filter-max-price" />
          <button className="en-btn en-btn--outline" type="submit" data-testid="filter-price-apply">Apply</button>
        </form>
      </fieldset>
      {onClose && <button type="button" className="en-btn en-btn--primary en-btn--block" onClick={onClose} data-testid="filters-show-results">Show results</button>}
    </div>
  );
}

function Pagination({ page, last, onGo }: { page: number; last: number; onGo: (p: number) => void }) {
  if (last <= 1) return null;
  return (
    <nav className="pg" aria-label="Pagination" data-testid="pagination">
      <button type="button" onClick={() => onGo(page - 1)} disabled={page <= 1} aria-label="Previous page" data-testid="page-prev"><ChevronLeft size={18} /></button>
      {Array.from({ length: last }, (_, i) => i + 1).map((n) => <button type="button" key={n} className={n === page ? "is-active" : ""} aria-current={n === page ? "page" : undefined} onClick={() => onGo(n)} data-testid={`page-${n}`}>{n}</button>)}
      <button type="button" onClick={() => onGo(page + 1)} disabled={page >= last} aria-label="Next page" data-testid="page-next"><ChevronRight size={18} /></button>
    </nav>
  );
}

/** Catalog and search results share one screen; all state lives in the URL. */
function Listing({ mode }: { mode: "store" | "search" }) {
  const [params, setParams] = useSearchParams();
  const meta = useMeta().data;
  const { currency, country } = usePrefs();
  const [panel, setPanel] = useState(false);
  const q = params.get("q") ?? "";
  const query = Object.fromEntries(params.entries());
  const endpoint = mode === "search" ? "/search" : "/products";
  const res = useQuery({
    queryKey: [mode, query, currency, country],
    queryFn: ({ signal }) => api<P[]>(endpoint, { query: { ...query, per_page: 12 }, signal }),
    placeholderData: keepPreviousData,
    enabled: mode === "store" || q.trim().length >= 2,
  });
  const setMany = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) v === null || v === "" ? next.delete(k) : next.set(k, v);
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };
  const set = (k: string, v: string | null) => setMany({ [k]: v });
  const active = ["platform", "region", "category", "min_price", "max_price"].filter((k) => params.get(k));
  const clear = () => { const next = new URLSearchParams(); if (q) next.set("q", q); if (params.get("sort")) next.set("sort", params.get("sort")!); setParams(next); };
  const total = res.data?.meta.total ?? 0;
  const dym = res.data?.meta.did_you_mean as string | null;
  const sorts = (meta?.sorts ?? []).filter((s) => mode === "search" || s.code !== "best");

  return (
    <main className="en-container page listing" data-testid={`${mode}-page`}>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span className="crumbs__sep" aria-hidden="true">/</span><span aria-current="page">{mode === "search" ? "Search" : "Store"}</span></nav>
      <div className="listing__head">
        <div>
          <h1>{mode === "search" ? (q ? <>Results for “{q}”</> : "Search") : "All products"}</h1>
          {res.data && <p className="listing__count" data-testid="results-count">{total} {total === 1 ? "result" : "results"}</p>}
          {dym && <p className="listing__dym" data-testid="did-you-mean">No exact match. Showing results for <Link to={`/search?q=${encodeURIComponent(dym)}`} className="en-link">{dym}</Link></p>}
        </div>
        <div className="listing__tools">
          <button type="button" className="en-btn en-btn--outline listing__filter-btn" onClick={() => setPanel(true)} data-testid="filters-open"><SlidersHorizontal size={16} /> Filters{active.length ? ` (${active.length})` : ""}</button>
          <Dropdown label="Sort by" prefix="Sort by" align="end" value={params.get("sort") ?? (mode === "search" ? "best" : "popular")} onChange={(v) => set("sort", v)}
            options={sorts.map((s) => ({ value: s.code, label: s.label }))} testid="sort-select" />
        </div>
      </div>
      {active.length > 0 && (
        <div className="chips" data-testid="active-filters">
          {active.flatMap((k) => (k.endsWith("price") ? [[k, params.get(k)!]] : list(params.get(k)).map((v) => [k, v]))).map(([k, v]) => (
            <button key={k + v} type="button" className="en-chip" onClick={() => (k.endsWith("price") ? set(k, null) : set(k, list(params.get(k)).filter((x) => x !== v).join(",") || null))} data-testid={`chip-${k}-${v}`}>
              {k === "min_price" ? `From ${v} ${currency}` : k === "max_price" ? `Up to ${v} ${currency}` : meta?.[k === "platform" ? "platforms" : k === "region" ? "regions" : "categories"].find((x) => x.code === v)?.label ?? v} <X size={14} />
            </button>
          ))}
          <button type="button" className="en-link chips__clear" onClick={clear} data-testid="clear-filters">Clear filters</button>
        </div>
      )}
      <div className="listing__body">
        <aside className={`listing__aside ${panel ? "is-open" : ""}`} aria-label="Filters">
          <Filters params={params} set={set} setMany={setMany} onClose={panel ? () => setPanel(false) : undefined} />
        </aside>
        {panel && <div className="en-backdrop listing__backdrop" onClick={() => setPanel(false)} />}
        <section className={`listing__results ${res.isFetching && res.data ? "is-refreshing" : ""}`} aria-live="polite">
          {mode === "search" && q.trim().length < 2 ? (
            <EmptyState title="Type at least 2 characters" testid="search-too-short"><p>Use the search bar above. Typos and partial names are fine.</p></EmptyState>
          ) : res.isLoading ? <CardGridSkeleton /> : res.isError ? (
            <ErrorState message={(res.error as Error).message} onRetry={() => res.refetch()} />
          ) : total === 0 ? (
            <EmptyState title={mode === "search" ? `Nothing found for “${q}”` : "No products match these filters"} testid="results-empty">
              <p>{active.length ? "Try removing a filter." : "Check the spelling or try a shorter name, for example “elden”."}</p>
              {active.length > 0 && <button type="button" className="en-btn en-btn--outline" onClick={clear}>Clear filters</button>}
            </EmptyState>
          ) : (
            <>
              <div className="grid" data-testid="product-grid">{res.data!.data.map((p, n) => <ProductCard key={p.id} p={p} testid={`grid-card-${n}`} eager={n < 4} />)}</div>
              <Pagination page={res.data!.meta.page} last={res.data!.meta.last_page} onGo={(p) => { set("page", String(p)); window.scrollTo({ top: 0 }); }} />
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export default function Store() { return <Listing mode="store" />; }
export function SearchPage() { return <Listing mode="search" />; }
