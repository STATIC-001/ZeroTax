import { motion } from 'framer-motion';
import { usePortfolio } from '../hooks/usePortfolio';
import { computeTaxSummary } from '../utils/tax';

function formatInr(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}

export default function Tax() {
  const { crypto, stocks, prices, usdToInr, loading, error } = usePortfolio();

  const cryptoWithPrices = crypto.map((h) => {
    const p = prices[h.coin_id];
    const usd = p?.usd ?? 0;
    const inr = p?.inr ?? usd * usdToInr;
    return {
      ...h,
      currentValueUsd: h.amount * usd,
      currentValueInr: h.amount * inr,
    };
  });

  const taxSummary = computeTaxSummary(cryptoWithPrices, stocks, usdToInr);

  if (loading) {
    return (
      <div className="tax-page">
        <p className="loading-text">Loading…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="tax-page">
        <div className="banner error">{error}</div>
      </div>
    );
  }

  return (
    <div className="tax-page">
      <h1 className="page-title">Tax Calculator</h1>
      <p className="page-subtitle">Indian tax on crypto and equity. Amount to set aside.</p>

      <motion.div
        className="set-aside-card"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <span className="set-aside-label">Amount to set aside for tax</span>
        <span className="set-aside-value">{formatInr(taxSummary.amountToSetAside)}</span>
      </motion.div>

      <motion.div
        className="tax-breakdown"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
      >
        <h2>Breakdown</h2>
        <div className="tax-row">
          <span>Crypto – 30% on profits</span>
          <span>{formatInr(taxSummary.cryptoTax)}</span>
        </div>
        <div className="tax-row">
          <span>Crypto – 1% TDS per trade</span>
          <span>{formatInr(taxSummary.cryptoTds)}</span>
        </div>
        <div className="tax-row">
          <span>Stocks – STCG (15%, &lt;1 yr)</span>
          <span>{formatInr(taxSummary.stcgTax)}</span>
        </div>
        <div className="tax-row">
          <span>Stocks – LTCG (10%, &gt;1 yr, above ₹1L)</span>
          <span>{formatInr(taxSummary.ltcgTax)}</span>
        </div>
        <div className="tax-row total">
          <span>Total tax</span>
          <span>{formatInr(taxSummary.totalTax)}</span>
        </div>
      </motion.div>

      <motion.div
        className="tax-notes"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h3>Notes</h3>
        <ul>
          <li>Crypto: Flat 30% on gains + 1% TDS on sale value.</li>
          <li>Stocks: Short-term (held &lt;1 year) taxed at 15%. Long-term gains above ₹1 lakh taxed at 10%.</li>
          <li>This is an estimate. Consult a CA for filing.</li>
        </ul>
      </motion.div>

      <style>{`
        .tax-page { padding-bottom: 2rem; }
        .page-title { margin: 0 0 0.25rem; font-size: 1.25rem; font-weight: 700; }
        .page-subtitle { color: var(--text-muted); font-size: 0.9rem; margin: 0 0 1.5rem; }
        .set-aside-card {
          background: linear-gradient(135deg, rgba(34, 197, 94, 0.15), rgba(34, 197, 94, 0.05));
          border: 1px solid rgba(34, 197, 94, 0.3);
          border-radius: var(--radius);
          padding: 1.25rem;
          margin-bottom: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }
        .set-aside-label { font-size: 0.85rem; color: var(--text-muted); }
        .set-aside-value { font-size: 1.75rem; font-weight: 700; color: var(--accent); }
        .tax-breakdown {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 1rem;
          margin-bottom: 1rem;
        }
        .tax-breakdown h2 { margin: 0 0 0.75rem; font-size: 0.95rem; font-weight: 600; }
        .tax-row { display: flex; justify-content: space-between; align-items: center; padding: 0.4rem 0; font-size: 0.9rem; border-bottom: 1px solid var(--border); }
        .tax-row:last-child { border-bottom: none; }
        .tax-row.total { font-weight: 700; margin-top: 0.5rem; padding-top: 0.75rem; border-top: 1px solid var(--border); }
        .tax-notes { color: var(--text-muted); font-size: 0.85rem; }
        .tax-notes h3 { margin: 0 0 0.5rem; font-size: 0.9rem; color: var(--text); }
        .tax-notes ul { margin: 0; padding-left: 1.25rem; }
        .tax-notes li { margin-bottom: 0.25rem; }
        .loading-text { padding: 2rem; color: var(--text-muted); }
        .banner.error { padding: 0.75rem; border-radius: var(--radius-sm); margin-bottom: 1rem; background: rgba(239,68,68,0.15); color: var(--loss); }
      `}</style>
    </div>
  );
}
