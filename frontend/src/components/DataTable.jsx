export default function DataTable({
  columns = [],
  data = [],
  keyField = 'id',
  loading = false,
  emptyMessage = 'No records found',
  onRowClick,
  compact = false,
  className = ''
}) {
  return (
    <div className={`card overflow-hidden ${className}`}>
      <div className="overflow-x-auto admin-scroll">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-line bg-ink-800">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400 whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : ''
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-slate-500">
                  Loading…
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-slate-500">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row, i) => (
                <tr
                  key={row[keyField] ?? i}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`text-slate-700 ${onRowClick ? 'cursor-pointer hover:bg-ink-600/60' : 'hover:bg-ink-600/40'} transition-colors`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`${compact ? 'px-4 py-2.5' : 'px-4 py-3.5'} whitespace-nowrap ${
                        col.align === 'right' ? 'text-right' : ''
                      }`}
                    >
                      {col.render ? col.render(row, i) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}