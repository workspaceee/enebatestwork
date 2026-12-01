/* API contract types (mirror of Laravel resources in marketplace/app/Http/Resources/Api/V1). */
export type Money = { amount_minor: number; currency: string };
export type Compat = { works: boolean; country: string; country_name: string };

export type ProductCard = {
  id: number; slug: string; title: string; category: string; image: string;
  platform: string | null; platforms: string[]; region: string | null; region_label: string | null;
  compatibility: Compat | null; price: Money | null; original_price: Money | null; discount_percent: number | null;
  offer_id: number | null; offers_count: number; in_stock: boolean;
};
export type ProductDetail = ProductCard & {
  description: string; developer: string | null; publisher: string | null; release_date: string | null; genres: string[]; image_credit: string;
};
export type Seller = { id: number; name: string; slug: string; monogram: string; tone: string; rating: number; ratings_count: number; rating_is_demo: boolean };
export type Offer = {
  id: number; product_id: number; seller: Seller; platform: string; region: string; region_label: string; compatibility: Compat;
  price: Money; original_price: Money | null; discount_percent: number | null; base_price: Money; stock: number; in_stock: boolean;
  activation_note: string; badges: ("best_match" | "cheapest")[];
};
export type HeroSlide = { eyebrow: string | null; headline: string; body: string | null; cta: string; background: { src: string; srcset: string }; logo: string | null; product: ProductCard };
export type Section =
  | { id: number; type: "hero"; title: string; position: number; data: HeroSlide[] }
  | { id: number; type: "best_sellers" | "deals"; title: string; position: number; data: { items: ProductCard[]; see_all: string } }
  | { id: number; type: "categories"; title: string; position: number; data: { platform: string; label: string; products_count: number; href: string }[] };

export type Meta = {
  currencies: { code: string; symbol: string; name: string; fx: { rate: number; date: string; source: string } }[];
  base_currency: string;
  countries: { code: string; name: string }[];
  default_country: string;
  regions: { code: string; label: string; countries: string[] }[];
  platforms: { code: string; label: string }[];
  categories: { code: string; label: string }[];
  sorts: { code: string; label: string }[];
  max_quantity: number;
  auth: { google: boolean };
};
export type User = { id: number; name: string; email: string; preferred_region: string | null; has_google: boolean; favorite_ids: number[]; created_at: string };

export type QuoteLine = Partial<Offer> & {
  offer_id: number; status: "ok" | "out_of_stock" | "insufficient_stock" | "unavailable"; quantity: number;
  product?: { id: number; slug: string; title: string; image: string }; line_total?: Money;
};
export type Quote = { lines: QuoteLine[]; total: Money; base_total: Money; fx: { rate: number; date: string; source: string; base: string }; problems: Record<string, string>; can_checkout: boolean };

export type OrderItem = {
  id: number; product: { title: string; slug: string; image: string }; seller: string; platform: string; region: string; region_label: string;
  unit_price: Money; key_status: "locked" | "ready" | "revealed"; revealed_at: string | null;
};
export type Order = {
  id: number; number: string; status: "pending_payment" | "paid" | "cancelled"; total: Money; base_total: Money;
  fx: { rate: number; source: string; date: string; base: string }; created_at: string; paid_at: string | null; items_count: number | null;
  payment: { status: string; reference: string; provider: string; failure_code: string | null; created_at: string } | null; items?: OrderItem[];
};
export type Reveal = { item_id: number; code: string; first_revealed_at: string; views: number; activation: { platform: string; label: string; url: string | null; steps: string[] } };

export type ApiEnvelope<T> = { data: T; meta: Record<string, any> };
