/** Region compatibility from the server-provided matrix (GET /meta). Used only for UI hints on cached data. */
export type RegionDef = { code: string; label: string; countries: string[] };

export function worksIn(region: string, country: string, regions: RegionDef[]): boolean {
  const r = regions.find((x) => x.code === region);
  return !!r && (r.countries.includes("*") || r.countries.includes(country));
}

/** Cart lines live in localStorage: only offer id + quantity, never prices or keys (spec §8). */
export type CartLine = { offer_id: number; quantity: number };
export type CartAction = { type: "add"; offer_id: number; quantity?: number } | { type: "set"; offer_id: number; quantity: number } | { type: "remove"; offer_id: number } | { type: "clear" };

export function cartReducer(state: CartLine[], a: CartAction, max = 5): CartLine[] {
  switch (a.type) {
    case "add": {
      const q = a.quantity ?? 1;
      const found = state.find((l) => l.offer_id === a.offer_id);
      return found ? state.map((l) => (l.offer_id === a.offer_id ? { ...l, quantity: Math.min(max, l.quantity + q) } : l)) : [...state, { offer_id: a.offer_id, quantity: Math.min(max, q) }];
    }
    case "set":
      return a.quantity <= 0 ? state.filter((l) => l.offer_id !== a.offer_id) : state.map((l) => (l.offer_id === a.offer_id ? { ...l, quantity: Math.min(max, a.quantity) } : l));
    case "remove":
      return state.filter((l) => l.offer_id !== a.offer_id);
    case "clear":
      return [];
  }
}

export function sanitizeCart(raw: unknown, max = 5): CartLine[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((l) => l && Number.isInteger(l.offer_id) && l.offer_id > 0 && Number.isInteger(l.quantity) && l.quantity > 0)
    .map((l) => ({ offer_id: l.offer_id, quantity: Math.min(max, l.quantity) }))
    .slice(0, 20);
}
