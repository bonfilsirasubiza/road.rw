import { useEffect, useMemo, useRef, useState } from 'react'
import api from '../api/client'
import { fetchCountries } from '../utils/geoApi'
import { MapPin, Check } from 'lucide-react'

/**
 * Searchable city combobox. The field always accepts free text — a member whose
 * city is not in the fetched list simply types it and moves on; the dropdown is
 * a convenience, never a gate.
 */
export default function CitySelect({ value, country, onChange, error }) {
  const [cities, setCities] = useState([])
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)

  useEffect(() => {
    setCities([])
    setErrorMsg(null)
    if (!country) {
      setLoading(false)
      return
    }
    setLoading(true)
    fetchCountries()
      .then((rows) => {
        const countryObj = rows.find((c) => c.name === country)
        if (!countryObj) return []
        return api.get(`/cities/by-country?countryId=${countryObj.id}`).then((r) => r.data)
      })
      .then((list) => setCities(list || []))
      .catch(() => setErrorMsg('Could not load cities — type yours instead.'))
      .finally(() => setLoading(false))
  }, [country])

  useEffect(() => {
    const onDocClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const filtered = useMemo(() => {
    const q = (value || '').trim().toLowerCase()
    if (!q) return cities.slice(0, 8)
    return cities.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 8)
  }, [cities, value])

  const exact = cities.some((c) => c.name.toLowerCase() === (value || '').trim().toLowerCase())

  return (
    <div className="relative" ref={boxRef}>
      <span className="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-10 items-center justify-center rounded-l-xl border-r border-slate-200 bg-slate-100/80 text-primary">
        <MapPin className="h-[18px] w-[18px]" strokeWidth={1.9} />
      </span>
      <input
        value={value || ''}
        onChange={(e) => { onChange(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        placeholder={country ? 'Start typing your city' : 'Select a country first'}
        role="combobox"
        aria-expanded={open}
        aria-controls="city-listbox"
        aria-autocomplete="list"
        autoComplete="off"
        className={`w-full rounded-xl border bg-white py-2.5 pl-11 pr-4 text-sm text-slate-900 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-brand-500 ${
          error ? 'border-red-400' : 'border-slate-300'
        }`}
      />

      {open && (filtered.length > 0 || loading) && (
        <ul
          id="city-listbox"
          role="listbox"
          className="absolute z-30 mt-1 max-h-52 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
        >
          {loading && <li className="px-3.5 py-2 text-xs text-slate-400">Loading cities…</li>}
          {!loading && filtered.map((c) => {
            const isSel = c.name.toLowerCase() === (value || '').trim().toLowerCase()
            return (
              <li key={c.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSel}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { onChange(c.name); setOpen(false) }}
                  className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm transition hover:bg-slate-50 ${isSel ? 'font-semibold text-primary' : 'text-slate-700'}`}
                >
                  {c.name}
                  {isSel && <Check className="h-3.5 w-3.5" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {value && cities.length > 0 && !exact && !open && (
        <p className="mt-1 text-[11px] text-slate-400">&ldquo;{value}&rdquo; will be saved as entered.</p>
      )}
      {errorMsg && <p className="mt-1.5 text-xs text-slate-400">{errorMsg}</p>}
    </div>
  )
}
