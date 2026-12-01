import type { Money } from "./types";

const LOCALE: Record<string, string> = { USD: "en-US", EUR: "en-IE", GBP: "en-GB", PLN: "pl-PL", UAH: "uk-UA" };

/** Formats integer minor units. Display only: every amount is computed by the server. */
export function formatMoney(m: Money | null | undefined): string {
  if (!m) return "—";
  return new Intl.NumberFormat(LOCALE[m.currency] ?? "en-IE", { style: "currency", currency: m.currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(m.amount_minor / 100);
}

export const formatDate = (iso: string | null | undefined, withTime = false) =>
  iso ? new Date(iso).toLocaleString("en-GB", withTime ? { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", year: "numeric" }) : "—";

export const imageSet = (src: string) => (src.endsWith("-600.webp") ? `${src.replace("-600.webp", "-300.webp")} 300w, ${src} 600w` : undefined);
