import { useEffect, useState } from 'react'
import api from '../api/client'
import { Languages as LangIcon, Check } from 'lucide-react'

export default function LanguagePicker({ value, onChange }) {
  const [languages, setLanguages] = useState([])
  const [selected, setSelected] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/languages')
      .then((res) => setLanguages(Array.isArray(res.data) ? res.data : []))
      .catch(() => setLanguages([]))
      .finally(() => setLoading(false))
  }, [])

  const chosen = Array.isArray(value) ? value : []
  const available = languages.filter((l) => !chosen.includes(l.name))

  const add = (e) => {
    const name = e.target.value
    if (!name) return
    onChange([...chosen, name])
    setSelected('')
  }

  return (
    <div>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-0 flex w-10 items-center justify-center rounded-l-xl border-r border-slate-200 bg-slate-100/80 text-primary">
          <LangIcon className="h-[18px] w-[18px]" strokeWidth={1.9} />
        </span>
        <select
          value={selected}
          onChange={add}
          disabled={loading || available.length === 0}
          className="w-full appearance-none rounded-xl border border-slate-300 bg-white py-2.5 pl-12 pr-10 text-sm text-slate-900 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-slate-50 disabled:text-slate-400"
        >
          <option value="">
            {loading ? 'Loading languages...' : available.length === 0 ? 'All languages added' : 'Add a language...'}
          </option>
          {available.map((l) => (
            <option key={l.id} value={l.name}>{l.name}</option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex w-9 items-center justify-center text-slate-400">
          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
          </svg>
        </div>
      </div>

      <div className="mt-4">
        <p className={`mb-2 text-sm font-medium ${chosen.length ? 'text-slate-700' : ''}`}>Spoken Languages</p>
        {chosen.length === 0 ? (
          <p className="text-sm text-slate-400">No languages added yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {chosen.map((lang) => (
              <span key={lang} className="rd-lang-chip inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-3 py-1.5 text-sm text-white">
                <Check className="h-3.5 w-3.5" /> {lang}
              </span>
            ))}
          </div>
        )}
        <p className="mt-2 text-xs text-slate-400">Languages are added one at a time — pick from the list above.</p>
      </div>
    </div>
  )
}