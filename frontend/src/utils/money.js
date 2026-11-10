// frontend/src/utils/money.js
//
// The ONE money formatter for the whole Individual portal (spec §0.3).
//
// Monetary values are stored as integers representing FRW (Rwandan Franc).
// Every counter, badge, price and ledger row presents through `formatMoney()`
// so the platform never shows two different renderings of the same figure.
// The client never converts between currencies itself — the server prices every
// charge in the base currency (RWF) and locks the rate onto the intent.

/** The platform's base currency. All amounts are stored as RWF integers. */
export const BASE_CURRENCY = 'RWF'

// Formatter built lazily and cached: constructing an Intl.NumberFormat is not
// free, and this is called on every price, KPI tile and ledger row.
let formatter = null

function getFormatter(locale = 'rw-RW', currency = BASE_CURRENCY) {
  if (formatter) return formatter
  try {
    formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    })
  } catch {
    // A runtime without full ICU (or without the rw-RW locale) must still
    // render a sane figure rather than crash a page over a number.
    formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    })
  }
  return formatter
}

/**
 * Format an amount as Rwandan Francs, e.g. formatMoney(15000) -> "FRW 15,000".
 *
 * @param {number|string|null|undefined} amount  Whole-franc amount (integer).
 * @param {object} [options]
 * @param {string} [options.locale]  Override the locale (default 'rw-RW').
 * @param {string} [options.currency] Override the currency (default 'RWF').
 * @returns {string} The formatted amount. Non-finite input renders as zero.
 */
export function formatMoney(amount, options = {}) {
  const value = Number(amount)
  const safe = Number.isFinite(value) ? Math.round(value) : 0
  const { locale, currency } = options
  // Only rebuild the cached formatter when a non-default locale/currency is asked
  // for; the common path reuses the shared instance.
  if ((locale && locale !== 'rw-RW') || (currency && currency !== BASE_CURRENCY)) {
    try {
      return new Intl.NumberFormat(locale || 'rw-RW', {
        style: 'currency',
        currency: currency || BASE_CURRENCY,
        maximumFractionDigits: 0,
      }).format(safe)
    } catch {
      return `${safe.toLocaleString('en-US')} ${currency || BASE_CURRENCY}`
    }
  }
  return getFormatter().format(safe)
}

/** Bare grouped digits without the currency symbol, for dense table cells. */
export function formatAmount(amount) {
  const value = Number(amount)
  const safe = Number.isFinite(value) ? Math.round(value) : 0
  return safe.toLocaleString('en-US')
}

export default formatMoney
