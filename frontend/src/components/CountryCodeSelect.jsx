import { useEffect, useState } from 'react'
import api from '../api/client'

export default function CountryCodeSelect({ value, onChange, className }) {
  const [codes, setCodes] = useState([])

  useEffect(() => {
    api.get('/countries').then((res) => {
      setCodes(res.data.filter((c) => c.phoneCode))
    })
  }, [])

  return (
    <div className="relative shrink-0">
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className={className || "h-full appearance-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 pr-9 text-sm text-slate-900 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-brand-500"}
      >
        {codes.map((c) => (
          <option key={c.id} value={c.phoneCode}>
            {c.flag ? `${c.flag}  ` : ''}{c.phoneCode} · {c.name}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex w-8 items-center justify-center text-slate-400">
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
        </svg>
      </div>
    </div>
  )
}