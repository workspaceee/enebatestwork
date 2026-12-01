import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronLeft, ChevronRight, Heart, LogIn, Package, UserPlus, X } from "lucide-react";
import { useMe, useMeta } from "@/lib/store";
import { Flag, Logo, PlatformIcon } from "./ui";

type Entry = { label: string; to?: string; icon?: ReactNode; tag?: string; sub?: { title: string; items: Entry[] } };

/** Left category drawer, Eneba-style: one list, items with › open a second level. Built from GET /meta. */
export default function CategoryDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const meta = useMeta().data;
  const me = useMe().data;
  const loc = useLocation();
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const [level, setLevel] = useState<Entry["sub"] | null>(null);

  useEffect(() => { if (open) onClose(); }, [loc.pathname, loc.search]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open) setLevel(null); }, [open]);
  useEffect(() => { if (open) requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>(".drw__list a, .drw__list button")?.focus()); }, [level, open]);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); }
      if (e.key === "Tab" && panel.current) {
        const f = Array.from(panel.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"));
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); (opener.current as HTMLElement | null)?.focus?.(); };
  }, [open, onClose]);

  const regionEntries = (base: string): Entry[] => (meta?.regions ?? []).map((r) => ({ label: r.label, to: `${base}${base.includes("?") ? "&" : "?"}region=${r.code}`, icon: <Flag code={r.code} size={18} /> }));
  const pfIcon = (code: string) => <span className="drw__pf" style={{ ["--pb-bg" as any]: `var(--en-platform-${code}-bg)` }}><PlatformIcon platform={code} size={13} /></span>;

  const main: Entry[] = !meta ? [] : [
    { label: "All products", to: "/store" },
    { label: "Games", sub: { title: "Games", items: [{ label: "All games", to: "/store?category=game" }, ...meta.platforms.map((p) => ({ label: `${p.label} games`, to: `/store?category=game&platform=${p.code}`, icon: pfIcon(p.code) }))] } },
    ...meta.categories.filter((c) => c.code !== "game").map((c) => ({ label: c.label, to: `/store?category=${c.code}` })),
    ...meta.platforms.map((p) => ({
      label: p.label, icon: pfIcon(p.code),
      sub: { title: p.label, items: [{ label: `All ${p.label} products`, to: `/store?platform=${p.code}`, icon: pfIcon(p.code) }, ...regionEntries(`/store?platform=${p.code}`)] },
    })),
    { label: "Activation region", sub: { title: "Activation region", items: regionEntries("/store") } },
    { label: "Deals", to: "/store?sort=discount", tag: "Hot" },
    { label: "New releases", to: "/store?sort=newest" },
  ];

  const here = (to?: string) => !!to && loc.pathname + loc.search === to;
  const row = (e: Entry, i: number) => e.sub ? (
    <li key={i}><button type="button" className="drw__item" onClick={() => setLevel(e.sub)} aria-haspopup="true" data-testid={`drawer-item-${i}`}>
      {e.icon && <span className="drw__ico">{e.icon}</span>}<span className="drw__lbl">{e.label}</span><ChevronRight size={20} className="drw__chev" aria-hidden="true" />
    </button></li>
  ) : (
    <li key={i}><Link to={e.to!} className={`drw__item ${here(e.to) ? "is-on" : ""}`} aria-current={here(e.to) ? "page" : undefined} data-testid={`drawer-item-${i}`}>
      {e.icon && <span className="drw__ico">{e.icon}</span>}<span className="drw__lbl">{e.label}</span>{e.tag && <span className="drw__hot">{e.tag}</span>}
    </Link></li>
  );

  return (
    <div className={`drw ${open ? "is-open" : ""}`} data-testid="category-drawer" {...(!open ? { inert: true, "aria-hidden": true } : {})}>
      <div className="drw__scrim" onClick={onClose} />
      <div ref={panel} className="drw__panel" role="dialog" aria-modal="true" aria-label="Categories">
        <div className="drw__head">
          {level ? (
            <button type="button" className="drw__back" onClick={() => setLevel(null)} data-testid="drawer-back"><ChevronLeft size={20} /> {level.title}</button>
          ) : <Logo />}
          <button type="button" className="drw__close" onClick={onClose} aria-label="Close categories" data-testid="category-drawer-close"><X size={24} /></button>
        </div>
        <nav className="drw__body" aria-label="Store categories">
          <ul className={`drw__list ${level ? "is-sub" : ""}`} key={level?.title ?? "main"}>
            {(level ? level.items : main).map(row)}
          </ul>
        </nav>
        <div className="drw__foot">
          {me ? (
            <>
              <Link to="/orders" className="drw__item drw__item--sm" data-testid="drawer-orders"><Package size={18} /> My orders & keys</Link>
              <Link to="/favorites" className="drw__item drw__item--sm" data-testid="drawer-favorites"><Heart size={18} /> Wishlist</Link>
            </>
          ) : (
            <div className="drw__auth">
              <Link to="/login" className="en-btn en-btn--outline" data-testid="drawer-login"><LogIn size={16} /> Log in</Link>
              <Link to="/register" className="en-btn en-btn--primary" data-testid="drawer-register"><UserPlus size={16} /> Register</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
