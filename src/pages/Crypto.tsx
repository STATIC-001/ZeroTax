import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePortfolio } from '../hooks/usePortfolio';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { searchCoins } from '../services/coingecko';
import { validateCryptoInput } from '../lib/validation';
import { FREE_PLAN_MAX_ASSETS } from '../lib/constants';
import type { CryptoHolding } from '../types';

function formatInr(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}
function formatUsd(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
}

export default function Crypto() {
  const { user } = useAuth();
  const {
    crypto,
    prices,
    usdToInr,
    loading,
    error,
    canAddAsset,
    setCrypto,
    refreshPrices,
  } = usePortfolio();

  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ id: string; name: string; symbol: string }>>([]);
  const [form, setForm] = useState({ coin_id: '', coin_name: '', amount: '', buy_price_usd: '', buy_date: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!search.trim()) {
      setSearchResults([]);
      return;
    }
    const t = setTimeout(() => {
      searchCoins(search).then(setSearchResults);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const handleSelectCoin = (id: string, name: string) => {
    setForm((f) => ({ ...f, coin_id: id, coin_name: name }));
    setSearch('');
    setSearchResults([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const validated = validateCryptoInput(form);
    if (!validated.valid) {
      setFormError(validated.error ?? 'Invalid input');
      return;
    }
    if (!user) return;
    setSubmitting(true);
    const { data, error: err } = await supabase
      .from('crypto_holdings')
      .insert({
        user_id: user.id,
        coin_id: validated.data!.coin_id,
        coin_name: validated.data!.coin_name,
        amount: validated.data!.amount,
        buy_price_usd: validated.data!.buy_price_usd,
        buy_date: validated.data!.buy_date,
      })
      .select('*')
      .single();

    setSubmitting(false);
    if (err) {
      setFormError(err.message);
      return;
    }
    setCrypto((prev) => [data as CryptoHolding, ...prev]);
    setForm({ coin_id: '', coin_name: '', amount: '', buy_price_usd: '', buy_date: '' });
    setShowForm(false);
    refreshPrices();
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    await supabase.from('crypto_holdings').delete().eq('id', id);
    setCrypto((prev) => prev.filter((c) => c.id !== id));
    setDeletingId(null);
  };

  return (
    <div className="crypto-page">
      <div className="page-header">
        <h1 className="page-title">Crypto Portfolio</h1>
        {canAddAsset ? (
          <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
            + Add coin
          </button>
        ) : (
          <span className="limit-badge">Free plan: max {FREE_PLAN_MAX_ASSETS} assets</span>
        )}
      </div>

      {error && <div className="banner error">{error}</div>}

      <AnimatePresence>
        {showForm && (
          <motion.div
            className="form-card"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
          >
            <h2>Add holding</h2>
            <form onSubmit={handleSubmit}>
              <div className="field">
                <label>Coin</label>
                <input
                  type="text"
                  placeholder="Search (e.g. bitcoin)"
                  value={search || form.coin_name}
                  onChange={(e) => (form.coin_id ? setForm({ ...form, coin_name: e.target.value }) : setSearch(e.target.value))}
                  onFocus={() => { if (form.coin_id) { setSearch(form.coin_name); setForm({ ...form, coin_id: '', coin_name: '' }); } }}
                />
                {searchResults.length > 0 && (
                  <ul className="search-results">
                    {searchResults.map((c) => (
                      <li key={c.id}>
                        <button type="button" onClick={() => handleSelectCoin(c.id, c.name)}>
                          {c.name} ({c.symbol})
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="field">
                <label>Amount</label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.5"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Buy price (USD)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="40000"
                  value={form.buy_price_usd}
                  onChange={(e) => setForm({ ...form, buy_price_usd: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Buy date</label>
                <input
                  type="date"
                  value={form.buy_date}
                  onChange={(e) => setForm({ ...form, buy_date: e.target.value })}
                />
              </div>
              {formError && <p className="form-error">{formError}</p>}
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Adding…' : 'Add'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <p className="loading-text">Loading…</p>
      ) : crypto.length === 0 ? (
        <motion.div
          className="empty-state"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <p>No crypto holdings yet.</p>
          <p className="muted">Add your first coin to track value and P&amp;L in INR and USD.</p>
          {canAddAsset && (
            <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
              Add first coin
            </button>
          )}
        </motion.div>
      ) : (
        <ul className="coin-list">
          <AnimatePresence>
            {crypto.map((h, i) => {
              const p = prices[h.coin_id];
              const usd = p?.usd ?? 0;
              const inr = p?.inr ?? usd * usdToInr;
              const currentValueUsd = h.amount * usd;
              const currentValueInr = h.amount * inr;
              const costUsd = h.amount * h.buy_price_usd;
              const costInr = costUsd * usdToInr;
              const profitInr = currentValueInr - costInr;
              const profitUsd = currentValueUsd - costUsd;
              const pct = costInr > 0 ? (profitInr / costInr) * 100 : 0;
              const isProfit = profitInr >= 0;

              return (
                <motion.li
                  key={h.id}
                  className="coin-card"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <div className="coin-header">
                    <span className="coin-name">{h.coin_name}</span>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => handleDelete(h.id)}
                      disabled={deletingId === h.id}
                      aria-label="Remove"
                    >
                      ×
                    </button>
                  </div>
                  <div className="coin-values">
                    <div className="coin-row">
                      <span className="label">Current value</span>
                      <span>{formatInr(currentValueInr)}</span>
                      <span className="muted">{formatUsd(currentValueUsd)}</span>
                    </div>
                    <div className="coin-row">
                      <span className="label">P&amp;L</span>
                      <span className={isProfit ? 'profit' : 'loss'}>
                        {formatInr(profitInr)} / {formatUsd(profitUsd)}
                      </span>
                    </div>
                    <div className="coin-row">
                      <span className="label">Gain/Loss</span>
                      <span className={isProfit ? 'profit' : 'loss'}>{pct >= 0 ? '+' : ''}{pct.toFixed(2)}%</span>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      <style>{`
        .crypto-page { padding-bottom: 2rem; }
        .page-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1rem; }
        .page-title { margin: 0; font-size: 1.25rem; font-weight: 700; }
        .btn { border: none; padding: 0.5rem 1rem; border-radius: var(--radius-sm); font-weight: 600; font-size: 0.9rem; }
        .btn-primary { background: var(--accent); color: #0f0f12; }
        .btn-primary:hover:not(:disabled) { background: var(--accent-dim); }
        .btn-ghost { background: transparent; color: var(--text-muted); }
        .btn-ghost:hover { color: var(--text); }
        .limit-badge { font-size: 0.8rem; color: var(--text-muted); }
        .banner { padding: 0.75rem; border-radius: var(--radius-sm); margin-bottom: 1rem; }
        .banner.error { background: rgba(239,68,68,0.15); color: var(--loss); }
        .form-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 1.25rem; margin-bottom: 1rem; }
        .form-card h2 { margin: 0 0 1rem; font-size: 1rem; }
        .field { margin-bottom: 0.75rem; position: relative; }
        .field label { display: block; font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.25rem; }
        .field input { width: 100%; padding: 0.5rem 0.75rem; background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-sm); color: var(--text); }
        .search-results { list-style: none; margin: 0.25rem 0 0; padding: 0; background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-sm); max-height: 160px; overflow-y: auto; }
        .search-results li { border-bottom: 1px solid var(--border); }
        .search-results li:last-child { border-bottom: none; }
        .search-results button { width: 100%; padding: 0.5rem 0.75rem; text-align: left; background: none; border: none; color: var(--text); cursor: pointer; font-size: 0.9rem; }
        .search-results button:hover { background: var(--bg-card); }
        .form-error { color: var(--loss); font-size: 0.85rem; margin: 0.5rem 0 0; }
        .form-actions { display: flex; gap: 0.5rem; justify-content: flex-end; margin-top: 1rem; }
        .loading-text, .empty-state { text-align: center; padding: 2rem; color: var(--text-muted); }
        .empty-state .muted { font-size: 0.9rem; margin: 0.25rem 0 1rem; }
        .coin-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.75rem; }
        .coin-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 1rem; }
        .coin-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; }
        .coin-name { font-weight: 600; font-size: 1rem; }
        .btn-icon { background: none; border: none; color: var(--text-muted); font-size: 1.25rem; line-height: 1; cursor: pointer; padding: 0 0.25rem; }
        .btn-icon:hover { color: var(--loss); }
        .coin-values { display: flex; flex-direction: column; gap: 0.35rem; }
        .coin-row { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; }
        .coin-row .label { color: var(--text-muted); min-width: 90px; }
        .coin-row .muted { color: var(--text-muted); font-size: 0.85rem; }
      `}</style>
    </div>
  );
}
