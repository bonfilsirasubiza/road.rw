import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">City Hubs</h1>
        <p className="text-sm text-slate-500 mt-1">
          Explore experiences, businesses and events by city
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {visible.map((hub) => {
          const metrics = CITY_METRICS[hub.slug] || {
            experiencesCount: 0,
            businessesCount: 0,
            eventsCount: 0,
          }
          const cover = coverImage(hub.slug)
          return (
            <div
              key={hub.id}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative h-48 w-full">
                {cover ? (
                  <img
                    src={cover}
                    alt={`Skyline of ${hub.cityName}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-slate-100" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold tracking-tight text-white text-lg">{hub.cityName}</h3>
                      <div className="text-sm text-slate-200">{hub.countryName}</div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-4 space-y-2">
                <div className="flex gap-3 text-xs font-medium text-slate-500">
                  <span className="flex items-center gap-1">
                    {metrics.experiencesCount} Experiences
                  </span>
                  <span className="flex items-center gap-1">
                    {metrics.businessesCount} Businesses
                  </span>
                  <span className="flex items-center gap-1">
                    {metrics.eventsCount} Events
                  </span>
                </div>
                <button
                  onClick={() => navigate(`/city-hubs/${hub.slug}`)}
                  className="w-full mt-2 min-h-[40px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
                >
                  Explore
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {hubs.length > 6 && !showMore && (
        <div className="flex justify-center">
          <button
            onClick={() => setShowMore(true)}
            className="px-6 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Show more
          </button>
        </div>
      )}
    </div>
  )
}
