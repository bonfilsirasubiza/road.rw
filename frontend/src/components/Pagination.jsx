import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ page, size, totalElements, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(totalElements / size))
  const from = totalElements === 0 ? 0 : page * size + 1
  const to = Math.min(totalElements, (page + 1) * size)

  const pages = []
  for (let p = 0; p < totalPages; p++) {
    if (totalPages <= 7 || p === 0 || p === totalPages - 1 || (p >= page - 1 && p <= page + 1)) {
      pages.push(p)
    } else if (pages[pages.length - 1] !== '…') {
      pages.push('…')
    }
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
      <p className="text-xs text-slate-500">
        Showing <span className="text-slate-700">{from}–{to}</span> of{' '}
        <span className="text-slate-700">{totalElements}</span> users
      </p>
      <div className="flex items-center gap-1">
        <button
          disabled={page === 0}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-line p-1.5 text-slate-400 hover:bg-ink-600 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition"
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`e-${i}`} className="px-2 text-slate-600">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              className={`h-8 w-8 rounded-lg text-sm font-medium transition ${
                p === page ? 'border-b-2 border-primary text-slate-400' : 'border-b-2 border-transparent text-slate-400 hover:bg-ink-600 hover:text-slate-900'
              }`}
            >
              {p + 1}
            </button>
          )
        )}
        <button
          disabled={page >= totalPages - 1}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-line p-1.5 text-slate-400 hover:bg-ink-600 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition"
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}
