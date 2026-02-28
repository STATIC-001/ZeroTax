export interface CryptoHolding {
  id: string;
  user_id: string;
  coin_id: string;
  coin_name: string;
  amount: number;
  buy_price_usd: number;
  buy_date: string;
  created_at?: string;
  updated_at?: string;
}

export interface StockHolding {
  id: string;
  user_id: string;
  symbol: string;
  name: string;
  quantity: number;
  buy_price_inr: number;
  buy_date: string;
  current_price_inr: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface PortfolioSnapshot {
  id: string;
  user_id: string;
  snapshot_date: string;
  total_inr: number;
  crypto_inr: number;
  stocks_inr: number;
  created_at?: string;
}

export interface CoinPrice {
  usd: number;
  inr?: number;
}

export interface TaxSummary {
  cryptoTax: number;
  cryptoTds: number;
  stcgTax: number;
  ltcgTax: number;
  totalTax: number;
  amountToSetAside: number;
}
