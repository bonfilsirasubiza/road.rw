import { useEffect, useState } from 'react'
import { currencyApi, formatMinorUnits, SUPPORTED_CURRENCIES, BASE_CURRENCY } from '../../api/currency'

/**
 * The checkout currency step. The member picks the currency they pay in (RWF is
 * the default) and the price shown is the one the server computed from the base
 * (RWF) amount — the client never converts anything itself. The chosen code is
 * reported up so the payment call can lock that currency and rate.
 */
export default function PayCurrencyPicker({ baseAmountMinor, value = BASE_CURRENCY, onChange }) {
  const [quote, setQuote] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    setQuote(null)
    setError(null)

    if (!value || value === BASE_CURRENCY || !baseAmountMinor) {
      setLoading(false)
      return () => { active = false }
    }

    setLoading(true)
    currencyApi.convert(baseAmountMinor, value)
      .then((res) => { if (active) setQuote(res.data) })
      .catch(() => { if (active) setError('Today’s rate is unavailable. Try again.') })
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [value, baseAmountMinor])

  return (
    <div className="space-y-2" data-testid="booking-step-currency">
      <span className="block text-xs font-semibold text-black/60">Pay in</span>
      <div role="radiogroup" aria-label="Currency to pay in" className="flex flex-wrap gap-2">
        {SUPPORTED_CURRENCIES.map((currency) => {
          const selected = value === currency.code
          return (
            <button
              key={currency.code}
              type="button"
              role="radio"
              aria-checked={selected}
              data-testid={`pay-currency-${currency.code}`}
              onClick={() => onChange?.(currency.code)}
              className={`min-h-11 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                selected
                  ? 'border-[#E11D2E] bg-[#E11D2E]/5 text-[#E11D2E]'
                  : 'border-black/10 text-black/60 hover:border-black/20'
              }`}
            >
              {currency.code}
            </button>
          )
        })}
      </div>

      {value !== BASE_CURRENCY && (
        <p className="text-sm" data-testid="pay-currency-quote" aria-live="polite">
          {loading && <span className="text-black/50">Fetching today’s rate…</span>}
          {error && <span role="alert" className="font-medium text-red-600">{error}</span>}
          {quote && (
            <span className="text-black/70">
              You pay{' '}
              <span className="font-bold text-black">{formatMinorUnits(quote.amountMinor, quote.currency)}</span>
              {' · '}rate {Number(quote.rate).toLocaleString('en-US')} RWF/{quote.currency}
            </span>
          )}
        </p>
      )}
    </div>
  )
}
