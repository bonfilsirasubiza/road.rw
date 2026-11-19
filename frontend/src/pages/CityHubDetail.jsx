import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { MapPin, Sparkles } from 'lucide-react'
import api from '../api/client'

export default function CityHubDetail() {
  const { slug } = useParams()
  const [data, setData] = useState({ experiences: [], businesses: [], events: [] })
  const [tab, setTab] = useState('experiences')

  useEffect(() => {
    api.get(`/city-hubs/${slug}`).then(r => setData(r.data)).catch(() => {})
  }, [slug])

  return (
    <div className="px-cine-page">
      <section className="px-cine-section px-cine-card px-cine-card--pad" data-px-reveal>
        <div className="px-cine-split">
          <div>
            <span className="px-cine-badge inline-flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> City Hub
            </span>
            <h1 className="px-cine-title mt-3 capitalize">{slug.replace(/-/g, ' ')}</h1>
            <p className="px-cine-copy mt-1">City Hub</p>
            <div className="px-cine-stat-strip mt-6">
              {['experiences', 'businesses', 'events'].map((t) => (
                <div className="px-cine-stat" key={t}>
                  <strong>{(data[t] || []).length}</strong>
                  <span className="capitalize">{t}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="relative min-h-[190px] overflow-hidden rounded-[26px]" aria-hidden="true">
            <img src="/assets/images/1488646953014-85cb44e25828.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#1c1516]/70 via-[#1c1516]/10 to-transparent" />
            <img src="/assets/images/1469854523086-cc02fe5d8800.jpg" alt="" loading="lazy" className="absolute -bottom-8 right-[-8%] h-[78%] w-[58%] rotate-6 rounded-[34px] object-cover shadow-2xl ring-[6px] ring-white/80" />
            <span className="px-cine-floating-mark" style={{ bottom: 14, left: 14 }}><Sparkles className="h-5 w-5" /></span>
          </div>
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-tabs" role="tablist" aria-label="City Hub sections">
          {['experiences', 'businesses', 'events'].map(t => (
            <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t} className="capitalize">{t}</button>
          ))}
        </div>

        <div className="px-cine-grid px-cine-grid--wide">
          {(data[tab] || []).length === 0 && (
            <div className="px-cine-empty col-span-full">
              <MapPin className="h-7 w-7 text-[#D61C38]" aria-hidden="true" />
              <h3>No {tab} yet</h3>
              <p>Explore another section of this city hub.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
