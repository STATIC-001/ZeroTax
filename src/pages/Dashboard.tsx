import { motion } from 'framer-motion';
import { XAxis, YAxis, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { usePortfolio } from '../hooks/usePortfolio';

function formatInr(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}

export default function Dashboard() {
  const { totalNetWorth, totalCryptoValueInr, totalStocksValueInr, snapshots, loading, error } = usePortfolio();

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading your portfolio…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-error">
        <p>{error}</p>
      </div>
    );
  }

  const chartData = snapshots.length > 0
    ? snapshots.map((s) => ({
        date: new Date(s.snapshot_date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
        value: s.total_inr,
        crypto: s.crypto_inr,
        stocks: s.stocks_inr,
      }))
    : [{ date: 'Today', value: totalNetWorth, crypto: totalCryptoValueInr, stocks: totalStocksValueInr }];

  const cryptoPct = totalNetWorth > 0 ? (totalCryptoValueInr / totalNetWorth) * 100 : 0;
  const stocksPct = totalNetWorth > 0 ? (totalStocksValueInr / totalNetWorth) * 100 : 0;

  return (
    <div className="dashboard">
      <motion.h1
        className="page-title"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        Net Worth
      </motion.h1>
      <motion.div
        className="net-worth-big"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        {formatInr(totalNetWorth)}
      </motion.div>

      <motion.div
        className="breakdown"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.2 }}
      >
        <div className="breakdown-card">
          <span className="breakdown-label">Crypto</span>
          <span className="breakdown-value">{formatInr(totalCryptoValueInr)}</span>
          <span className="breakdown-pct">{cryptoPct.toFixed(0)}%</span>
        </div>
        <div className="breakdown-card">
          <span className="breakdown-label">Stocks</span>
          <span className="breakdown-value">{formatInr(totalStocksValueInr)}</span>
          <span className="breakdown-pct">{stocksPct.toFixed(0)}%</span>
        </div>
      </motion.div>

      <motion.div
        className="chart-card"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.25 }}
      >
        <h2 className="chart-title">Portfolio over time</h2>
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
              <YAxis hide domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}
                labelStyle={{ color: 'var(--text-muted)' }}
                formatter={(value: number) => [formatInr(value), '']}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.date}
              />
              <Area type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={2} fill="url(#areaGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      <style>{`
        .dashboard { padding-bottom: 2rem; }
        .page-title { font-size: 1rem; font-weight: 600; color: var(--text-muted); margin: 0 0 0.25rem; }
        .net-worth-big { font-size: clamp(2rem, 8vw, 3rem); font-weight: 700; color: var(--text); margin-bottom: 1.5rem; letter-spacing: -0.02em; }
        .breakdown { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 1.5rem; }
        .breakdown-card {
          background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius);
          padding: 1rem; display: flex; flex-direction: column; gap: 0.25rem;
        }
        .breakdown-label { font-size: 0.8rem; color: var(--text-muted); }
        .breakdown-value { font-weight: 600; font-size: 1.1rem; }
        .breakdown-pct { font-size: 0.85rem; color: var(--text-muted); }
        .chart-card {
          background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius);
          padding: 1rem; overflow: hidden;
        }
        .chart-title { font-size: 0.9rem; font-weight: 600; margin: 0 0 0.75rem; }
        .chart-wrap { width: 100%; }
        .page-loading, .page-error { text-align: center; padding: 3rem; color: var(--text-muted); }
        .spinner { width: 32px; height: 32px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 1rem; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
