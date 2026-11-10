import api from './client'

/**
 * Immutable payment receipts.
 *
 * A receipt is issued server-side (never edited) for each successful payment,
 * carries a verification code and a public verify URL, and downloads as a PDF.
 * The PDF endpoint is authenticated, so it is fetched as a blob and saved from
 * an object URL rather than linked directly.
 */
export const receiptsApi = {
  list: (params) => api.get('/receipts', { params }),
  /** Fetch (or lazily issue) the receipt for a successful payment intent. */
  forIntent: (intentId) => api.get(`/receipts/payment-intents/${intentId}`),
  get: (receiptNumber) => api.get(`/receipts/${receiptNumber}`),
  verify: (code) => api.get(`/receipts/verify/${code}`),
  downloadPdf: (receiptNumber) => api.get(`/receipts/${receiptNumber}/pdf`, { responseType: 'blob' }),
}

/** Triggers a browser download for an authenticated PDF blob response. */
export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  try {
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
  } finally {
    URL.revokeObjectURL(url)
  }
}

export default receiptsApi
