import api from './client'

/**
 * Currency helpers backed by the server.
 *
 * The server is the sole authority on rates and on converting a base (RWF)
 * amount into the currency a member chooses to pay in. The client never does
 * the arithmetic itself — it only displays what the server returns — so a stale
 * or tampered rate can never change a price.
 */
export const SUPPORTED_CURRENCIES = [
  { code: 'RWF', symbol: 'F', label: 'Rwandan Franc', decimals: 0 },
  { code: 'USD', symbol: '$', label: 'US Dollar', decimals: 2 },
  { code: 'EUR', symbol: '€', label: 'Euro', decimals: 2 },
  { code: 'GBP', symbol: '£', label: 'British Pound', decimals: 2 },
  { code: 'KES', symbol: 'KSh', label: 'Kenyan Shilling', decimals: 2 },
]

export const BASE_CURRENCY = 'RWF'

const decimalsFor = (currency) =>
  SUPPORTED_CURRENCIES.find((c) => c.code === currency)?.decimals ?? 2

const symbolFor = (currency) =>
  SUPPORTED_CURRENCIES.find((c) => c.code === currency)?.symbol || currency

/** Formats minor units using the currency's symbol (e.g. "$ 100.00", "F 5,000"). */
export function formatMinorUnits(amountMinor, currency = BASE_CURRENCY) {
  const digits = decimalsFor(currency)
  const value = (Number(amountMinor) || 0) / 10 ** digits
  const body = value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  return `${symbolFor(currency)} ${body}`
}

export const currencyApi = {
  /** All published RWF → currency rates. */
  getRates: () => api.get('/currency/rates'),
  /** The server-priced amount for a base (RWF) amount in `currency`. */
  convert: (baseAmountMinor, currency) =>
    api.get('/currency/convert', { params: { currency, baseAmountMinor } }),
}

export default currencyApi
