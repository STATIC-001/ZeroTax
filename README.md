# ZeroTax – Indian Investor Dashboard

Modern dark-theme dashboard for Indian investors: crypto portfolio tracking, Indian tax calculator (crypto + stocks), and net worth view. Google sign-in via Supabase; mobile-first UI.

## Features

- **Crypto portfolio**: Add coins (name, amount, buy price, date). Live prices from CoinGecko. P&L in INR and USD, % gain/loss, color-coded.
- **Indian tax**: Crypto 30% on profits + 1% TDS; stocks STCG 15% (<1 yr), LTCG 10% (>1 yr, above ₹1L). Real-time “amount to set aside” and breakdown.
- **Net worth**: Single screen with total in INR, crypto vs stocks breakdown, and portfolio-over-time chart.
- **Auth**: Google OAuth with Supabase; each user sees only their own data.
- **Security**: RLS on Supabase; client-side rate limit (10 req/min); input validation on forms.
- **Monetization-ready**: “Pro” badge in navbar; free plan limited to 5 assets; code structured for adding Razorpay later.

## Setup

1. **Clone and install**
   ```bash
   cd ZeroTax
   npm install
   ```

2. **Supabase**
   - Create a project at [supabase.com](https://supabase.com).
   - In SQL Editor, run the contents of `supabase/migrations/001_schema.sql`.
   - In Authentication → Providers, enable Google and add your OAuth credentials.
   - Add site URL and redirect URL (e.g. `http://localhost:5173` for dev).

3. **Environment**
   - Copy `.env.example` to `.env`.
   - Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your Supabase project settings.

4. **Run**
   ```bash
   npm run dev
   ```
   Open the URL shown (e.g. http://localhost:5173).

## Deploy (Vercel)

- Connect the repo to Vercel; build command `npm run build`, output `dist`.
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel environment variables.
- Add your production URL to Supabase Auth redirect URLs.

## Adding Razorpay (later)

- Payment logic can live in a dedicated module (e.g. `src/services/payments.ts` or `src/lib/razorpay.ts`).
- Call it when user hits “Upgrade to Pro” or when asset count exceeds free limit; gate “Add asset” on subscription status from your DB or Supabase.

## Tech stack

- React 18, TypeScript, Vite
- Supabase (Auth + Postgres + RLS)
- CoinGecko public API (no key required for basic use)
- Recharts, Framer Motion
- Vercel-ready (see `vercel.json`)
