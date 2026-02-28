/**
 * CoinGecko public API – no API key required for free tier.
 * Uses rate-limited fetch (10 req/min). For production, proxy via Supabase Edge Function
 * and store VITE_COINGECKO_API_KEY in env if you use a key.
 */

import { rateLimitedFetch } from '../lib/rateLimit';

const BASE = 'https://api.coingecko.com/api/v3';

export interface SimplePriceResult {
  [coinId: string]: { usd?: number; inr?: number };
}

export async function fetchPrices(coinIds: string[]): Promise<SimplePriceResult> {
  if (coinIds.length === 0) return {};
  const ids = [...new Set(coinIds)].slice(0, 50).join(',');
  const url = `${BASE}/simple/price?ids=${encodeURIComponent(ids)}&vs_currencies=usd,inr`;
  const res = await rateLimitedFetch(url);
  if (!res.ok) throw new Error('Failed to fetch prices');
  return res.json();
}

export async function searchCoins(query: string): Promise<Array<{ id: string; name: string; symbol: string }>> {
  if (!query.trim()) return [];
  const url = `${BASE}/search?query=${encodeURIComponent(query.trim())}`;
  const res = await rateLimitedFetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  const coins = data?.coins ?? [];
  return coins.slice(0, 10).map((c: { id: string; name: string; symbol: string }) => ({
    id: c.id,
    name: c.name,
    symbol: c.symbol,
  }));
}
