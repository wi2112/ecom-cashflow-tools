/**
 * Reporting currency metadata and presentation formatters.
 * Pure, stateless module — rounding occurs ONLY here at display boundaries.
 */

export const CURRENCIES = Object.freeze({
  USD: Object.freeze({ code: 'USD', symbol: '$', label: 'USD ($)', decimals: 2 }),
  EUR: Object.freeze({ code: 'EUR', symbol: '€', label: 'EUR (€)', decimals: 2 }),
  GBP: Object.freeze({ code: 'GBP', symbol: '£', label: 'GBP (£)', decimals: 2 }),
  CAD: Object.freeze({ code: 'CAD', symbol: 'C$', label: 'CAD (C$)', decimals: 2 }),
  AUD: Object.freeze({ code: 'AUD', symbol: 'A$', label: 'AUD (A$)', decimals: 2 }),
});

export const CURRENCY_CODES = Object.freeze(Object.keys(CURRENCIES));

export const DEFAULT_CURRENCY = 'USD';

export function normalizeCurrencyCode(code) {
  if (typeof code === 'string') {
    const upper = code.trim().toUpperCase();
    if (Object.prototype.hasOwnProperty.call(CURRENCIES, upper)) {
      return upper;
    }
  }
  return DEFAULT_CURRENCY;
}

export function getCurrencyMeta(code) {
  return CURRENCIES[normalizeCurrencyCode(code)];
}

export function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Format a numeric amount in the selected reporting currency.
 * Returns a safe placeholder ("—") if value is null/undefined/non-finite.
 */
export function formatCurrency(value, code = DEFAULT_CURRENCY, options = {}) {
  if (!isFiniteNumber(value)) return options.fallback ?? '—';
  const meta = getCurrencyMeta(code);
  const decimals = options.decimals ?? meta.decimals;
  const negative = value < -1e-12;
  const absVal = Math.abs(value) < 1e-12 ? 0 : Math.abs(value);
  const formatted = absVal.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const sign = negative ? '-' : (options.showPlus && absVal > 0 ? '+' : '');
  return `${sign}${meta.symbol}${formatted}`;
}

/**
 * Format an arbitrary supplier currency amount (e.g. CNY, EUR, VND, GBP).
 */
export function formatForeignCurrency(value, currencyCode = 'CNY', decimals = 2) {
  if (!isFiniteNumber(value)) return '—';
  const cleanCode = (typeof currencyCode === 'string' && currencyCode.trim())
    ? currencyCode.trim().toUpperCase().slice(0, 5)
    : 'FX';
  const negative = value < -1e-12;
  const absVal = Math.abs(value) < 1e-12 ? 0 : Math.abs(value);
  const formatted = absVal.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${negative ? '-' : ''}${cleanCode} ${formatted}`;
}

export function formatPercent(value, decimals = 2, options = {}) {
  if (!isFiniteNumber(value)) return options.fallback ?? '—';
  const clean = Math.abs(value) < 1e-12 ? 0 : value;
  const sign = options.showPlus && clean > 0 ? '+' : '';
  return `${sign}${clean.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

export function formatNumber(value, decimals = 2, options = {}) {
  if (!isFiniteNumber(value)) return options.fallback ?? '—';
  const clean = Math.abs(value) < 1e-12 ? 0 : value;
  const sign = options.showPlus && clean > 0 ? '+' : '';
  return `${sign}${clean.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatMultiple(value, decimals = 2, suffix = 'x') {
  if (!isFiniteNumber(value)) return '—';
  const clean = Math.abs(value) < 1e-12 ? 0 : value;
  return `${clean.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}${suffix}`;
}
