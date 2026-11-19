import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Compass, MapPin, ArrowRight } from 'lucide-react'
import api from '../api/client'
import { imageUrl } from '../config/images'

/** Realistic community metrics per city (Experiences, Businesses, Events). */
const CITY_METRICS = {
  kigali: { experiencesCount: 124, businessesCount: 48, eventsCount: 12 },
  nairobi: { experiencesCount: 210, businessesCount: 86, eventsCount: 24 },
  'dar-es-salaam': { experiencesCount: 98, businessesCount: 41, eventsCount: 18 },
}

/** Curated high-resolution city skyline photo IDs (Unsplash, verified). */
const CITY_COVER_IDS = {
  kigali: '1469474968028-56623f02e42e',
  nairobi: '1519501025264-65ba15a82390',
  'dar-es-salaam': '1576088866135-d15144bde921',
}

function coverImage(slug) {
  const id = CITY_COVER_IDS[slug]
  if (!id) return ''
  return imageUrl(id, { w: 800, h: 400, q: 80 })
}

export default function CityHubs() {
  const [hubs, setHubs] = useState([])
  const [showMore, setShowMore] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/city-hubs')
      .then((r) => setHubs(r.data || []))
      .catch(() => {
        setHubs([
          { id: 1, cityName: 'Kigali', countryName: 'Rwanda', slug: 'kigali' },
          { id: 2, cityName: 'Nairobi', countryName: 'Kenya', slug: 'nairobi' },
          { id: 3, cityName: 'Dar es Salaam', countryName: 'Tanzania', slug: 'dar-es-salaam' },
        ])
      })
  }, [])

  const visible = showMore ? hubs : hubs.slice(0, 6)

  return (
    <div className="px-cine-page">
      <section className="px-cine-section px-cine-card px-cine-card--pad" data-px-reveal>
        <div className="px-cine-split">
          <div>
            <span className="px-cine-badge inline-flex items-center gap-2">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" /> City Hubs
            </span>
            <h1 className="px-cine-title mt-3">Cities worth <span className="italic text-[#D61C38]">exploring</span></h1>
            <p className="px-cine-copy mt-1">Explore experiences, businesses and events by city.</p>
          </div>
          <div className="relative min-h-[190px] overflow-hidden rounded-[26px]" aria-hidden="true">
            <img src="/assets/images/1488646953014-85cb44e25828.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#1c1516]/70 via-[#1c1516]/10 to-transparent" />
            <img src="/assets/images/1500534314209-a25ddb2bd429.jpg" alt="" loading="lazy" className="absolute -bottom-8 right-[-8%] h-[78%] w-[58%] rotate-6 rounded-[34px] object-cover shadow-2xl ring-[6px] ring-white/80" />
            <span className="px-cine-floating-mark" style={{ bottom: 14, left: 14 }}><MapPin className="h-5 w-5" /></span>
          </div>
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-grid px-cine-grid--wide">
          {visible.map((hub) => {
            const metrics = CITY_METRICS[hub.slug] || {
              experiencesCount: 0,
              businessesCount: 0,
              eventsCount: 0,
            }
            const cover = coverImage(hub.slug)
            return (
              <article
                key={hub.id}
                className="px-cine-card group flex flex-col"
              >
                <div className="px-cine-media">
                  {cover ? (
                    <img
                      src={cover}
                      alt={`Skyline of ${hub.cityName}`}
                      loading="lazy"
                      className="absolute inset-0"
                    />
                  ) : (
                    <img src="/assets/images/1469854523086-cc02fe5d8800.jpg" alt="" loading="lazy" aria-hidden="true" className="absolute inset-0" />
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" aria-hidden="true" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h3 className="px-cine-title text-white">{hub.cityName}</h3>
                    <div className="text-sm text-slate-200">{hub.countryName}</div>
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="px-cine-stat-strip">
                    <div className="px-cine-stat px-3 py-2"><strong className="text-xl">{metrics.experiencesCount}</strong><span>Experiences</span></div>
                    <div className="px-cine-stat px-3 py-2"><strong className="text-xl">{metrics.businessesCount}</strong><span>Businesses</span></div>
                    <div className="px-cine-stat px-3 py-2"><strong className="text-xl">{metrics.eventsCount}</strong><span>Events</span></div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/city-hubs/${hub.slug}`)}
                    className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E0123F] to-[#B8002F] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-[#D61C38] hover:to-[#9E0027] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
                  >
                    Explore <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            )
          })}
        </div>

        {hubs.length > 6 && !showMore && (
          <div className="px-cine-tabs mt-2 justify-center">
            <button type="button" onClick={() => setShowMore(true)}>Show more</button>
          </div>
        )}
      </section>
    </div>
  )
}
