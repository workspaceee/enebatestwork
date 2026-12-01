import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, setApiPrefs, setUnauthenticatedHandler } from "./api";
import { cartReducer, sanitizeCart, type CartLine } from "./logic";
import type { Meta, User } from "./types";

/* ---------- meta (reference data from the server) ---------- */
export const useMeta = () => useQuery({ queryKey: ["meta"], queryFn: () => api<Meta>("/meta").then((r) => r.data), staleTime: 10 * 60_000 });

/* ---------- viewer prefs: currency + country, stored locally; country synced to the account ---------- */
type Prefs = { currency: string; country: string; setCurrency: (c: string) => void; setCountry: (c: string) => void };
const PrefsCtx = createContext<Prefs>(null as any);
const load = (k: string, d: string) => { try { return localStorage.getItem(k) || d; } catch { return d; } };

export function PrefsProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [currency, setCur] = useState(() => load("nemx.currency", "EUR"));
  const [country, setCty] = useState(() => load("nemx.country", "DE"));
  setApiPrefs({ currency, country });
  const refresh = () => qc.invalidateQueries({ predicate: (q) => !["meta", "me"].includes(q.queryKey[0] as string) });
  const setCurrency = (c: string) => { localStorage.setItem("nemx.currency", c); setApiPrefs({ currency: c, country }); setCur(c); refresh(); };
  const setCountry = (c: string) => {
    localStorage.setItem("nemx.country", c); setApiPrefs({ currency, country: c }); setCty(c); refresh();
    const me = qc.getQueryData<User | null>(["me"]);
    if (me) api("/me", { method: "PATCH", body: { preferred_region: c } }).catch(() => {});
  };
  return <PrefsCtx.Provider value={{ currency, country, setCurrency, setCountry }}>{children}</PrefsCtx.Provider>;
}
export const usePrefs = () => useContext(PrefsCtx);

/* ---------- auth (Sanctum session) ---------- */
export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => api<User | null>("/session").then((r) => r.data).catch((e) => { if (e.status === 401) return null; throw e; }),
    staleTime: 60_000, retry: false,
  });
}
export function useAuthActions() {
  const qc = useQueryClient();
  const done = (u: User) => { qc.setQueryData(["me"], u); qc.invalidateQueries({ queryKey: ["orders"] }); };
  const login = useMutation({ mutationFn: (b: { email: string; password: string; remember?: boolean }) => api<User>("/login", { method: "POST", body: b }).then((r) => r.data), onSuccess: done });
  const register = useMutation({ mutationFn: (b: { name: string; email: string; password: string }) => api<User>("/register", { method: "POST", body: b }).then((r) => r.data), onSuccess: done });
  const logout = useMutation({ mutationFn: () => api("/logout", { method: "POST" }), onSettled: () => { qc.setQueryData(["me"], null); qc.removeQueries({ queryKey: ["orders"] }); qc.removeQueries({ queryKey: ["favorites"] }); } });
  return { login, register, logout };
}
export function SessionWatcher() {
  const qc = useQueryClient();
  useEffect(() => setUnauthenticatedHandler(() => { if (qc.getQueryData(["me"])) qc.setQueryData(["me"], null); }), [qc]);
  return null;
}

/* ---------- favorites ---------- */
export function useFavoriteToggle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, on }: { id: number; on: boolean }) => (on ? api<{ favorite_ids: number[] }>("/favorites", { method: "POST", body: { product_id: id } }) : api<{ favorite_ids: number[] }>(`/favorites/${id}`, { method: "DELETE" })).then((r) => r.data.favorite_ids),
    onSuccess: (ids) => { qc.setQueryData<User | null>(["me"], (u) => (u ? { ...u, favorite_ids: ids } : u)); qc.invalidateQueries({ queryKey: ["favorites"] }); },
  });
}

/* ---------- cart (localStorage: offer ids + quantities only) ---------- */
type Cart = { lines: CartLine[]; count: number; add: (offer_id: number, quantity?: number) => void; set: (offer_id: number, q: number) => void; remove: (offer_id: number) => void; clear: () => void };
const CartCtx = createContext<Cart>(null as any);
export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, dispatch] = useReducer((s: CartLine[], a: any) => cartReducer(s, a), undefined, () => { try { return sanitizeCart(JSON.parse(localStorage.getItem("nemx.cart") || "[]")); } catch { return []; } });
  useEffect(() => { localStorage.setItem("nemx.cart", JSON.stringify(lines)); }, [lines]);
  const add = useCallback((offer_id: number, quantity = 1) => dispatch({ type: "add", offer_id, quantity }), []);
  const set = useCallback((offer_id: number, quantity: number) => dispatch({ type: "set", offer_id, quantity }), []);
  const remove = useCallback((offer_id: number) => dispatch({ type: "remove", offer_id }), []);
  const clear = useCallback(() => dispatch({ type: "clear" }), []);
  const value = useMemo(() => ({ lines, count: lines.reduce((n, l) => n + l.quantity, 0), add, set, remove, clear }), [lines, add, set, remove, clear]);
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}
export const useCart = () => useContext(CartCtx);

/* ---------- toasts ---------- */
type Toast = { id: number; text: string; tone: "info" | "success" | "error" };
const ToastCtx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast["tone"] = "info") => {
    const id = Date.now() + Math.random();
    setList((l) => [...l.slice(-2), { id, text, tone }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map((t) => <div key={t.id} className={`toast toast--${t.tone}`} data-testid="toast">{t.text}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);
