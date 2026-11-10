import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../api/receipts', () => ({
  receiptsApi: { list: vi.fn(), downloadPdf: vi.fn() },
  saveBlob: vi.fn(),
}))
vi.mock('../../context/ToastContext', () => ({ useToast: () => ({ error: vi.fn() }) }))

import { receiptsApi, saveBlob } from '../../api/receipts'
import ReceiptsPanel from './ReceiptsPanel'

describe('ReceiptsPanel', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows an empty state when there are no receipts', async () => {
    receiptsApi.list.mockResolvedValue({ data: { content: [] } })
    render(<ReceiptsPanel />)
    expect(await screen.findByTestId('receipts-empty')).toBeInTheDocument()
  })

  it('lists a receipt with its server-priced amount and verify link', async () => {
    receiptsApi.list.mockResolvedValue({
      data: {
        content: [{
          receiptNumber: 'RCP-2026-0000001',
          currency: 'RWF',
          amountMinor: 5000,
          description: 'City tour',
          verifyUrl: 'https://road.rw/receipts/verify/abc',
        }],
      },
    })
    render(<ReceiptsPanel />)

    expect(await screen.findByText('RCP-2026-0000001')).toBeInTheDocument()
    expect(screen.getByText('F 5,000')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /verify/i })).toHaveAttribute(
      'href', 'https://road.rw/receipts/verify/abc',
    )
  })

  it('downloads the authenticated PDF as a blob', async () => {
    receiptsApi.list.mockResolvedValue({
      data: { content: [{ receiptNumber: 'RCP-2026-0000002', currency: 'USD', amountMinor: 10000 }] },
    })
    receiptsApi.downloadPdf.mockResolvedValue({ data: new Blob(['%PDF-1.4']) })

    render(<ReceiptsPanel />)
    await screen.findByText('RCP-2026-0000002')
    fireEvent.click(screen.getByRole('button', { name: /pdf/i }))

    await waitFor(() => expect(saveBlob).toHaveBeenCalled())
    expect(receiptsApi.downloadPdf).toHaveBeenCalledWith('RCP-2026-0000002')
    expect(saveBlob.mock.calls[0][1]).toBe('RCP-2026-0000002.pdf')
  })
})
