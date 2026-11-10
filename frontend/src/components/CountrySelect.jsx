import { useEffect, useState } from 'react'
import api from '../api/client'
import { fetchCountries } from '../utils/geoApi'
import { Earth } from 'lucide-react'

const base = (error) =>
  `w-full appearance-none rounded-xl border bg-white py-2.5 pl-3 pr-10 text-sm text-slate-900 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-brand-500 ${
    error ? 'border-red-400' : 'border-slate-300'
  }`

export default function CountrySelect({ value, onChange, onSelect, error, placeholder = 'Select a country...' }) {
  const [countries, setCountries] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)

  useEffect(() => {
    fetchCountries()
      .then((rows) => setCountries(rows))
      .catch(() => setErrorMsg('Could not load countries.'))
      .finally(() => setLoading(false))
  }, [])

  const apply = (name) => {
    onChange(name)
    if (typeof onSelect === 'function') {
      const c = countries.find((x) => x.name === name)
      if (c) onSelect(c)
    }
  }

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-y-0 left-0 flex w-9 items-center justify-center text-slate-400">
        <Earth className="h-[18px] w-[18px]" strokeWidth={1.8} />
      </div>
      <select
        value={value || ''}
        onChange={(e) => apply(e.target.value)}
        disabled={loading}
        className={`${base(error)} pl-10`}
      >
        <option value="" disabled>
          {loading ? 'Loading countries...' : errorMsg || placeholder}
        </option>
        {countries.map((c) => (
          <option key={c.id} value={c.name}>
            {c.flag ? `${c.flag}  ` : ''}{c.name}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex w-9 items-center justify-center text-slate-400">
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
        </svg>
      </div>
    </div>
  )
}