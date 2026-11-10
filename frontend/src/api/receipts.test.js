import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./client', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

import api from './client'
import { receiptsApi, saveBlob } from './receipts'

describe('receipts api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists my receipts with paging', async () => {
    api.get.mockResolvedValue({ data: { content: [] } })
    await receiptsApi.list({ page: 0, size: 20 })
    expect(api.get).toHaveBeenCalledWith('/receipts', { params: { page: 0, size: 20 } })
  })

  it('fetches the receipt for a payment intent', async () => {
    api.get.mockResolvedValue({ data: { receiptNumber: 'RCP-2026-0000001' } })
    const res = await receiptsApi.forIntent(9)
    expect(api.get).toHaveBeenCalledWith('/receipts/payment-intents/9')
    expect(res.data.receiptNumber).toBe('RCP-2026-0000001')
  })

  it('verifies a code publicly and downloads the pdf as a blob', async () => {
    api.get.mockResolvedValue({ data: {} })
    await receiptsApi.verify('V-2026-abcdef')
    expect(api.get).toHaveBeenCalledWith('/receipts/verify/V-2026-abcdef')

    api.get.mockResolvedValue({ data: new Blob(['%PDF']) })
    await receiptsApi.downloadPdf('RCP-2026-0000001')
    expect(api.get).toHaveBeenCalledWith('/receipts/RCP-2026-0000001/pdf', { responseType: 'blob' })
  })
})

describe('saveBlob', () => {
  it('creates an object URL, clicks a link, and revokes it', () => {
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    const createUrl = vi.fn(() => 'blob:xyz')
    const revokeUrl = vi.fn()
    URL.createObjectURL = createUrl
    URL.revokeObjectURL = revokeUrl
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    try {
      saveBlob(new Blob(['x']), 'receipt.pdf')

      expect(createUrl).toHaveBeenCalled()
      expect(click).toHaveBeenCalled()
      expect(revokeUrl).toHaveBeenCalledWith('blob:xyz')
    } finally {
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
      click.mockRestore()
    }
  })
})
