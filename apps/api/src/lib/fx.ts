/** Static FX rates relative to 1 USD. Replace with a live FX feed in production. */
export const USD_RATES: Record<string, number> = {
  USD: 1.0,
  INR: 83.5,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.38,
  AUD: 1.53,
  SGD: 1.34,
  JPY: 154.0,
};

export const SUPPORTED_CURRENCIES = Object.keys(USD_RATES);

export function convertAmount(amount: number, fromCurrency: string, toCurrency: string): number {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();
  if (from === to) return Number(amount.toFixed(2));

  const fromRate = USD_RATES[from];
  const toRate = USD_RATES[to];
  if (!fromRate || !toRate) return Number(amount.toFixed(2));

  const inUsd = amount / fromRate;
  return Number((inUsd * toRate).toFixed(2));
}
