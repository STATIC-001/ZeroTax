/**
 * Input validation to prevent injection and invalid data.
 * All form inputs should be validated before sending to Supabase.
 */

const SAFE_STRING = /^[\w\s\-\.]+$/;
const COIN_ID = /^[a-z0-9\-]+$/;
const NUMERIC = /^\d+(\.\d+)?$/;

function sanitizeString(s: string, maxLen: number): string {
  const t = String(s).trim().slice(0, maxLen);
  return t.replace(/[<>'"&]/g, '');
}

export function validateCryptoInput(input: {
  coin_id: string;
  coin_name: string;
  amount: string;
  buy_price_usd: string;
  buy_date: string;
}): { valid: boolean; error?: string; data?: { coin_id: string; coin_name: string; amount: number; buy_price_usd: number; buy_date: string } } {
  const coin_id = sanitizeString(input.coin_id, 100);
  const coin_name = sanitizeString(input.coin_name, 200);
  if (!COIN_ID.test(coin_id)) return { valid: false, error: 'Invalid coin ID (use lowercase letters, numbers, hyphens only)' };
  if (!SAFE_STRING.test(coin_name)) return { valid: false, error: 'Invalid coin name' };

  const amount = parseFloat(input.amount);
  const buy_price_usd = parseFloat(input.buy_price_usd);
  if (isNaN(amount) || amount <= 0) return { valid: false, error: 'Amount must be a positive number' };
  if (isNaN(buy_price_usd) || buy_price_usd < 0) return { valid: false, error: 'Buy price must be 0 or more' };

  const buy_date = input.buy_date.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(buy_date)) return { valid: false, error: 'Invalid date (use YYYY-MM-DD)' };
  const d = new Date(buy_date);
  if (Number.isNaN(d.getTime())) return { valid: false, error: 'Invalid date' };

  return {
    valid: true,
    data: { coin_id, coin_name, amount, buy_price_usd, buy_date },
  };
}

export function validateStockInput(input: {
  symbol: string;
  name: string;
  quantity: string;
  buy_price_inr: string;
  buy_date: string;
}): { valid: boolean; error?: string; data?: { symbol: string; name: string; quantity: number; buy_price_inr: number; buy_date: string } } {
  const symbol = sanitizeString(input.symbol, 20).toUpperCase();
  const name = sanitizeString(input.name, 200);
  if (!SAFE_STRING.test(symbol)) return { valid: false, error: 'Invalid symbol' };
  if (!SAFE_STRING.test(name)) return { valid: false, error: 'Invalid stock name' };

  const quantity = parseFloat(input.quantity);
  const buy_price_inr = parseFloat(input.buy_price_inr);
  if (isNaN(quantity) || quantity <= 0) return { valid: false, error: 'Quantity must be a positive number' };
  if (isNaN(buy_price_inr) || buy_price_inr < 0) return { valid: false, error: 'Buy price must be 0 or more' };

  const buy_date = input.buy_date.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(buy_date)) return { valid: false, error: 'Invalid date (use YYYY-MM-DD)' };
  const d = new Date(buy_date);
  if (Number.isNaN(d.getTime())) return { valid: false, error: 'Invalid date' };

  return {
    valid: true,
    data: { symbol, name, quantity, buy_price_inr, buy_date },
  };
}
