import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../api/currency', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, currencyApi: { getRates: vi.fn(), convert: vi.fn() } }
})

import { currencyApi } from '../../api/currency'
import PayCurrencyPicker from './PayCurrencyPicker'

describe('PayCurrencyPicker', () => {
  beforeEach(() => {
    currencyApi.convert.mockReset()
  })

  it('does not price the base currency and lets it be the default', () => {
    render(<PayCurrencyPicker baseAmountMinor={130000} value="RWF" onChange={vi.fn()} />)
    expect(screen.queryByTestId('pay-currency-quote')).not.toBeInTheDocument()
    expect(currencyApi.convert).not.toHaveBeenCalled()
    expect(screen.getByTestId('pay-currency-RWF')).toHaveAttribute('aria-checked', 'true')
  })

  it('shows the amount the server priced for the chosen currency', async () => {
    currencyApi.convert.mockResolvedValue({
      data: { currency: 'USD', baseCurrency: 'RWF', amountMinor: 10000, rate: 1300 },
    })
    render(<PayCurrencyPicker baseAmountMinor={130000} value="USD" onChange={vi.fn()} />)

    await waitFor(() =>
      expect(screen.getByTestId('pay-currency-quote')).toHaveTextContent('$ 100.00'),
    )
    expect(currencyApi.convert).toHaveBeenCalledWith(130000, 'USD')
  })

  it('reports a failed rate lookup instead of guessing', async () => {
    currencyApi.convert.mockRejectedValue(new Error('boom'))
    render(<PayCurrencyPicker baseAmountMinor={130000} value="EUR" onChange={vi.fn()} />)

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
    expect(screen.getByTestId('pay-currency-quote')).not.toHaveTextContent('€')
  })

  it('reports the chosen currency up to the checkout', () => {
    const onChange = vi.fn()
    render(<PayCurrencyPicker baseAmountMinor={130000} value="RWF" onChange={onChange} />)
    fireEvent.click(screen.getByTestId('pay-currency-EUR'))
    expect(onChange).toHaveBeenCalledWith('EUR')
  })
})
