import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePortfolio } from '../hooks/usePortfolio';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { validateStockInput } from '../lib/validation';
import { FREE_PLAN_MAX_ASSETS } from '../lib/constants';
import type { StockHolding } from '../types';

function formatInr(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}

export default function Stocks() {
  const { user } = useAuth();
  const { stocks, canAddAsset, setStocks, loading, error } = usePortfolio();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ symbol: '', name: '', quantity: '', buy_price_inr: '', buy_date: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const validated = validateStockInput(form);
    if (!validated.valid) {
      setFormError(validated.error ?? 'Invalid input');
      return;
    }
    if (!user) return;
    setSubmitting(true);
    const { data, error: err } = await supabase
      .from('stock_holdings')
      .insert({
        user_id: user.id,
        symbol: validated.data!.symbol,
        name: validated.data!.name,
        quantity: validated.data!.quantity,
        buy_price_inr: validated.data!.buy_price_inr,
        buy_date: validated.data!.buy_date,
      })
      .select('*')
      .single();

    setSubmitting(false);
    if (err) {
      setFormError(err.message);
      return;
    }
    setStocks((prev) => [data as StockHolding, ...prev]);
    setForm({ symbol: '', name: '', quantity: '', buy_price_inr: '', buy_date: '' });
    setShowForm(false);
  };

  const handleDelete = async (id: string) => {
    await supabase.from('stock_holdings').delete().eq('id', id);
    setStocks((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSaveCurrentPrice = async (id: string, price: number) => {
    await supabase.from('stock_holdings').update({ current_price_inr: price }).eq('id', id);
    setStocks((prev) => prev.map((s) => (s.id === id ? { ...s, current_price_inr: price } : s)));
    setEditingPriceId(null);
    setEditPrice('');
  };

  const isLongTerm = (buyDate: string) => {
    const buyTime = new Date(buyDate).getTime();
    return Date.now() - buyTime >= 365 * 24 * 60 * 60 * 1000;
  };

  return (
    <div className="stocks-page">
      <div className="page-header">
        <h1 className="page-title">Stock Holdings</h1>
        {canAddAsset ? (
          <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
            + Add stock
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
          >
            <h2>Add stock</h2>
            <form onSubmit={handleSubmit}>
              <div className="field">
                <label>Symbol (e.g. RELIANCE, TCS)</label>
                <input
                  type="text"
                  placeholder="RELIANCE"
                  value={form.symbol}
                  onChange={(e) => setForm({ ...form, symbol: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="field">
                <label>Name</label>
                <input
                  type="text"
                  placeholder="Reliance Industries"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Quantity</label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="10"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Buy price (₹)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="2500"
                  value={form.buy_price_inr}
                  onChange={(e) => setForm({ ...form, buy_price_inr: e.target.value })}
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
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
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
      ) : stocks.length === 0 ? (
        <motion.div className="empty-state" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <p>No stock holdings yet.</p>
          <p className="muted">Add equities for LTCG/STCG tax calculation.</p>
          {canAddAsset && (
            <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>Add first stock</button>
          )}
        </motion.div>
      ) : (
        <ul className="stock-list">
          <AnimatePresence>
            {stocks.map((s, i) => {
              const currentPrice = s.current_price_inr ?? s.buy_price_inr;
              const value = s.quantity * currentPrice;
              const cost = s.quantity * s.buy_price_inr;
              const gain = value - cost;
              const pct = cost > 0 ? (gain / cost) * 100 : 0;
              const isEditing = editingPriceId === s.id;

              return (
                <motion.li
                  key={s.id}
                  className="stock-card"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <div className="stock-header">
                    <span className="stock-name">{s.symbol} – {s.name}</span>
                    <button type="button" className="btn-icon" onClick={() => handleDelete(s.id)} aria-label="Remove">×</button>
                  </div>
                  <div className="stock-row">
                    <span className="label">Value</span>
                    <span>{formatInr(value)}</span>
                  </div>
                  <div className="stock-row">
                    <span className="label">Current price</span>
                    {isEditing ? (
                      <>
                        <input
                          type="number"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          placeholder={String(currentPrice)}
                          autoFocus
                        />
                        <button type="button" className="btn btn-small" onClick={() => handleSaveCurrentPrice(s.id, parseFloat(editPrice) || currentPrice)}>Save</button>
                        <button type="button" className="btn btn-ghost btn-small" onClick={() => { setEditingPriceId(null); setEditPrice(''); }}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <span>{formatInr(currentPrice)}</span>
                        <button type="button" className="btn-link" onClick={() => { setEditingPriceId(s.id); setEditPrice(String(currentPrice)); }}>Edit</button>
                      </>
                    )}
                  </div>
                  <div className="stock-row">
                    <span className="label">Gain/Loss</span>
                    <span className={gain >= 0 ? 'profit' : 'loss'}>{gain >= 0 ? '+' : ''}{formatInr(gain)} ({pct >= 0 ? '+' : ''}{pct.toFixed(1)}%)</span>
                  </div>
                  <div className="stock-row">
                    <span className="label">Tax type</span>
                    <span className={isLongTerm(s.buy_date) ? 'tax-ltcg' : 'tax-stcg'}>
                      {isLongTerm(s.buy_date) ? 'LTCG (10% above ₹1L)' : 'STCG (15%)'}
                    </span>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      <style>{`
        .stocks-page { padding-bottom: 2rem; }
        .page-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1rem; }
        .page-title { margin: 0; font-size: 1.25rem; font-weight: 700; }
        .btn { border: none; padding: 0.5rem 1rem; border-radius: var(--radius-sm); font-weight: 600; font-size: 0.9rem; }
        .btn-small { padding: 0.35rem 0.6rem; font-size: 0.8rem; }
        .btn-primary { background: var(--accent); color: #0f0f12; }
        .btn-ghost { background: transparent; color: var(--text-muted); }
        .btn-link { background: none; border: none; color: var(--accent); cursor: pointer; font-size: 0.85rem; }
        .limit-badge { font-size: 0.8rem; color: var(--text-muted); }
        .banner.error { padding: 0.75rem; border-radius: var(--radius-sm); margin-bottom: 1rem; background: rgba(239,68,68,0.15); color: var(--loss); }
        .form-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 1.25rem; margin-bottom: 1rem; }
        .form-card h2 { margin: 0 0 1rem; font-size: 1rem; }
        .field { margin-bottom: 0.75rem; }
        .field label { display: block; font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.25rem; }
        .field input { width: 100%; padding: 0.5rem 0.75rem; background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-sm); color: var(--text); }
        .form-error { color: var(--loss); font-size: 0.85rem; margin: 0.5rem 0 0; }
        .form-actions { display: flex; gap: 0.5rem; justify-content: flex-end; margin-top: 1rem; }
        .loading-text, .empty-state { text-align: center; padding: 2rem; color: var(--text-muted); }
        .empty-state .muted { font-size: 0.9rem; margin: 0.25rem 0 1rem; }
        .stock-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.75rem; }
        .stock-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 1rem; }
        .stock-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; }
        .stock-name { font-weight: 600; font-size: 0.95rem; }
        .btn-icon { background: none; border: none; color: var(--text-muted); font-size: 1.25rem; cursor: pointer; padding: 0 0.25rem; }
        .btn-icon:hover { color: var(--loss); }
        .stock-row { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; margin-bottom: 0.35rem; flex-wrap: wrap; }
        .stock-row .label { color: var(--text-muted); min-width: 100px; }
        .stock-row input[type="number"] { width: 100px; padding: 0.25rem 0.5rem; background: var(--bg-elevated); border: 1px solid var(--border); border-radius: 4px; color: var(--text); }
        .tax-ltcg { color: var(--accent); font-size: 0.85rem; }
        .tax-stcg { color: var(--pro); font-size: 0.85rem; }
      `}</style>
    </div>
  );
}
