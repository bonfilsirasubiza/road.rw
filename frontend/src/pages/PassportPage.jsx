import React, { useEffect, useState } from 'react'
import { Plane, Globe2, MapPin, Lock, X, CheckCircle, Compass } from 'lucide-react'
import api from '../api/client'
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
    <div className="px-cine-page">
      <div className="px-cine-split">
        <section className="px-cine-section px-cine-card px-cine-card--pad" data-px-reveal>
          <div className="px-cine-head">
            <span className="inline-flex items-center gap-2">
              <Globe2 className="h-5 w-5 text-slate-600" aria-hidden="true" />
              <span className={`text-xs font-semibold uppercase tracking-tighter text-slate-900`}>
                {isActive ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </span>
            <span className={`px-cine-badge ${isActive ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : ''}`}>
              {isActive ? 'LIVE' : 'READY'}
            </span>
          </div>
          <p className="px-cine-copy">
            Set a virtual location so members passing through the same city can find you.
          </p>

          {isActive && activeCity && (
            <div className="px-cine-list-item mt-4 border-emerald-200 bg-emerald-50/80">
              <CheckCircle className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Virtual location active</p>
                <p className="text-xs font-medium text-emerald-700">
                  {activeCity}{country ? `, ${country}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={handleDeactivate}
                disabled={loading}
                className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="h-3 w-3" aria-hidden="true" /> Deactivate
              </button>
            </div>
          )}

          {!isActive && (
            <div className="px-cine-form mt-5">
              <div className="space-y-3">
                <label className="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-tighter text-slate-500">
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
                    aria-label="Travel destination"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:border-[#D61C38] focus:outline-none focus:ring-2 focus:ring-[#D61C38]/20"
                  />
                  {suggestVisible && (
                    <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                      <div className="px-cine-list p-1">
                        {POPULAR_CITIES.filter((c) =>
                          city ? c.label.toLowerCase().includes(city.toLowerCase()) : true
                        ).map((c) => (
                          <button
                            key={c.label}
                            type="button"
                            onClick={() => pickCity(c)}
                            className="px-cine-list-item w-full text-left"
                          >
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                            <span>{c.label}</span>
                          </button>
                        ))}
                        {POPULAR_CITIES.length === 0 && (
                          <div className="px-3 py-2 text-xs text-slate-400">No matches</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col justify-end gap-3">
                <button
                  type="button"
                  onClick={handleActivate}
                  disabled={loading || !city || !can('passport')}
                  className={`min-h-[44px] rounded-full px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    !can('passport')
                      ? 'border border-slate-200 bg-slate-100 text-slate-400'
                      : 'bg-gradient-to-r from-[#E0123F] to-[#B8002F] text-white shadow-sm shadow-rose-600/20 hover:from-[#D61C38] hover:to-[#9E0027]'
                  }`}
                >
                  {loading ? (
                    <>
                      <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Loading…
                    </>
                  ) : !can('passport') ? (
                    <>
                      <Lock className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      Upgrade to activate
                    </>
                  ) : (
                    <>
                      <Globe2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      Activate Travel Mode
                    </>
                  )}
                </button>
                {!can('passport') && (
                  <p className="text-xs text-slate-500">
                    Passport requires a{' '}
                    <span
                      className="cursor-pointer font-medium text-[#D61C38] hover:underline"
                      onClick={() => setUpgradeOpen(true)}
                    >
                      Plus plan or above
                    </span>
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        <aside className="px-cine-section px-cine-card px-cine-card--pad" data-px-reveal>
          <div className="px-cine-media mb-5 rounded-[22px]" aria-hidden="true">
            <img src="/assets/images/1500534314209-a25ddb2bd429.jpg" alt="" loading="lazy" />
            <span className="px-cine-floating-mark pointer-events-none" style={{ bottom: 14, left: 14 }}>
              <Plane className="h-5 w-5" />
            </span>
          </div>
          <div className="px-cine-head">
            <h2 className="px-cine-title text-xl">Popular destinations</h2>
            <Compass className="h-5 w-5 text-[#D61C38]" aria-hidden="true" />
          </div>
          <p className="px-cine-copy">A few places members travel to most.</p>
          <div className="px-cine-list mt-5">
            {POPULAR_CITIES.map((c) => (
              <div key={c.label} className="px-cine-list-item">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D61C38]" aria-hidden="true" />
                <span className="text-sm font-medium text-slate-700">{c.label}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>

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
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Not now
            </button>
            <button
              type="button"
              onClick={() => { setUpgradeOpen(false) }}
              className="rounded-xl bg-gradient-to-r from-[#E0123F] to-[#B8002F] px-4 py-2 text-sm font-medium text-white transition hover:from-[#D61C38] hover:to-[#9E0027]"
            >
              Go to plans
            </button>
          </>
        }
      />
    </div>
  )
}
