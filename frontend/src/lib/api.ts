const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface FetchOptions extends RequestInit {
  token?: string;
}

async function apiFetch<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const { token, headers: extraHeaders, ...rest } = options;
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extraHeaders,
  };

  const res = await fetch(`${API_BASE}${path}`, { headers, ...rest });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || `API error ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

// --- Auth ---
export async function register(email: string, password: string, fullName?: string) {
  return apiFetch<{ id: number; email: string }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, full_name: fullName }),
  });
}

export async function login(email: string, password: string) {
  const formData = new URLSearchParams();
  formData.append("username", email);
  formData.append("password", password);

  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formData.toString(),
  });

  if (!res.ok) throw new Error("Invalid credentials");
  return res.json() as Promise<{ access_token: string; token_type: string }>;
}

// --- Portfolio ---
export interface Portfolio {
  id: number;
  name: string;
  user_id: number;
  created_at: string;
  updated_at: string;
}

export interface Holding {
  id: number;
  portfolio_id: number;
  symbol: string;
  shares: number;
  avg_cost: number;
  created_at: string;
  updated_at: string;
}

export interface PortfolioDetail extends Portfolio {
  holdings: Holding[];
}

export function getPortfolios(token: string) {
  return apiFetch<Portfolio[]>("/api/portfolio/", { token });
}

export function getPortfolio(token: string, id: number) {
  return apiFetch<PortfolioDetail>(`/api/portfolio/${id}`, { token });
}

export function createPortfolio(token: string, name: string) {
  return apiFetch<Portfolio>("/api/portfolio/", { method: "POST", token, body: JSON.stringify({ name }) });
}

export function deletePortfolio(token: string, id: number) {
  return apiFetch<void>(`/api/portfolio/${id}`, { method: "DELETE", token });
}

export function addHolding(token: string, portfolioId: number, data: { symbol: string; shares: number; avg_cost: number }) {
  return apiFetch<Holding>(`/api/portfolio/${portfolioId}/holdings`, { method: "POST", token, body: JSON.stringify(data) });
}

export function deleteHolding(token: string, portfolioId: number, holdingId: number) {
  return apiFetch<void>(`/api/portfolio/${portfolioId}/holdings/${holdingId}`, { method: "DELETE", token });
}

// --- Watchlist ---
export interface WatchlistItem {
  id: number;
  user_id: number;
  symbol: string;
  added_at: string;
}

export function getWatchlist(token: string) {
  return apiFetch<WatchlistItem[]>("/api/portfolio/watchlist/items", { token });
}

export function addToWatchlist(token: string, symbol: string) {
  return apiFetch<WatchlistItem>("/api/portfolio/watchlist/items", {
    method: "POST",
    token,
    body: JSON.stringify({ symbol }),
  });
}

export function removeFromWatchlist(token: string, itemId: number) {
  return apiFetch<void>(`/api/portfolio/watchlist/items/${itemId}`, { method: "DELETE", token });
}

// --- Market ---
export interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  change_percent: number;
  volume: number;
  timestamp: string | null;
}

export interface PriceBar {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export function getQuote(symbol: string) {
  return apiFetch<StockQuote>(`/api/market/quote/${symbol}`);
}

export function getAggregates(symbol: string, timespan = "day", from_date = "", to_date = "", limit = 120) {
  const params = new URLSearchParams({ timespan, from_date, to_date, limit: String(limit) });
  return apiFetch<PriceBar[]>(`/api/market/aggregates/${symbol}?${params}`);
}

export function searchTickers(q: string) {
  return apiFetch<{ symbol: string; name: string }[]>(`/api/market/search?q=${encodeURIComponent(q)}`);
}
