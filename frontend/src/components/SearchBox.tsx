import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Clock, Search, TrendingUp, X } from "lucide-react";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import type { ProductCard } from "@/lib/types";
import { PlatformIcon, platformLabel } from "./ui";

const RECENT_KEY = "nemx.recent-searches";
const readRecent = (): string[] => { try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 5) : []; } catch { return []; } };
const saveRecent = (q: string) => { try { const next = [q, ...readRecent().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 5); localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* private mode */ } };

function useDebounced<T>(v: T, ms: number) {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}

function Highlight({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (!q || i < 0) return <>{text}</>;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

/** Global search combobox: 200 ms debounce, previous request aborted, ↑↓ Enter Esc, typo tolerant (server pg_trgm). */
export default function SearchBox({ autoFocus = false, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const term = useDebounced(q.trim(), 200);
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [recent, setRecent] = useState<string[]>(() => readRecent());
  const [focused, setFocused] = useState(false);
  // "/" focuses the search from anywhere (unless the user is already typing in a field).
  useEffect(() => {
    if (autoFocus) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || t.closest("input, textarea, select, [contenteditable=true]")) return;
      if (!input.current || input.current.offsetParent === null) return;
      e.preventDefault(); input.current.focus(); setOpen(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [autoFocus]);
  const popular = useQuery({
    queryKey: ["search-popular"],
    queryFn: () => api<ProductCard[]>("/products", { query: { sort: "popular", per_page: 4 } }).then((r) => r.data),
    enabled: open && q.trim().length < 2,
    staleTime: 300_000,
  });
  const res = useQuery({
    queryKey: ["suggest", term],
    queryFn: ({ signal }) => api<ProductCard[]>("/search", { query: { q: term, per_page: 6 }, signal }),
    enabled: term.length >= 2,
    staleTime: 30_000,
  });
  const typing = term.length >= 2;
  const items = typing ? res.data?.data ?? [] : popular.data ?? [];
  const total = (res.data?.meta?.total as number | undefined) ?? items.length;
  const dym = res.data?.meta?.did_you_mean as string | null | undefined;
  useEffect(() => { setActive(-1); }, [term]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const submit = (value = q) => {
    const v = value.trim();
    if (v.length < 2) return;
    setOpen(false); onDone?.(); saveRecent(v); setRecent(readRecent()); input.current?.blur();
    nav(`/search?q=${encodeURIComponent(v)}`);
  };
  const pick = (p: ProductCard) => { if (typing) { saveRecent(term); setRecent(readRecent()); } setOpen(false); setQ(""); onDone?.(); input.current?.blur(); nav(`/p/${p.slug}`); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(items.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); active >= 0 && items[active] ? pick(items[active]) : submit(); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); setActive(-1); (e.target as HTMLInputElement).blur(); }
  };
  const show = open && (typing || q.trim().length < 2) && (typing || recent.length > 0 || items.length > 0);
  return (
    <div className={`sb ${show ? "is-open" : ""}`} ref={box} data-testid="header-search">
      <form role="search" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Search className="sb__icon" size={20} aria-hidden="true" />
        <input
          ref={input} className="sb__input" type="search" placeholder="Search games, gift cards…" value={q} autoFocus={autoFocus} maxLength={80}
          onChange={(e) => { setQ(e.target.value); if (document.activeElement === e.target) setOpen(true); }} onFocus={() => { setOpen(true); setFocused(true); }} onBlur={() => setFocused(false)} onKeyDown={onKey}
          role="combobox" aria-expanded={show} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-label="Search the store" data-testid="header-search-input"
        />
        {res.isFetching && typing && <span className="sb__spin en-spinner" aria-hidden="true" />}
        {!q && !focused && !autoFocus && <kbd className="sb__kbd" aria-hidden="true" title="Press / to search">/</kbd>}
        {q && <button type="button" className="sb__clear" onClick={() => { setQ(""); setOpen(false); }} aria-label="Clear search" data-testid="header-search-clear"><X size={18} /></button>}
      </form>
      {show && (
        <div className="sb__drop" data-testid="header-search-dropdown">
          {!typing && recent.length > 0 && (
            <div className="sb__sec" data-testid="search-recent">
              <div className="sb__sec-head"><span><Clock size={14} /> Recent searches</span><button type="button" onMouseDown={(e) => { e.preventDefault(); localStorage.removeItem(RECENT_KEY); setRecent([]); }} data-testid="search-recent-clear">Clear</button></div>
              <div className="sb__chips">{recent.map((r) => <button key={r} type="button" className="sb__chip" onMouseDown={(e) => { e.preventDefault(); setQ(r); submit(r); }} data-testid="search-recent-item">{r}</button>)}</div>
            </div>
          )}
          {!typing && items.length > 0 && <div className="sb__sec-head sb__sec-head--list"><span><TrendingUp size={14} /> Popular right now</span></div>}
          {typing && res.isFetching && !items.length && <div className="sb__note"><span className="en-spinner" /> Searching…</div>}
          {typing && res.isError && <div className="sb__note">Search is unavailable right now. Press Enter to try the full search.</div>}
          {typing && !res.isFetching && res.isSuccess && !items.length && <div className="sb__note sb__note--empty" data-testid="header-search-empty"><b>No matches for “{term}”</b><span>Check the spelling or try a shorter name, for example “witcher”.</span></div>}
          {typing && dym && items.length > 0 && <div className="sb__note" data-testid="header-search-dym">Showing results for <b>{dym}</b></div>}
          <ul id={listId} role="listbox" aria-label={typing ? "Suggestions" : "Popular games"}>
            {items.map((p, n) => (
              <li key={p.id} id={`${listId}-${n}`} role="option" aria-selected={n === active} className={`sb__opt ${n === active ? "is-active" : ""}`}
                onMouseDown={(e) => { e.preventDefault(); pick(p); }} onMouseEnter={() => setActive(n)} data-testid={`search-suggestion-${n}`}>
                <img src={p.image} alt="" width={36} height={50} loading="lazy" />
                <span className="sb__opt-main">
                  <span className="sb__opt-title"><Highlight text={p.title} q={typing ? term : ""} /></span>
                  <span className="sb__opt-sub">{p.platform && <PlatformIcon platform={p.platform} size={12} />}{platformLabel(p.platform)} · {p.region_label}</span>
                </span>
                <span className="sb__opt-end">
                  {p.discount_percent ? <span className="sb__opt-off">-{p.discount_percent}%</span> : null}
                  <b className="sb__opt-price">{p.price ? formatMoney(p.price) : "Out of stock"}</b>
                </span>
              </li>
            ))}
          </ul>
          {typing && items.length > 0 && <Link className="sb__all" to={`/search?q=${encodeURIComponent(term)}`} onClick={() => { saveRecent(term); setRecent(readRecent()); setOpen(false); onDone?.(); }} data-testid="header-search-all">See all {total} {total === 1 ? "result" : "results"} for “{term}” <span aria-hidden="true">→</span></Link>}
          <div className="sb__foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> to move</span><span><kbd>Enter</kbd> to open</span><span><kbd>Esc</kbd> to close</span></div>
        </div>
      )}
    </div>
  );
}
