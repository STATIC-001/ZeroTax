import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { fetchPrices, type SimplePriceResult } from '../services/coingecko';
import type { CryptoHolding, StockHolding, PortfolioSnapshot } from '../types';
import { FREE_PLAN_MAX_ASSETS } from '../lib/constants';

const USD_TO_INR_KEY = 'zerotax_usd_inr';

export function getUsdToInr(): number {
  const stored = localStorage.getItem(USD_TO_INR_KEY);
  if (stored) {
    const n = parseFloat(stored);
    if (!Number.isNaN(n) && n > 0) return n;
  }
  return 83;
}

export function setUsdToInr(rate: number) {
  localStorage.setItem(USD_TO_INR_KEY, String(rate));
}

export function usePortfolio() {
  const { user } = useAuth();
  const [crypto, setCrypto] = useState<CryptoHolding[]>([]);
  const [stocks, setStocks] = useState<StockHolding[]>([]);
  const [prices, setPrices] = useState<SimplePriceResult>({});
  const [usdToInr, setUsdToInrState] = useState(getUsdToInr);
  const [snapshots, setSnapshots] = useState<PortfolioSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshPrices = useCallback(async () => {
    if (crypto.length === 0) return;
    try {
      const ids = crypto.map((c) => c.coin_id);
      const result = await fetchPrices(ids);
      setPrices(result);
      if (result.bitcoin?.inr && result.bitcoin?.usd) {
        const rate = result.bitcoin.inr / result.bitcoin.usd;
        setUsdToInrState(rate);
        setUsdToInr(rate);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch prices');
    }
  }, [crypto]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      const { data: cryptoData, error: cryptoErr } = await supabase
        .from('crypto_holdings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (cancelled) return;
      if (cryptoErr) {
        setError(cryptoErr.message);
        setLoading(false);
        return;
      }

      setCrypto((cryptoData as CryptoHolding[]) ?? []);

      const { data: stockData, error: stockErr } = await supabase
        .from('stock_holdings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (cancelled) return;
      if (stockErr) setError(stockErr.message);
      setStocks((stockData as StockHolding[]) ?? []);

      const { data: snapData } = await supabase
        .from('portfolio_snapshots')
        .select('*')
        .eq('user_id', user.id)
        .order('snapshot_date', { ascending: false })
        .limit(30);

      if (cancelled) return;
      setSnapshots((snapData as PortfolioSnapshot[]) ?? []);
      setLoading(false);
    })();

    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    if (crypto.length > 0) refreshPrices();
    const t = setInterval(refreshPrices, 60 * 1000);
    return () => clearInterval(t);
  }, [crypto.length, refreshPrices]);

  const totalCryptoValueInr = crypto.reduce((sum, h) => {
    const p = prices[h.coin_id];
    const usd = p?.usd ?? 0;
    const inr = p?.inr ?? usd * usdToInr;
    return sum + h.amount * inr;
  }, 0);

  const totalStocksValueInr = stocks.reduce((sum, s) => {
    const price = s.current_price_inr ?? s.buy_price_inr;
    return sum + s.quantity * price;
  }, 0);

  const totalNetWorth = totalCryptoValueInr + totalStocksValueInr;
  const canAddAsset = crypto.length + stocks.length < FREE_PLAN_MAX_ASSETS;

  const saveSnapshot = useCallback(async () => {
    if (!user) return;
    const today = new Date().toISOString().slice(0, 10);
    await supabase.from('portfolio_snapshots').upsert({
      user_id: user.id,
      snapshot_date: today,
      total_inr: totalNetWorth,
      crypto_inr: totalCryptoValueInr,
      stocks_inr: totalStocksValueInr,
    }, { onConflict: 'user_id,snapshot_date' });
  }, [user, totalNetWorth, totalCryptoValueInr, totalStocksValueInr]);

  useEffect(() => {
    if (loading || !user) return;
    saveSnapshot();
  }, [loading, user, totalNetWorth, saveSnapshot]);

  return {
    crypto,
    stocks,
    prices,
    usdToInr,
    snapshots: [...snapshots].reverse(),
    loading,
    error,
    totalCryptoValueInr,
    totalStocksValueInr,
    totalNetWorth,
    canAddAsset,
    setCrypto,
    setStocks,
    refreshPrices,
  };
}
