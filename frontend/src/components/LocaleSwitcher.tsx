import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Info, X } from "lucide-react";
import { useMeta, usePrefs, useToast } from "@/lib/store";
import { Flag } from "./ui";

/** One header control for "where you activate" + "what you pay in": the two are independent on purpose (spec §4). */
export default function LocaleSwitcher() {
  const meta = useMeta().data;
  const { currency, country, setCurrency, setCountry } = usePrefs();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("[aria-checked=true]")?.focus());
    return () => { document.removeEventListener("pointerdown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);

  if (!meta) return <span className="loc__btn loc__btn--skeleton en-skeleton" aria-hidden="true" />;
  const cur = meta.currencies.find((c) => c.code === currency) ?? meta.currencies[0];
  const ctry = meta.countries.find((c) => c.code === country) ?? meta.countries[0];
  const areaOf = (code: string) =>
    meta.regions.filter((r) => r.code !== "GLOBAL" && r.countries.includes(code)).sort((a, b) => b.countries.length - a.countries.length)[0]?.label ?? "Other region";

  // Arrow keys move inside a radio group (roving focus), Tab leaves the group.
  const arrows = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return;
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]"));
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    const next = items[(i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length];
    next.focus();
  };

  return (
    <div className={`loc ${open ? "is-open" : ""}`} ref={root}>
      <button ref={btn} type="button" className="loc__btn" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        aria-label={`Region ${ctry.name}, currency ${cur.code}. Change`} data-testid="header-locale-button">
        <span className="loc__flag"><Flag code={ctry.code} size={24} /></span>
        <span className="loc__txt">
          <b data-testid="header-locale-country">{ctry.name}</b>
          <small data-testid="header-locale-currency"><span className="loc__sym-inline">{cur.symbol}</span>{cur.code}</small>
        </span>
        <ChevronDown size={16} className="loc__chev" aria-hidden="true" />
      </button>

      {open && (
        <>
          <div className="loc__scrim" aria-hidden="true" onClick={() => setOpen(false)} />
          <div ref={panel} className="loc__panel" role="dialog" aria-label="Region and currency" data-testid="locale-panel">
            <div className="loc__head">
              <div><b>Region & currency</b><span>Change them independently: your country decides where a key activates, the currency only changes how prices are shown.</span></div>
              <button type="button" className="loc__close" onClick={() => { setOpen(false); btn.current?.focus(); }} aria-label="Close" data-testid="locale-close"><X size={18} /></button>
            </div>

            <section className="loc__sec" aria-labelledby="loc-country">
              <h3 id="loc-country" className="loc__label">Your country</h3>
              <div className="loc__countries" role="radiogroup" aria-labelledby="loc-country" onKeyDown={arrows}>
                {meta.countries.map((c) => {
                  const on = c.code === ctry.code;
                  return (
                    <button key={c.code} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1}
                      className={`loc__country ${on ? "is-on" : ""}`} data-testid={`header-region-option-${c.code}`}
                      onClick={() => { if (!on) { setCountry(c.code); toast(`Region set to ${c.name}`); } setOpen(false); btn.current?.focus(); }}>
                      <span className="loc__flag loc__flag--lg"><Flag code={c.code} size={32} /></span>
                      <span className="loc__country-txt"><b>{c.name}</b><small>{areaOf(c.code)}</small></span>
                      {on && <span className="loc__tick" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="loc__sec" aria-labelledby="loc-currency">
              <h3 id="loc-currency" className="loc__label">Currency</h3>
              <div className="loc__currencies" role="radiogroup" aria-labelledby="loc-currency" onKeyDown={arrows}>
                {meta.currencies.map((c) => {
                  const on = c.code === cur.code;
                  return (
                    <button key={c.code} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} title={c.name}
                      className={`loc__cur ${on ? "is-on" : ""}`} data-testid={`header-currency-option-${c.code}`}
                      onClick={() => { if (!on) { setCurrency(c.code); toast(`Prices now shown in ${c.code}`); } setOpen(false); btn.current?.focus(); }}>
                      <span className="loc__sym">{c.symbol}</span>
                      <b>{c.code}</b>
                      <small>{c.name}</small>
                    </button>
                  );
                })}
              </div>
              <p className="loc__rate" data-testid="locale-rate">
                <Info size={14} aria-hidden="true" />
                {cur.code === meta.base_currency
                  ? <span>Sellers set prices in {meta.base_currency}, so you see them unchanged.</span>
                  : <span><b>1 {meta.base_currency} = {cur.fx.rate.toLocaleString("en-GB", { maximumFractionDigits: 4 })} {cur.code}</b> · {cur.fx.source}</span>}
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
