import { useCallback, useEffect, useState } from 'react'
import { Download, FileText, Loader2, ShieldCheck } from 'lucide-react'
import { receiptsApi, saveBlob } from '../../api/receipts'
import { formatMinorUnits } from '../../api/currency'
import { SectionCard } from '../PageShell'
import { useToast } from '../../context/ToastContext'

/**
 * Immutable receipts for the member's successful payments. Each row downloads
 * the server-rendered PDF and links to the public verification page (the QR
 * target printed on the receipt).
 */
export default function ReceiptsPanel() {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [downloading, setDownloading] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await receiptsApi.list({ page: 0, size: 20 })
      setRows(Array.isArray(data?.content) ? data.content : [])
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Could not load your receipts.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const download = async (receiptNumber) => {
    setDownloading(receiptNumber)
    try {
      const { data } = await receiptsApi.downloadPdf(receiptNumber)
      saveBlob(data, `${receiptNumber}.pdf`)
    } catch (err) {
      toast?.error?.(err?.response?.data?.message || 'Could not download that receipt.')
    } finally {
      setDownloading(null)
    }
  }

  return (
    <SectionCard>
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4 text-[#E11D2E]" />
        <h2 className="text-sm font-bold text-slate-900">Receipts</h2>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Every successful payment issues an immutable receipt with a verification code.
      </p>

      <div className="mt-4">
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-[#E11D2E]" /></div>
        ) : error ? (
          <div className="text-sm text-slate-600">
            {error}
            <button onClick={load} className="ml-2 font-semibold text-[#E11D2E] hover:underline">Try again</button>
          </div>
        ) : rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400" data-testid="receipts-empty">
            No receipts yet. They appear here after a payment succeeds.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Receipt</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Description</th>
                  <th className="px-4 py-2.5">Amount</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.receiptNumber} className="hover:bg-slate-50" data-testid="receipt-row">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#E11D2E]">{r.receiptNumber}</td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {r.issuedAt ? new Date(r.issuedAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{r.description || '—'}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-800">{formatMinorUnits(r.amountMinor, r.currency)}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-3">
                        {verifyHref(r) && (
                          <a
                            href={verifyHref(r)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#E11D2E]"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> Verify
                          </a>
                        )}
                        <button
                          onClick={() => download(r.receiptNumber)}
                          disabled={downloading === r.receiptNumber}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#E11D2E] hover:underline disabled:opacity-50"
                        >
                          {downloading === r.receiptNumber
                            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            : <Download className="h-3.5 w-3.5" />} PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </SectionCard>
  )
}

function verifyHref(receipt) {
  // The server returns an absolute verify URL built from its own base; the
  // client only ever links to it, never constructs the verification itself.
  return receipt.verifyUrl || null
}
