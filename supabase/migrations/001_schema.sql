-- ZeroTax: Indian Investor Dashboard – Schema & RLS
-- Run this in Supabase SQL Editor after creating your project

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Crypto holdings (user's coins)
CREATE TABLE crypto_holdings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  coin_id TEXT NOT NULL,
  coin_name TEXT NOT NULL,
  amount NUMERIC(20, 8) NOT NULL CHECK (amount > 0),
  buy_price_usd NUMERIC(20, 8) NOT NULL CHECK (buy_price_usd >= 0),
  buy_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Stock holdings (for LTCG/STCG tax)
CREATE TABLE stock_holdings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  name TEXT NOT NULL,
  quantity NUMERIC(20, 4) NOT NULL CHECK (quantity > 0),
  buy_price_inr NUMERIC(20, 2) NOT NULL CHECK (buy_price_inr >= 0),
  buy_date DATE NOT NULL,
  current_price_inr NUMERIC(20, 2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Portfolio snapshots for chart (daily rollup)
CREATE TABLE portfolio_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  total_inr NUMERIC(20, 2) NOT NULL,
  crypto_inr NUMERIC(20, 2) NOT NULL DEFAULT 0,
  stocks_inr NUMERIC(20, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, snapshot_date)
);

-- Indexes for fast lookups
CREATE INDEX idx_crypto_holdings_user ON crypto_holdings(user_id);
CREATE INDEX idx_stock_holdings_user ON stock_holdings(user_id);
CREATE INDEX idx_portfolio_snapshots_user_date ON portfolio_snapshots(user_id, snapshot_date DESC);

-- RLS: enable on all tables
ALTER TABLE crypto_holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_snapshots ENABLE ROW LEVEL SECURITY;

-- RLS policies: users see only their own rows
CREATE POLICY "Users can CRUD own crypto_holdings"
  ON crypto_holdings FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can CRUD own stock_holdings"
  ON stock_holdings FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can CRUD own portfolio_snapshots"
  ON portfolio_snapshots FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER crypto_holdings_updated
  BEFORE UPDATE ON crypto_holdings
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE TRIGGER stock_holdings_updated
  BEFORE UPDATE ON stock_holdings
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
