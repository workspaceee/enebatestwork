import { useEffect, useState, type ImgHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Globe2, RefreshCw, SearchX, XCircle } from "lucide-react";
import { PLATFORM_PATHS } from "@/lib/platformPaths";
import type { Compat } from "@/lib/types";
import us from "flag-icons/flags/4x3/us.svg";
import ca from "flag-icons/flags/4x3/ca.svg";
import gb from "flag-icons/flags/4x3/gb.svg";
import de from "flag-icons/flags/4x3/de.svg";
import pl from "flag-icons/flags/4x3/pl.svg";
import ua from "flag-icons/flags/4x3/ua.svg";
import eu from "flag-icons/flags/4x3/eu.svg";

const FLAGS: Record<string, string> = { US: us, CA: ca, GB: gb, DE: de, PL: pl, UA: ua, EUROPE: eu, UNITED_STATES: us, NORTH_AMERICA: us };
const PLATFORM_LABEL: Record<string, string> = { steam: "Steam", xbox: "Xbox", playstation: "PlayStation", nintendo: "Nintendo", gog: "GOG", ea: "EA app" };

/** NemX mark: square plate, N in white, X stroke in accent yellow (built from tokens, unrelated to Eneba's logo). */
export const Logo = ({ compact = false }: { compact?: boolean }) => (
  <span className="logo" aria-label="NemX home">
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" fill="var(--en-color-purple-900)" />
      <path d="M7 24V8h3.4l6.6 9.6V8h3.4v16h-3.4L10.4 14.4V24z" fill="var(--en-color-white)" />
      <path d="M22 8h3.6L21 16l4.6 8H22l-2.6-4.6 1.8-3.4z" fill="var(--en-accent-primary)" />
    </svg>
    {!compact && <b className="logo__word">Nem<span>X</span></b>}
  </span>
);

export const platformLabel = (p?: string | null) => (p ? PLATFORM_LABEL[p] ?? p : "");

