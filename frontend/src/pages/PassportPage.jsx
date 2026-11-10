import React, { useEffect, useState } from 'react'
import api from '../api/client'
import { Plane, Globe2, MapPin, Lock, X, CheckCircle } from 'lucide-react'
import { useAccess } from '../context/AccessContext'
import Modal from '../components/Modal'

const POPULAR_CITIES = [
  { label: 'Nairobi, Kenya', country: 'Kenya', city: 'Nairobi' },
  { label: 'Kigali, Rwanda', country: 'Rwanda', city: 'Kigali' },
  { label: 'Dar es Salaam, Tanzania', country: 'Tanzania', city: 'Dar es Salaam' },
  { label: 'Cape Town, South Africa', country: 'South Africa', city: 'Cape Town' },
  { label: 'Lagos, Nigeria', country: 'Nigeria', city: 'Lagos' },
  { label: 'Accra, Ghana', country: 'Ghana', city: 'Accra' }
]

export default function PassportPage() {
  const { can, requireFeature, closeUpgrade } = useAccess()
  const [passport, setPassport] = useState({ status: 'INACTIVE' })
  const [city, setCity] = useState('')
  const [country, setCountry] = useState('')
  const [activeCity, setActiveCity] = useState('')
  const [suggestVisible, setSuggestVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [upgradeOpen, setUpgradeOpen] = useState(false)

  useEffect(() => {
    api.get('/passport/me').then((r) => setPassport(r.data)).catch(() => {})
  }, [])

  const handleActivate = async () => {
    if (!can('passport')) {
      requireFeature('passport')
      setUpgradeOpen(true)
      return
    }
    setLoading(true)
    try {
      const res = await api.post('/passport/activate', { city, country })
      if (res?.data) {
        setPassport(res.data)
        setActiveCity(city)
        setCountry('')
        setCity('')
        setSuggestVisible(false)
      }
    } catch {
      // fall back to local toggle
      setPassport((prev) => ({ ...prev, status: 'ACTIVE' }))
    } finally {
      setLoading(false)
    }
  }

  const handleDeactivate = async () => {
    setLoading(true)
    try {
      await api.post('/passport/deactivate', {})
      setPassport((prev) => ({ ...prev, status: 'INACTIVE' }))
      setActiveCity('')
    } catch {
      setPassport((prev) => ({ ...prev, status: 'INACTIVE' }))
      setActiveCity('')
    } finally {
      setLoading(false)
    }
  }

  const pickCity = (c) => {
    setCity(c.city)
    setCountry(c.country)
    setSuggestVisible(false)
  }

  const isActive = passport.status === 'ACTIVE'

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-100 mb-2">
          <Plane className="h-3 w-3" /> Travel Mode
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Passport & Travel</h1>
        <p className="text-sm text-slate-500 mt-1 max-w-xl">
          Meet members worldwide by setting your virtual travel location.
        </p>
      </div>

      {/* Status card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-md p-6 sm:p-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Globe2 className="h-5 w-5 text-slate-600" />
            <span className={`font-semibold text-slate-900 uppercase tracking-tighter text-xs`}>
              {isActive ? 'ACTIVE' : 'INACTIVE'}
            </span>
          </div>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isActive ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'}`}>
            {isActive ? 'LIVE' : 'READY'}
          </span>
        </div>

        {/* Active state: show virtual location */}
        {isActive && activeCity && (
          <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-100 p-4 flex items-start gap-3">
            <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Virtual location active</p>
              <p className="text-xs text-emerald-700 font-medium">
                {activeCity}{country ? `, ${country}` : ''}
              </p>
            </div>
            <button
              onClick={handleDeactivate}
              disabled={loading}
              className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <X className="h-3 w-3" /> Deactivate
            </button>
          </div>
        )}

        {/* Inactive state: input + activate button */}
        {!isActive && (
          <div className="space-y-3">
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-tighter">
              Travel destination
            </label>
            <div className="relative">
              <input
                value={city}
                onChange={(e) => {
                  setCity(e.target.value)
                  setSuggestVisible(e.target.value.length > 0)
                }}
                onFocus={() => setSuggestVisible(city.length > 0)}
                placeholder="Enter city / country"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/20"
              />
              {suggestVisible && (
                <div className="absolute left-0 right-0 top-full mt-1 rounded-xl border border-slate-200 bg-white shadow-lg z-10 max-h-48 overflow-y-auto">
                  {POPULAR_CITIES.filter((c) =>
                    city ? c.label.toLowerCase().includes(city.toLowerCase()) : true
                  ).map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => pickCity(c)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span>{c.label}</span>
                    </button>
                  ))}
                  {POPULAR_CITIES.length === 0 && (
                    <div className="px-3 py-2 text-xs text-slate-400">No matches</div>
                  )}
                </div>
              )}
            </div>
            <button
              onClick={handleActivate}
              disabled={loading || !city || !can('passport')}
              className={`w-full min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed ${
                !can('passport')
                  ? 'bg-slate-100 text-slate-400 border border-slate-200'
                  : 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm shadow-rose-600/20'
              }`}
            >
              {loading ? (
                <>
                  <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                  Loading…
                </>
              ) : !can('passport') ? (
                <>
                  <Lock className="h-3.5 w-3.5 mr-1.5" />
                  Upgrade to activate
                </>
              ) : (
                <>
                  <Globe2 className="h-3.5 w-3.5 mr-1.5" />
                  Activate Travel Mode
                </>
              )}
            </button>
            {!can('passport') && (
              <p className="text-xs text-slate-500">
                Passport requires a{' '}
                <span
                  className="text-rose-600 font-medium cursor-pointer hover:underline"
                  onClick={() => setUpgradeOpen(true)}
                >
                  Plus plan or above
                </span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Upgrade modal */}
      <Modal
        open={upgradeOpen}
        onClose={setUpgradeOpen}
        title="Unlock Passport Mode"
        description="Travel mode is a Plus+ feature. Upgrade to set a virtual location and match with members worldwide."
        footer={
          <>
            <button
              type="button"
              onClick={closeUpgrade}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Not now
            </button>
            <button
              type="button"
              onClick={() => { setUpgradeOpen(false) }}
              className="rounded-lg px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 transition"
            >
              Go to plans
            </button>
          </>
        }
      />
    </div>
  )
}
