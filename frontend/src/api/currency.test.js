import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../api/client', () => ({ default: { get: vi.fn() } }))

import api from '../api/client'
import { currencyApi, formatMinorUnits, SUPPORTED_CURRENCIES, BASE_CURRENCY } from './currency'

describe('currency api', () => {
  beforeEach(() => {
    api.get.mockReset()
  })

  it('defaults the base currency to RWF', () => {
    expect(BASE_CURRENCY).toBe('RWF')
  })

  it('lists RWF first so it is the default choice', () => {
    expect(SUPPORTED_CURRENCIES[0].code).toBe('RWF')
  })

  it('converts a base amount through the server, never locally', async () => {
    api.get.mockResolvedValue({
      data: { currency: 'USD', baseCurrency: 'RWF', baseAmountMinor: 130000, amountMinor: 10000, rate: 1300 },
    })
    const res = await currencyApi.convert(130000, 'USD')
    expect(api.get).toHaveBeenCalledWith('/currency/convert', {
      params: { currency: 'USD', baseAmountMinor: 130000 },
    })
    expect(res.data.amountMinor).toBe(10000)
  })

  it('fetches published rates', async () => {
    api.get.mockResolvedValue({ data: [{ currency: 'USD', rate: 1300 }] })
    const res = await currencyApi.getRates()
    expect(api.get).toHaveBeenCalledWith('/currency/rates')
    expect(res.data).toHaveLength(1)
  })

  it('formats RWF with no decimals and a symbol', () => {
    expect(formatMinorUnits(5000, 'RWF')).toBe('F 5,000')
  })

  it('formats two-decimal currencies', () => {
    expect(formatMinorUnits(10000, 'USD')).toBe('$ 100.00')
  })

  it('is defensive about missing amounts', () => {
    expect(formatMinorUnits(undefined, 'USD')).toBe('$ 0.00')
  })
})