export const PlatformIcon = ({ platform, size = 14 }: { platform: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d={(PLATFORM_PATHS as Record<string, string>)[platform] ?? ""} /></svg>
);

export const PlatformBadge = ({ platform, size = "md", testid }: { platform: string; size?: "md" | "lg"; testid?: string }) => (
  <span className={`pb pb--${size}`} style={{ ["--pb-bg" as any]: `var(--en-platform-${platform}-bg)` }} data-testid={testid}>
    <PlatformIcon platform={platform} size={size === "lg" ? 18 : 14} />
    <span>{platformLabel(platform)}</span>
  </span>
);

export const Flag = ({ code, size = 14 }: { code: string; size?: number }) =>
  FLAGS[code] ? <img className="g-flag" src={FLAGS[code]} width={size} height={size} alt="" /> : <Globe2 size={size} aria-hidden="true" className="flag-globe" />;

/** Signature element: region compatibility as icon + text, never colour only. */
export function RegionLabel({ region, label, compat, variant = "inline", testid = "region-compatibility-label" }: { region: string; label: string | null; compat: Compat | null; variant?: "inline" | "block"; testid?: string }) {
  const ok = compat?.works ?? true;
  return (
    <span className={`rl rl--${variant} ${ok ? "rl--ok" : "rl--no"}`} data-testid={testid} data-works={ok ? "yes" : "no"}>
      <Flag code={region} size={14} />
      <span className="rl__region">{label ?? region}</span>
      {compat && (
        <span className="rl__verdict">
          {ok ? <CheckCircle2 size={14} aria-hidden="true" /> : <XCircle size={14} aria-hidden="true" />}
          {ok ? (variant === "block" ? `Works in ${compat.country_name}` : "Works in your region") : `Won't activate in ${compat.country_name}`}
        </span>
      )}
    </span>
  );
}

export const SellerMonogram = ({ name, monogram, tone, size = 40 }: { name: string; monogram: string; tone: string; size?: number }) => (
  <span className={`mono mono--${tone}`} style={{ width: size, height: size }} aria-hidden="true" title={name}>{monogram}</span>
);

export function FadeImg({ className = "", alt = "", ...rest }: ImgHTMLAttributes<HTMLImageElement>) {
  const [loaded, setLoaded] = useState(false);
  return <img className={`fi ${loaded ? "is-loaded" : ""} ${className}`} alt={alt} loading="lazy" decoding="async" onLoad={() => setLoaded(true)} {...rest} />;
}

export const Skeleton = ({ h = 16, w = "100%", className = "" }: { h?: number | string; w?: number | string; className?: string }) => <span className={`en-skeleton sk ${className}`} style={{ height: h, width: w }} aria-hidden="true" />;

export const CardGridSkeleton = ({ n = 8 }: { n?: number }) => (
  <div className="grid" aria-busy="true" aria-label="Loading products" data-testid="grid-skeleton">
    {Array.from({ length: n }, (_, i) => <div key={i} className="pc pc--skeleton"><Skeleton className="pc__sk-media" h="auto" /><div className="pc__body"><Skeleton h={14} /><Skeleton h={12} w="60%" /><Skeleton h={22} w="40%" /></div></div>)}
  </div>
);

export function ErrorState({ title = "Something went wrong", message, onRetry, testid = "error-state" }: { title?: string; message?: string; onRetry?: () => void; testid?: string }) {
  return (
    <div className="state state--error" role="alert" data-testid={testid}>
      <AlertTriangle size={28} aria-hidden="true" />
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {onRetry && <button type="button" className="en-btn en-btn--outline" onClick={onRetry} data-testid={`${testid}-retry`}><RefreshCw size={16} /> Try again</button>}
    </div>
  );
}

export function EmptyState({ title, children, icon, testid = "empty-state" }: { title: string; children?: ReactNode; icon?: ReactNode; testid?: string }) {
  return (
    <div className="state" data-testid={testid}>
      <span className="state__icon" aria-hidden="true">{icon ?? <SearchX size={28} />}</span>
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export const DemoRating = ({ rating, count }: { rating: number; count: number }) => (
  <span className="rating" title="Demo rating, seeded for this showcase">
    <b>{rating.toFixed(1)}</b><span aria-hidden="true">★</span> <span className="rating__count">{count.toLocaleString("en-GB")} ratings · demo</span>
  </span>
);

/** One page-title pattern for every inner page: breadcrumb, title, one-line purpose, optional actions on the right. */
export function PageHead({ title, sub, crumbs, actions, testid = "page-head" }: { title: ReactNode; sub?: ReactNode; crumbs?: { to?: string; label: string }[]; actions?: ReactNode; testid?: string }) {
  return (
    <header className="phead" data-testid={testid}>
      {crumbs && (
        <nav className="crumbs" aria-label="Breadcrumb">
          {crumbs.map((c, i) => (
            <span key={i}>{i > 0 && <span className="crumbs__sep" aria-hidden="true">/</span>}{c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</span>
          ))}
        </nav>
      )}
      <div className="phead__row">
        <div className="phead__txt"><h1>{title}</h1>{sub && <p className="phead__sub">{sub}</p>}</div>
        {actions && <div className="phead__actions">{actions}</div>}
      </div>
    </header>
  );
}

/** Brand coin (generated NemX asset) used by the scratch card. */
export const COIN_SRC = "/brand/coin-96.webp";

/** In-app loader, same as the boot splash in index.html: three concentric half-circles. */
export const PageLoader = ({ label = "Loading…", testid = "page-loader" }: { label?: string; testid?: string }) => (
  <main className="en-container page">
    <div className="pload" role="status" aria-live="polite" aria-label={label} data-testid={testid}>
      <span className="arcs" aria-hidden="true"><i /><i /><i /></span>
    </div>
  </main>
);

/** Fades out the boot splash from index.html once the first route has rendered (fonts ready, min 450 ms on screen). */
export function BootDone() {
  useEffect(() => {
    const w = window as any;
    if (w.__booted) return;
    w.__booted = true;
    const el = document.getElementById("boot");
    if (!el) return;
    const wait = Math.max(0, 450 - (Date.now() - (w.__bootT || 0)));
    const fonts: Promise<unknown> = (document as any).fonts?.ready ?? Promise.resolve();
    Promise.race([fonts, new Promise((r) => setTimeout(r, 1200))]).then(() => setTimeout(() => {
      el.classList.add("is-done");
      setTimeout(() => el.remove(), 420);
    }, wait));
  }, []);
  return null;
}
