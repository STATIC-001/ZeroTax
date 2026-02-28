import {
  CRYPTO_TAX_RATE,
  CRYPTO_TDS_RATE,
  STCG_RATE,
  LTCG_RATE,
  LTCG_EXEMPT_UPTO_INR,
  ONE_YEAR_MS,
} from '../lib/constants';
import type { CryptoHolding } from '../types';
import type { StockHolding } from '../types';
import type { TaxSummary } from '../types';

export function cryptoProfitTax(profitInr: number, tradeValueInr: number): { tax: number; tds: number } {
  const tax = Math.max(0, profitInr) * CRYPTO_TAX_RATE;
  const tds = tradeValueInr * CRYPTO_TDS_RATE;
  return { tax, tds };
}

export function computeTaxSummary(
  cryptoHoldings: Array<CryptoHolding & { currentValueUsd?: number; currentValueInr?: number }>,
  stockHoldings: Array<StockHolding>,
  usdToInr: number
): TaxSummary {
  let cryptoTax = 0;
  let cryptoTds = 0;
  for (const h of cryptoHoldings) {
    const costInr = h.buy_price_usd * h.amount * usdToInr;
    const valueInr = (h.currentValueInr ?? (h.currentValueUsd ?? 0) * usdToInr) || costInr;
    const profitInr = valueInr - costInr;
    const { tax, tds } = cryptoProfitTax(profitInr, valueInr);
    cryptoTax += tax;
    cryptoTds += tds;
  }

  let totalStcg = 0;
  let totalLtcgGain = 0;
  for (const s of stockHoldings) {
    const buyValue = s.buy_price_inr * s.quantity;
    const currentValue = (s.current_price_inr ?? s.buy_price_inr) * s.quantity;
    const gain = Math.max(0, currentValue - buyValue);
    const buyTime = new Date(s.buy_date).getTime();
    const isLongTerm = Date.now() - buyTime >= ONE_YEAR_MS;
    if (isLongTerm) totalLtcgGain += gain;
    else totalStcg += gain;
  }

  const stcgTax = totalStcg * STCG_RATE;
  const taxableLtcg = Math.max(0, totalLtcgGain - LTCG_EXEMPT_UPTO_INR);
  const ltcgTax = taxableLtcg * LTCG_RATE;

  const totalTax = cryptoTax + cryptoTds + stcgTax + ltcgTax;
  return {
    cryptoTax,
    cryptoTds,
    stcgTax,
    ltcgTax,
    totalTax,
    amountToSetAside: totalTax,
  };
}
