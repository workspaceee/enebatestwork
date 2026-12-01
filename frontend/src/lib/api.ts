import type { ApiEnvelope } from "./types";

/** Thin fetch client: same-origin cookies (Sanctum SPA), CSRF via XSRF-TOKEN cookie, viewer prefs in headers. */
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fields: Record<string, string[] | string> = {}, public extra: Record<string, any> = {}) {
    super(message);
  }
}

const BASE = "/api/v1";
let prefs = { currency: "EUR", country: "DE" };
export const setApiPrefs = (p: { currency: string; country: string }) => { prefs = p; };

const readCookie = (name: string) => decodeURIComponent(document.cookie.split("; ").find((c) => c.startsWith(name + "="))?.split("=")[1] ?? "");
let csrfReady: Promise<void> | null = null;
export const ensureCsrf = (force = false) => {
  if (force || !csrfReady || !readCookie("XSRF-TOKEN")) csrfReady = fetch("/api/sanctum/csrf-cookie", { credentials: "same-origin" }).then(() => undefined);
  return csrfReady;
};

let onUnauthenticated: (() => void) | null = null;
export const setUnauthenticatedHandler = (fn: () => void) => { onUnauthenticated = fn; };

type Opts = { method?: string; body?: unknown; headers?: Record<string, string>; signal?: AbortSignal; query?: Record<string, any> };

export async function api<T = any>(path: string, opts: Opts = {}, retry = true): Promise<ApiEnvelope<T>> {
  const method = opts.method ?? "GET";
  if (method !== "GET") await ensureCsrf();
  const qs = opts.query ? "?" + new URLSearchParams(Object.entries(opts.query).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => [k, String(v)])).toString() : "";
  let res: Response;
  try {
    res = await fetch(BASE + path + (qs === "?" ? "" : qs), {
      method, credentials: "same-origin", signal: opts.signal,
      headers: {
        Accept: "application/json", "X-Requested-With": "XMLHttpRequest", "X-Currency": prefs.currency, "X-Country": prefs.country,
        ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(method !== "GET" ? { "X-XSRF-TOKEN": readCookie("XSRF-TOKEN") } : {}),
        ...opts.headers,
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch (e: any) {
    if (e?.name === "AbortError") throw e;
    throw new ApiError(0, "NETWORK", "We can't reach the server. Check your connection and try again.");
  }
  const json = await res.json().catch(() => null);
  if (res.ok && json) return json as ApiEnvelope<T>;
  if (res.status === 419 && retry) { await ensureCsrf(true); return api<T>(path, opts, false); }
  const err = json?.error ?? {};
  if (res.status === 401 && onUnauthenticated) onUnauthenticated();
  throw new ApiError(res.status, err.code ?? `HTTP_${res.status}`, err.message ?? "Something went wrong. Try again in a moment.", err.fields ?? {}, err);
}

export const fieldError = (e: unknown, field: string): string | undefined => {
  if (!(e instanceof ApiError)) return undefined;
  const f = e.fields?.[field];
  return Array.isArray(f) ? f[0] : f;
};
